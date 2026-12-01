"""`AUTH_JWT_AUDIENCE` may list several OIDC client ids (one per frontend)."""

from datetime import datetime, timedelta, timezone

import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import HTTPException

from reflector.auth import auth_jwt

V1_CLIENT = "v1-confidential-client"
V2_CLIENT = "v2-public-client"


@pytest.fixture(scope="module")
def signing_key():
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


@pytest.fixture
def sign(signing_key, monkeypatch):
    """Trust a throwaway key and return a function that signs tokens with it."""
    public_pem = signing_key.public_key().public_bytes(
        serialization.Encoding.PEM,
        serialization.PublicFormat.SubjectPublicKeyInfo,
    )
    monkeypatch.setattr(auth_jwt, "jwt_public_key", public_pem.decode())
    monkeypatch.setattr(auth_jwt, "jwt_algorithm", "RS256")

    def _sign(audience: str | None, sub: str = "authentik-user-1") -> str:
        payload = {
            "sub": sub,
            "email": f"{sub}@example.com",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
        }
        if audience is not None:
            payload["aud"] = audience
        return jwt.encode(payload, signing_key, algorithm="RS256")

    return _sign


def _allow(monkeypatch, setting: str | None):
    monkeypatch.setattr(auth_jwt, "jwt_audience", auth_jwt.parse_jwt_audiences(setting))


@pytest.mark.parametrize(
    "setting,expected",
    [
        (None, None),
        ("", None),
        (" , ", None),
        ("one", ["one"]),
        ("one,two", ["one", "two"]),
        (" one , two ,", ["one", "two"]),
    ],
)
def test_parse_jwt_audiences(setting, expected):
    assert auth_jwt.parse_jwt_audiences(setting) == expected


def test_single_audience_behaves_as_before(sign, monkeypatch):
    _allow(monkeypatch, V1_CLIENT)

    assert auth_jwt.JWTAuth().verify_token(sign(V1_CLIENT))["aud"] == V1_CLIENT
    with pytest.raises(jwt.InvalidAudienceError):
        auth_jwt.JWTAuth().verify_token(sign(V2_CLIENT))


def test_every_listed_audience_is_accepted(sign, monkeypatch):
    _allow(monkeypatch, f"{V1_CLIENT}, {V2_CLIENT}")

    assert auth_jwt.JWTAuth().verify_token(sign(V1_CLIENT))["aud"] == V1_CLIENT
    assert auth_jwt.JWTAuth().verify_token(sign(V2_CLIENT))["aud"] == V2_CLIENT


def test_unlisted_or_missing_audience_is_rejected(sign, monkeypatch):
    _allow(monkeypatch, f"{V1_CLIENT},{V2_CLIENT}")

    with pytest.raises(jwt.InvalidAudienceError):
        auth_jwt.JWTAuth().verify_token(sign("some-other-client"))
    with pytest.raises(jwt.MissingRequiredClaimError):
        auth_jwt.JWTAuth().verify_token(sign(None))


def test_a_comma_joined_value_is_not_itself_an_audience(sign, monkeypatch):
    _allow(monkeypatch, f"{V1_CLIENT},{V2_CLIENT}")

    with pytest.raises(jwt.InvalidAudienceError):
        auth_jwt.JWTAuth().verify_token(sign(f"{V1_CLIENT},{V2_CLIENT}"))


def test_token_from_another_key_is_rejected_even_with_a_listed_audience(
    sign, monkeypatch
):
    _allow(monkeypatch, f"{V1_CLIENT},{V2_CLIENT}")
    other_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    forged = jwt.encode(
        {
            "sub": "authentik-user-1",
            "aud": V2_CLIENT,
            "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
        },
        other_key,
        algorithm="RS256",
    )

    with pytest.raises(jwt.InvalidSignatureError):
        auth_jwt.JWTAuth().verify_token(forged)


@pytest.mark.asyncio
async def test_same_person_is_the_same_user_through_either_client(sign, monkeypatch):
    _allow(monkeypatch, f"{V1_CLIENT},{V2_CLIENT}")

    via_v1 = await auth_jwt.verify_raw_token(sign(V1_CLIENT))
    via_v2 = await auth_jwt.verify_raw_token(sign(V2_CLIENT))

    assert via_v1 is not None and via_v2 is not None
    assert via_v1.sub == via_v2.sub
    with pytest.raises(HTTPException) as rejected:
        await auth_jwt.verify_raw_token(sign("some-other-client"))
    assert rejected.value.status_code == 401
