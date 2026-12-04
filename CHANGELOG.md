# Changelog

## [0.6.0](https://github.com/GreyhavenHQ/reflector/compare/v1.0.1...v0.6.0) (2026-12-04)


### ⚠ BREAKING CHANGES

* Configuration keys have changed. Update your .env file:
    - TRANSCRIPT_MODAL_API_KEY → TRANSCRIPT_API_KEY
    - LLM_MODAL_API_KEY → (removed, use TRANSCRIPT_API_KEY)
    - Add DIARIZATION_API_KEY and TRANSLATE_API_KEY if using those services

### Features

* 3-mode selfhosted refactoring (--gpu, --cpu, --hosted) + audio token auth fallback ([#896](https://github.com/GreyhavenHQ/reflector/issues/896)) ([a682846](https://github.com/GreyhavenHQ/reflector/commit/a6828466456407c808302e9eb8dc4b4f0614dd6f))
* add API key management UI ([#716](https://github.com/GreyhavenHQ/reflector/issues/716)) ([372202b](https://github.com/GreyhavenHQ/reflector/commit/372202b0e1a86823900b0aa77be1bfbc2893d8a1))
* add auto-generated captions, speaker-colored progress bar with sync controls, and speaker tooltip to cloud video player ([#926](https://github.com/GreyhavenHQ/reflector/issues/926)) ([f19113a](https://github.com/GreyhavenHQ/reflector/commit/f19113a3cfa27797a70b9496bfcf1baff9d89f0d))
* add Caddy reverse proxy with auto HTTPS for LAN access and auto-derive WebSocket URL ([#863](https://github.com/GreyhavenHQ/reflector/issues/863)) ([7f2a401](https://github.com/GreyhavenHQ/reflector/commit/7f2a4013cbb3d3ee3e76885f28d73331dcaf325c))
* Add calendar event data to transcript webhook payload ([#689](https://github.com/GreyhavenHQ/reflector/issues/689)) ([5f6910e](https://github.com/GreyhavenHQ/reflector/commit/5f6910e5131b7f28f86c9ecdcc57fed8412ee3cd))
* add change_seq to transcripts for ingestion support ([#868](https://github.com/GreyhavenHQ/reflector/issues/868)) ([d4cc6be](https://github.com/GreyhavenHQ/reflector/commit/d4cc6be1fed56ea7fba06acb8d50c9de43b26b07))
* Add Single User authentication to Selfhosted ([#870](https://github.com/GreyhavenHQ/reflector/issues/870)) ([c8db373](https://github.com/GreyhavenHQ/reflector/commit/c8db37362b6cfd8f772aee8857de2909f283c029))
* add transcript format parameter to GET endpoint ([#709](https://github.com/GreyhavenHQ/reflector/issues/709)) ([f6ca075](https://github.com/GreyhavenHQ/reflector/commit/f6ca07505f34483b02270a2ef3bd809e9d2e1045))
* allow livekit to work with tunnels udp and tcp with quickguide ([#948](https://github.com/GreyhavenHQ/reflector/issues/948)) ([f4f94a0](https://github.com/GreyhavenHQ/reflector/commit/f4f94a0d9998030e5ef7f01935d99722045165ac))
* allow participants to ask for email transcript ([#923](https://github.com/GreyhavenHQ/reflector/issues/923)) ([55222ec](https://github.com/GreyhavenHQ/reflector/commit/55222ecc4736f99ad461f03a006c8d97b5876142))
* api tokens  ([#705](https://github.com/GreyhavenHQ/reflector/issues/705)) ([9a258ab](https://github.com/GreyhavenHQ/reflector/commit/9a258abc0209b0ac3799532a507ea6a9125d703a))
* brady bunch ([#816](https://github.com/GreyhavenHQ/reflector/issues/816)) ([6c175a1](https://github.com/GreyhavenHQ/reflector/commit/6c175a11d8a3745095bfad06a4ad3ccdfd278433))
* calendar integration ([#608](https://github.com/GreyhavenHQ/reflector/issues/608)) ([6f680b5](https://github.com/GreyhavenHQ/reflector/commit/6f680b57954c688882c4ed49f40f161c52a00a24))
* **cleanup:** add automatic data retention for public instances ([#574](https://github.com/GreyhavenHQ/reflector/issues/574)) ([6f0c7c1](https://github.com/GreyhavenHQ/reflector/commit/6f0c7c1a5e751713366886c8e764c2009e12ba72))
* consent disable feature ([#799](https://github.com/GreyhavenHQ/reflector/issues/799)) ([2257834](https://github.com/GreyhavenHQ/reflector/commit/225783496f2e265d5cb58e3539a20bf6b55589b8))
* container build for www / github ([#672](https://github.com/GreyhavenHQ/reflector/issues/672)) ([969bd84](https://github.com/GreyhavenHQ/reflector/commit/969bd84fcc14851d1a101412a0ba115f1b7cde82))
* custom ca for caddy ([#931](https://github.com/GreyhavenHQ/reflector/issues/931)) ([12bf0c2](https://github.com/GreyhavenHQ/reflector/commit/12bf0c2d77f9915b79b1eb1decd77ed2dadbb31d))
* daily QOL: participants dictionary ([#721](https://github.com/GreyhavenHQ/reflector/issues/721)) ([b20cad7](https://github.com/GreyhavenHQ/reflector/commit/b20cad76e69fb6a76405af299a005f1ddcf60eae))
* daily.co support as alternative to whereby ([#691](https://github.com/GreyhavenHQ/reflector/issues/691)) ([1473fd8](https://github.com/GreyhavenHQ/reflector/commit/1473fd82dc472c394cbaa2987212ad662a74bcac))
* Daily+hatchet default ([#846](https://github.com/GreyhavenHQ/reflector/issues/846)) ([15ab2e3](https://github.com/GreyhavenHQ/reflector/commit/15ab2e306eacf575494b4b5d2b2ad779d44a1c7f))
* dailyco api module ([#725](https://github.com/GreyhavenHQ/reflector/issues/725)) ([4287f8b](https://github.com/GreyhavenHQ/reflector/commit/4287f8b8aeee60e51db7539f4dcbda5f6e696bd8))
* dailyco poll ([#730](https://github.com/GreyhavenHQ/reflector/issues/730)) ([8e438ca](https://github.com/GreyhavenHQ/reflector/commit/8e438ca285152bd48fdc42767e706fb448d3525c))
* delete recording with transcript ([#547](https://github.com/GreyhavenHQ/reflector/issues/547)) ([b9d891d](https://github.com/GreyhavenHQ/reflector/commit/b9d891d3424f371642cb032ecfd0e2564470a72c))
* devex/hatchet log progress track ([#813](https://github.com/GreyhavenHQ/reflector/issues/813)) ([2d0df48](https://github.com/GreyhavenHQ/reflector/commit/2d0df487674e5486208cd599e3338ebff8b6e470))
* Diarization cli ([#509](https://github.com/GreyhavenHQ/reflector/issues/509)) ([27b43d8](https://github.com/GreyhavenHQ/reflector/commit/27b43d85abecbcd6b566a371527b12df3163e4e6))
* docker-compose for production frontend ([#664](https://github.com/GreyhavenHQ/reflector/issues/664)) ([5bf64b5](https://github.com/GreyhavenHQ/reflector/commit/5bf64b5a41f64535e22849b4bb11734d4dbb4aae))
* dockerhub ci ([#772](https://github.com/GreyhavenHQ/reflector/issues/772)) ([00549f1](https://github.com/GreyhavenHQ/reflector/commit/00549f153ade922cf4cb6c5358a7d11a39c426d2))
* download files, show cloud video, solf deletion with no reprocessing ([#920](https://github.com/GreyhavenHQ/reflector/issues/920)) ([a76f114](https://github.com/GreyhavenHQ/reflector/commit/a76f1143783d3cf137a8847a851b72302e04445b))
* durable ([#794](https://github.com/GreyhavenHQ/reflector/issues/794)) ([1dac999](https://github.com/GreyhavenHQ/reflector/commit/1dac999b56997582ce400e7d56e915adc1e4728d))
* enable daily co in selfhosted + only schedule tasks when necessary ([#883](https://github.com/GreyhavenHQ/reflector/issues/883)) ([045eae8](https://github.com/GreyhavenHQ/reflector/commit/045eae8ff2014a7b83061045e3c8cb25cce9d60a))
* enable emojis reaction and hand raising ([#987](https://github.com/GreyhavenHQ/reflector/issues/987)) ([3e1f066](https://github.com/GreyhavenHQ/reflector/commit/3e1f0669e20f5d23004d4e564d724f0b0b08c85a))
* frontend openapi react query ([#606](https://github.com/GreyhavenHQ/reflector/issues/606)) ([c4d2825](https://github.com/GreyhavenHQ/reflector/commit/c4d2825c81f81ad8835629fbf6ea8c7383f8c31b))
* identify action items ([#790](https://github.com/GreyhavenHQ/reflector/issues/790)) ([964cd78](https://github.com/GreyhavenHQ/reflector/commit/964cd78bb699d83d012ae4b8c96565df25b90a5d))
* implement service-specific Modal API keys with auto processor pattern ([#528](https://github.com/GreyhavenHQ/reflector/issues/528)) ([dc177af](https://github.com/GreyhavenHQ/reflector/commit/dc177af3ff9729fb19ea15217d3040ca6d4ca3f6))
* improve transcript listing with room_id ([#496](https://github.com/GreyhavenHQ/reflector/issues/496)) ([033bd4b](https://github.com/GreyhavenHQ/reflector/commit/033bd4bc48af7ed664bc10ff60dcf20df7293604))
* increase daily recording max duration ([#801](https://github.com/GreyhavenHQ/reflector/issues/801)) ([f580b99](https://github.com/GreyhavenHQ/reflector/commit/f580b996eef49cce16433c505abfc6454dd45de1))
* link transcript participants ([#737](https://github.com/GreyhavenHQ/reflector/issues/737)) ([9bec398](https://github.com/GreyhavenHQ/reflector/commit/9bec39808fc6322612d8b87e922a6f7901fc01c1))
* list attended meetings in browse and transcript API ([#984](https://github.com/GreyhavenHQ/reflector/issues/984)) ([51e7d1e](https://github.com/GreyhavenHQ/reflector/commit/51e7d1e1acb514833aefc441c3c77f8ef65ad44e))
* Livekit - Selfhost video room solution ([#946](https://github.com/GreyhavenHQ/reflector/issues/946)) ([bc8338f](https://github.com/GreyhavenHQ/reflector/commit/bc8338fa4f136534f5f27784f5dd10d47cecf412))
* llm retries ([#739](https://github.com/GreyhavenHQ/reflector/issues/739)) ([61f0e29](https://github.com/GreyhavenHQ/reflector/commit/61f0e29d4c51eab54ee67af92141fbb171e8ccaa))
* local llm support + standalone-script doc/draft ([#856](https://github.com/GreyhavenHQ/reflector/issues/856)) ([b468427](https://github.com/GreyhavenHQ/reflector/commit/b468427f1bb12634f5840990e9d64b2c145d7c1a))
* make video recording optional, deleting video tracks ([#954](https://github.com/GreyhavenHQ/reflector/issues/954)) ([ee8db36](https://github.com/GreyhavenHQ/reflector/commit/ee8db36f2cd93b8f1ff4f4318e331fe2bac219c5))
* migrate file and live post-processing pipelines from Celery to Hatchet workflow engine ([#911](https://github.com/GreyhavenHQ/reflector/issues/911)) ([37a1f01](https://github.com/GreyhavenHQ/reflector/commit/37a1f0185057dd43b68df2b12bb08d3b18e28d34))
* migrate from chakra 2 to chakra 3 ([#500](https://github.com/GreyhavenHQ/reflector/issues/500)) ([901a239](https://github.com/GreyhavenHQ/reflector/commit/901a239952677d6a7a6a89c9a7689dd8bbc699ee))
* mixdown modal services + processor pattern ([#936](https://github.com/GreyhavenHQ/reflector/issues/936)) ([d164e48](https://github.com/GreyhavenHQ/reflector/commit/d164e486cc33ff8babf6cff6c163893cfc56fd76))
* mixdown optional ([#834](https://github.com/GreyhavenHQ/reflector/issues/834)) ([fc3ef6c](https://github.com/GreyhavenHQ/reflector/commit/fc3ef6c8933231c731fad84e7477a476a6220a5e))
* modal padding ([#837](https://github.com/GreyhavenHQ/reflector/issues/837)) ([7fde64e](https://github.com/GreyhavenHQ/reflector/commit/7fde64e2529a1d37b0f7507c62d983a7bd0b5b89))
* multitrack cli ([#735](https://github.com/GreyhavenHQ/reflector/issues/735)) ([11731c9](https://github.com/GreyhavenHQ/reflector/commit/11731c9d38439b04e93b1c3afbd7090bad11a11f))
* Multitrack segmentation ([#747](https://github.com/GreyhavenHQ/reflector/issues/747)) ([d63040e](https://github.com/GreyhavenHQ/reflector/commit/d63040e2fdc07e7b272e85a39eb2411cd6a14798))
* new summary using phi-4 and llama-index ([#519](https://github.com/GreyhavenHQ/reflector/issues/519)) ([4061640](https://github.com/GreyhavenHQ/reflector/commit/406164033da3c5a541138f7450ce13e8e65d9f3c))
* new UI (v2) on the Greyhaven design system, deployable next to the old UI ([#992](https://github.com/GreyhavenHQ/reflector/issues/992)) ([958553e](https://github.com/GreyhavenHQ/reflector/commit/958553e6cff21f3e982f3e0d33cf4b30b765c95e))
* parallelize hatchet ([#804](https://github.com/GreyhavenHQ/reflector/issues/804)) ([594bcc0](https://github.com/GreyhavenHQ/reflector/commit/594bcc09e0ca744163de2f1525ebbf7c52a68448))
* pipeline improvement with file processing, parakeet, silero-vad ([#540](https://github.com/GreyhavenHQ/reflector/issues/540)) ([3ea7f6b](https://github.com/GreyhavenHQ/reflector/commit/3ea7f6b7b63e1f9543252df22091302dcd187005))
* postgresql migration and removal of sqlite in pytest ([#546](https://github.com/GreyhavenHQ/reflector/issues/546)) ([9eab952](https://github.com/GreyhavenHQ/reflector/commit/9eab952c63ef172feaf13d909c5ee6dc0eea53f3))
* remove network_mode host for standalone WebRTC ([#864](https://github.com/GreyhavenHQ/reflector/issues/864)) ([9dbf155](https://github.com/GreyhavenHQ/reflector/commit/9dbf155be4de7c059035a75f90c7bf0845344b74))
* remove profanity filter that was there for conference ([#652](https://github.com/GreyhavenHQ/reflector/issues/652)) ([b42f7cf](https://github.com/GreyhavenHQ/reflector/commit/b42f7cfc606783afcee792590efcc78b507468ab))
* replace nextjs-config with environment variables ([#632](https://github.com/GreyhavenHQ/reflector/issues/632)) ([369ecdf](https://github.com/GreyhavenHQ/reflector/commit/369ecdff13f3862d926a9c0b87df52c9d94c4dde))
* replace the transcript zip with a downloads panel ([#982](https://github.com/GreyhavenHQ/reflector/issues/982)) ([6923eea](https://github.com/GreyhavenHQ/reflector/commit/6923eea223ad134f44d44e7f008bc95e97a92541))
* room form edit with enter ([#662](https://github.com/GreyhavenHQ/reflector/issues/662)) ([47716f6](https://github.com/GreyhavenHQ/reflector/commit/47716f6e5ddee952609d2fa0ffabdfa865286796))
* **rooms:** add webhook for transcript completion ([#578](https://github.com/GreyhavenHQ/reflector/issues/578)) ([88ed7cf](https://github.com/GreyhavenHQ/reflector/commit/88ed7cfa7804794b9b54cad4c3facc8a98cf85fd))
* search backend ([#537](https://github.com/GreyhavenHQ/reflector/issues/537)) ([6fb5cb2](https://github.com/GreyhavenHQ/reflector/commit/6fb5cb21c26f81b15606b7ddd18d7e7965672e05))
* search date filter ([#710](https://github.com/GreyhavenHQ/reflector/issues/710)) ([962c40e](https://github.com/GreyhavenHQ/reflector/commit/962c40e2b6428ac42fd10aea926782d7a6f3f902))
* search frontend  ([#551](https://github.com/GreyhavenHQ/reflector/issues/551)) ([009590c](https://github.com/GreyhavenHQ/reflector/commit/009590c080bd5a0d7e0a17576a40b1583862abed))
* self-hosted gpu api ([#636](https://github.com/GreyhavenHQ/reflector/issues/636)) ([ab859d6](https://github.com/GreyhavenHQ/reflector/commit/ab859d65a6bded904133a163a081a651b3938d42))
* send email in share transcript and add email sending in room ([#924](https://github.com/GreyhavenHQ/reflector/issues/924)) ([e2ba502](https://github.com/GreyhavenHQ/reflector/commit/e2ba502697ce331c4d87fb019648fcbe4e7cca73))
* set hatchet as default for multitracks ([#822](https://github.com/GreyhavenHQ/reflector/issues/822)) ([c723752](https://github.com/GreyhavenHQ/reflector/commit/c723752b7e15aa48a41ad22856f147a5517d3f46))
* show trash for soft deleted transcripts and hard delete option ([#942](https://github.com/GreyhavenHQ/reflector/issues/942)) ([ec8b497](https://github.com/GreyhavenHQ/reflector/commit/ec8b49738e8e76f6e5d2496a42cb454ef6c2d7c7))
* standalone frontend uses production build instead of dev server ([#862](https://github.com/GreyhavenHQ/reflector/issues/862)) ([5bca925](https://github.com/GreyhavenHQ/reflector/commit/5bca92510a5c33f8baeeaac2c346fb1978366ac8))
* tag outbound LLM calls with app and context attribution ([#971](https://github.com/GreyhavenHQ/reflector/issues/971)) ([70d38db](https://github.com/GreyhavenHQ/reflector/commit/70d38db97080bd3a182fbc06d171970e1288adc6))
* transcript restart script ([#742](https://github.com/GreyhavenHQ/reflector/issues/742)) ([86d5e26](https://github.com/GreyhavenHQ/reflector/commit/86d5e26224bb55a0f1cc785aeda52065bb92ee6f))
* use llamaindex everywhere ([#525](https://github.com/GreyhavenHQ/reflector/issues/525)) ([28ac031](https://github.com/GreyhavenHQ/reflector/commit/28ac031ff6bb02757578527f70d1db62d0b06801))
* worker affinity ([#819](https://github.com/GreyhavenHQ/reflector/issues/819)) ([3b6540e](https://github.com/GreyhavenHQ/reflector/commit/3b6540eae5b597449f98661bdf15483b77be3268))
* **www:** show room and date on the transcript detail page ([#972](https://github.com/GreyhavenHQ/reflector/issues/972)) ([a9e74ec](https://github.com/GreyhavenHQ/reflector/commit/a9e74eccf22741f06b0340d233a93b1801e5fee9))
* zulip dag monitor for failed runs ([#928](https://github.com/GreyhavenHQ/reflector/issues/928)) ([1f98790](https://github.com/GreyhavenHQ/reflector/commit/1f98790e7bc58013690ec81aefa051da5e36e93e))


### Bug Fixes

* add auth guards to prevent anonymous access to write endpoints in non-public mode ([#907](https://github.com/GreyhavenHQ/reflector/issues/907)) ([cf6e867](https://github.com/GreyhavenHQ/reflector/commit/cf6e867cf12c42411e5a7412f6ec44eee8351665))
* add parakeet as default transcriber and fix diarizer image ([#939](https://github.com/GreyhavenHQ/reflector/issues/939)) ([cc9c5cd](https://github.com/GreyhavenHQ/reflector/commit/cc9c5cd4a5f4123ef957ad82461ca37a727d1ba6))
* add proccessing page to file upload and reprocessing ([#650](https://github.com/GreyhavenHQ/reflector/issues/650)) ([28a7258](https://github.com/GreyhavenHQ/reflector/commit/28a7258e45317b78e60e6397be2bc503647eaace))
* add tests that check some of the issues are already fixed ([#905](https://github.com/GreyhavenHQ/reflector/issues/905)) ([b53c8da](https://github.com/GreyhavenHQ/reflector/commit/b53c8da3981c394bdab08504b45d25f62c35495a))
* alembic migrations ([#470](https://github.com/GreyhavenHQ/reflector/issues/470)) ([3d37033](https://github.com/GreyhavenHQ/reflector/commit/3d370336ccdf8807b0392d9a282e88cc6dea2529))
* align daily room settings ([#759](https://github.com/GreyhavenHQ/reflector/issues/759)) ([28f87c0](https://github.com/GreyhavenHQ/reflector/commit/28f87c09dc459846873d0dde65b03e3d7b2b9399))
* align whisper transcriber api with parakeet ([#602](https://github.com/GreyhavenHQ/reflector/issues/602)) ([0663700](https://github.com/GreyhavenHQ/reflector/commit/0663700a615a4af69a03c96c410f049e23ec9443))
* allow anonymous recording start and add light theme email icon ([#949](https://github.com/GreyhavenHQ/reflector/issues/949)) ([08c276e](https://github.com/GreyhavenHQ/reflector/commit/08c276e4f493c7960158a44e77062af1b30c3352))
* allow rejoining a long-running meeting ([#974](https://github.com/GreyhavenHQ/reflector/issues/974)) ([b77b237](https://github.com/GreyhavenHQ/reflector/commit/b77b237b8369a944d4b4ed276dd6df87c8de3387))
* anonymous users transcript permissions ([#621](https://github.com/GreyhavenHQ/reflector/issues/621)) ([f81fe99](https://github.com/GreyhavenHQ/reflector/commit/f81fe9948a9237b3e0001b2d8ca84f54d76878f9))
* auth post ([#624](https://github.com/GreyhavenHQ/reflector/issues/624)) ([cde99ca](https://github.com/GreyhavenHQ/reflector/commit/cde99ca2716f84ba26798f289047732f0448742e))
* auth post ([#626](https://github.com/GreyhavenHQ/reflector/issues/626)) ([3b85ff3](https://github.com/GreyhavenHQ/reflector/commit/3b85ff3bdf4fb053b103070646811bc990c0e70a))
* auth post ([#627](https://github.com/GreyhavenHQ/reflector/issues/627)) ([962038e](https://github.com/GreyhavenHQ/reflector/commit/962038ee3f2a555dc3c03856be0e4409456e0996))
* auto-rebuild standalone images and blank Hatchet vars ([3d13e5d](https://github.com/GreyhavenHQ/reflector/commit/3d13e5d42fc53ce3c005841265ed1e8735a61518))
* automatically reprocess daily recordings ([#797](https://github.com/GreyhavenHQ/reflector/issues/797)) ([5f458aa](https://github.com/GreyhavenHQ/reflector/commit/5f458aa4a7ec3d00ca5ec49d62fcc8ad232b138e))
* aws storage construction ([#895](https://github.com/GreyhavenHQ/reflector/issues/895)) ([f5ec2d2](https://github.com/GreyhavenHQ/reflector/commit/f5ec2d28cfa2de9b2b4aeec81966737b740689c2))
* better topic chunking and subject extraction ([#952](https://github.com/GreyhavenHQ/reflector/issues/952)) ([5f0c563](https://github.com/GreyhavenHQ/reflector/commit/5f0c5635eb77955b70168242ad7c336a20c98dd0))
* browse page timestamps show UTC instead of user local time ([#482](https://github.com/GreyhavenHQ/reflector/issues/482)) ([baf2822](https://github.com/GreyhavenHQ/reflector/commit/baf2822b81827173f5499e0585a07bd7025a3518))
* build on push tags ([#785](https://github.com/GreyhavenHQ/reflector/issues/785)) ([d7f140b](https://github.com/GreyhavenHQ/reflector/commit/d7f140b7d1f4660d5da7a0da1357f68869e0b5cd))
* **calendar:** keep scheduled meetings joinable and fix the fetch interval unit ([#985](https://github.com/GreyhavenHQ/reflector/issues/985)) ([569da23](https://github.com/GreyhavenHQ/reflector/commit/569da23b354456f1ea3bdc477ff96c17eddedecc))
* celery inspect bug sidestep in restart script ([#766](https://github.com/GreyhavenHQ/reflector/issues/766)) ([ec17ed7](https://github.com/GreyhavenHQ/reflector/commit/ec17ed7b587cf6ee143646baaee67a7c017044d4))
* check compose version output, not just exit code ([e57c618](https://github.com/GreyhavenHQ/reflector/commit/e57c6186f92d66e4525786e56b018c08cf792d2f))
* check for Docker BuildKit (buildx) before building images ([14a8b58](https://github.com/GreyhavenHQ/reflector/commit/14a8b5808e5aed860e55aaed35a0fdf8b2f4afa3))
* check for Docker Compose plugin before running standalone setup ([36a8dae](https://github.com/GreyhavenHQ/reflector/commit/36a8daee61c2b7a0937fd0914d51fb4ea8212ae7))
* cleaned repo, and get git-leaks clean ([359280d](https://github.com/GreyhavenHQ/reflector/commit/359280dd340433ba4402ed69034094884c825e67))
* copy transcript ([#674](https://github.com/GreyhavenHQ/reflector/issues/674)) ([a9a4f32](https://github.com/GreyhavenHQ/reflector/commit/a9a4f32324f66c838e081eee42bb9502f38c1db1))
* cpu usage + email improvements ([#944](https://github.com/GreyhavenHQ/reflector/issues/944)) ([8c4f5e9](https://github.com/GreyhavenHQ/reflector/commit/8c4f5e9c0f893f4cb029595505b53136f04760f4))
* daily auto refresh fix ([#755](https://github.com/GreyhavenHQ/reflector/issues/755)) ([fe47c46](https://github.com/GreyhavenHQ/reflector/commit/fe47c46489c5aa0cc538109f7559cc9accb35c01))
* daily multitrack pipeline finalze dependency fix ([23eb137](https://github.com/GreyhavenHQ/reflector/commit/23eb1371cb9348c4b81eb12ad506b582f8a4799e))
* daily video optimisation ([#789](https://github.com/GreyhavenHQ/reflector/issues/789)) ([16284e1](https://github.com/GreyhavenHQ/reflector/commit/16284e1ac3faede2b74f0d91b50c0b5612af2c35))
* deactivate meeting button and better deactivation heuristics ([#950](https://github.com/GreyhavenHQ/reflector/issues/950)) ([26239f0](https://github.com/GreyhavenHQ/reflector/commit/26239f05a34af07ebba764d669343c32e40e63bf))
* default platform fix ([#736](https://github.com/GreyhavenHQ/reflector/issues/736)) ([c442a62](https://github.com/GreyhavenHQ/reflector/commit/c442a627873ca667656eeaefb63e54ab10b8d19e))
* delayed waveform loading ([#538](https://github.com/GreyhavenHQ/reflector/issues/538)) ([7963cc8](https://github.com/GreyhavenHQ/reflector/commit/7963cc8a52dfc62580e0deb155f85b901d594ed7))
* deploy frontend to coolify ([#779](https://github.com/GreyhavenHQ/reflector/issues/779)) ([91650ec](https://github.com/GreyhavenHQ/reflector/commit/91650ec65f65713faa7ee0dcfb75af427b7c4ba0))
* docker image not loading libgomp.so.1 for torch ([#560](https://github.com/GreyhavenHQ/reflector/issues/560)) ([0c3878a](https://github.com/GreyhavenHQ/reflector/commit/0c3878ac3c594831fbb0be2b9106621ef4ab27ad))
* don't attempt to load waveform/mp3 if audio was deleted ([#495](https://github.com/GreyhavenHQ/reflector/issues/495)) ([0eb670c](https://github.com/GreyhavenHQ/reflector/commit/0eb670ca196316f4bf2778647fc5518ec27b565a))
* enable sentry on frontend ([#876](https://github.com/GreyhavenHQ/reflector/issues/876)) ([bc6bb63](https://github.com/GreyhavenHQ/reflector/commit/bc6bb63c32dc84be5d3b00388618d53f04f64e35))
* evaluation cli event wrap ([#536](https://github.com/GreyhavenHQ/reflector/issues/536)) ([a42ed12](https://github.com/GreyhavenHQ/reflector/commit/a42ed129824899732b1a25228a6a9da479e442a6))
* file pipeline status reporting and websocket updates ([#589](https://github.com/GreyhavenHQ/reflector/issues/589)) ([9dfd769](https://github.com/GreyhavenHQ/reflector/commit/9dfd76996f851cc52be54feea078adbc0816dc57))
* grpc tls for local hatchet ([#937](https://github.com/GreyhavenHQ/reflector/issues/937)) ([a22789d](https://github.com/GreyhavenHQ/reflector/commit/a22789d5486bf8b83e33ab2fb5eb3ee9799c6d47))
* hide rooms settings instead of disabling ([#763](https://github.com/GreyhavenHQ/reflector/issues/763)) ([3ad78be](https://github.com/GreyhavenHQ/reflector/commit/3ad78be7628c0d029296b301a0e87236c76b7598))
* hide transcript audio from anonymous downloads ([#989](https://github.com/GreyhavenHQ/reflector/issues/989)) ([259f96a](https://github.com/GreyhavenHQ/reflector/commit/259f96a85e8ad698ab84d4a4376d3b77839a633d))
* ics non-sync bugfix ([#823](https://github.com/GreyhavenHQ/reflector/issues/823)) ([23d2bc2](https://github.com/GreyhavenHQ/reflector/commit/23d2bc283d4d02187b250d2055103e0374ee93d6))
* ignore player hotkeys for text inputs ([#646](https://github.com/GreyhavenHQ/reflector/issues/646)) ([fa049e8](https://github.com/GreyhavenHQ/reflector/commit/fa049e8d068190ce7ea015fd9fcccb8543f54a3f))
* Igor/evaluation ([#575](https://github.com/GreyhavenHQ/reflector/issues/575)) ([124ce03](https://github.com/GreyhavenHQ/reflector/commit/124ce03bf86044c18313d27228a25da4bc20c9c5))
* improve hatchet workflow reliability ([#900](https://github.com/GreyhavenHQ/reflector/issues/900)) ([c155f66](https://github.com/GreyhavenHQ/reflector/commit/c155f669825e8e2a6e929821a1ef0bd94237dc11))
* include shared rooms to search ([#558](https://github.com/GreyhavenHQ/reflector/issues/558)) ([d70beee](https://github.com/GreyhavenHQ/reflector/commit/d70beee51bfec0736e119d657dc82757585c8670))
* increase TIMEOUT_MEDIUM from 2m to 5m for LLM tasks ([#843](https://github.com/GreyhavenHQ/reflector/issues/843)) ([4acde4b](https://github.com/GreyhavenHQ/reflector/commit/4acde4b7fdef88cc02ca12cf38c9020b05ed96ac))
* inline imports ([#955](https://github.com/GreyhavenHQ/reflector/issues/955)) ([739cd51](https://github.com/GreyhavenHQ/reflector/commit/739cd513751cd52d8e3d6d80b64568b1cf409414))
* integration tests runner in CI ([#919](https://github.com/GreyhavenHQ/reflector/issues/919)) ([1e396ca](https://github.com/GreyhavenHQ/reflector/commit/1e396ca0ca91bc9d2645ddfc63a1576469491faa))
* invalid cleanup call ([#660](https://github.com/GreyhavenHQ/reflector/issues/660)) ([0abcebf](https://github.com/GreyhavenHQ/reflector/commit/0abcebfc9491f87f605f21faa3e53996fafedd9a))
* kv use tls explicit ([#610](https://github.com/GreyhavenHQ/reflector/issues/610)) ([08d88ec](https://github.com/GreyhavenHQ/reflector/commit/08d88ec349f38b0d13e0fa4cb73486c8dfd31836))
* latest vulns ([#915](https://github.com/GreyhavenHQ/reflector/issues/915)) ([a9200d3](https://github.com/GreyhavenHQ/reflector/commit/a9200d35bf856f65f24a4f34931ebe0d75ad0382))
* live flow real-time updates during processing ([#861](https://github.com/GreyhavenHQ/reflector/issues/861)) ([972a52d](https://github.com/GreyhavenHQ/reflector/commit/972a52d22f989f9e2c6f52362b3f1a4e17773663))
* logout redirect ([#802](https://github.com/GreyhavenHQ/reflector/issues/802)) ([f0ee7b5](https://github.com/GreyhavenHQ/reflector/commit/f0ee7b531a0911f214ccbb84d399e9a6c9b700c0))
* main menu login ([#800](https://github.com/GreyhavenHQ/reflector/issues/800)) ([0bc971b](https://github.com/GreyhavenHQ/reflector/commit/0bc971ba966a52d719c8c240b47dc7b3bdea4391))
* make caddy optional ([#841](https://github.com/GreyhavenHQ/reflector/issues/841)) ([a2ed7d6](https://github.com/GreyhavenHQ/reflector/commit/a2ed7d60d557b551a5b64e4dfd909b63a791d9fc))
* make webhook secret/url allowing null ([#590](https://github.com/GreyhavenHQ/reflector/issues/590)) ([84a3812](https://github.com/GreyhavenHQ/reflector/commit/84a381220bc606231d08d6f71d4babc818fa3c75))
* match font size for the filter sidebar ([#507](https://github.com/GreyhavenHQ/reflector/issues/507)) ([d0e130e](https://github.com/GreyhavenHQ/reflector/commit/d0e130eb138620c6975c523d9e197c7ba7ae74c3))
* match httpx pad with hatchet audio timeout ([c05d1f0](https://github.com/GreyhavenHQ/reflector/commit/c05d1f03cd8369fc06efd455527e50246887efd0))
* missing follow_redirects=True on modal endpoint ([#630](https://github.com/GreyhavenHQ/reflector/issues/630)) ([fc363bd](https://github.com/GreyhavenHQ/reflector/commit/fc363bd49b17b075e64f9186e5e0185abc325ea7))
* Multitrack mixdown optimisation 2 ([#764](https://github.com/GreyhavenHQ/reflector/issues/764)) ([bd5df1c](https://github.com/GreyhavenHQ/reflector/commit/bd5df1ce2ebf35d7f3413b295e56937a9a28ef7b))
* not matching exact url events ([#994](https://github.com/GreyhavenHQ/reflector/issues/994)) ([833cc77](https://github.com/GreyhavenHQ/reflector/commit/833cc77ed73d576f5c86b767b0a210fd31d084bc))
* optimize parakeet transcription batching algorithm ([#577](https://github.com/GreyhavenHQ/reflector/issues/577)) ([7030e0f](https://github.com/GreyhavenHQ/reflector/commit/7030e0f23649a8cf6c1eb6d5889684a41ce849ec))
* parakeet vad not getting the end timestamp ([#728](https://github.com/GreyhavenHQ/reflector/issues/728)) ([18ed713](https://github.com/GreyhavenHQ/reflector/commit/18ed7133693653ef4ddac6c659a8c14b320d1657))
* participants update from daily ([#749](https://github.com/GreyhavenHQ/reflector/issues/749)) ([7f0b728](https://github.com/GreyhavenHQ/reflector/commit/7f0b728991c1b9f9aae702c96297eae63b561ef5))
* past due meetings are now 8h for ics ([#958](https://github.com/GreyhavenHQ/reflector/issues/958)) ([52888f6](https://github.com/GreyhavenHQ/reflector/commit/52888f692fee2c5c06f62e51230b0ecfd54b8814))
* pin hatchet sdk version ([#903](https://github.com/GreyhavenHQ/reflector/issues/903)) ([504ca74](https://github.com/GreyhavenHQ/reflector/commit/504ca74184211eda9020d0b38ba7bd2b55d09991))
* populate room_name in transcript GET endpoint ([#783](https://github.com/GreyhavenHQ/reflector/issues/783)) ([0eba147](https://github.com/GreyhavenHQ/reflector/commit/0eba1470181c7b9e0a79964a1ef28c09bcbdd9d7))
* postgres database not connecting in worker ([#492](https://github.com/GreyhavenHQ/reflector/issues/492)) ([2516d40](https://github.com/GreyhavenHQ/reflector/commit/2516d4085f333d6a0b04aca99122269078cd2357))
* prevent auto creation of database ([#469](https://github.com/GreyhavenHQ/reflector/issues/469)) ([9f70f76](https://github.com/GreyhavenHQ/reflector/commit/9f70f76557ed6f7da9b04f6a9b5a9ca2d5207392))
* process meetings with utc ([#493](https://github.com/GreyhavenHQ/reflector/issues/493)) ([c1e10f4](https://github.com/GreyhavenHQ/reflector/commit/c1e10f4dab2423f488bbecaf13aaa518ccf68893))
* production blocked because having existing meeting with room_id null ([#657](https://github.com/GreyhavenHQ/reflector/issues/657)) ([870e860](https://github.com/GreyhavenHQ/reflector/commit/870e8605171a27155a9cbee215eeccb9a8d6c0a2))
* punkt -&gt; punkt_tab + pre-download nltk packages to prevent runtime not working ([#489](https://github.com/GreyhavenHQ/reflector/issues/489)) ([0e2ae5f](https://github.com/GreyhavenHQ/reflector/commit/0e2ae5fca86c883547d8c7ecb787d776c4adcf58))
* re-add missing migration ([#468](https://github.com/GreyhavenHQ/reflector/issues/468)) ([542a277](https://github.com/GreyhavenHQ/reflector/commit/542a277001367ca08168f552a58224a65a8f43a4))
* remaining dependabot security issues ([#890](https://github.com/GreyhavenHQ/reflector/issues/890)) ([0931095](https://github.com/GreyhavenHQ/reflector/commit/0931095f49e61216e651025ce92be460e6a9df9e))
* remove faulty import Meeting ([#512](https://github.com/GreyhavenHQ/reflector/issues/512)) ([03b9a18](https://github.com/GreyhavenHQ/reflector/commit/03b9a18c1b4015be6983f44327d789d1a74d3ecd))
* remove fief out of the source code ([#502](https://github.com/GreyhavenHQ/reflector/issues/502)) ([2a2af5f](https://github.com/GreyhavenHQ/reflector/commit/2a2af5fff2ad759d1e44d5d4528d816bbceff055))
* remove max_tokens cap to support thinking models (Kimi-K2.5) ([#869](https://github.com/GreyhavenHQ/reflector/issues/869)) ([527a069](https://github.com/GreyhavenHQ/reflector/commit/527a069ba9eff6717ccd4bb1e839674edebffceb))
* remove primary color for room action menu ([#504](https://github.com/GreyhavenHQ/reflector/issues/504)) ([b39175c](https://github.com/GreyhavenHQ/reflector/commit/b39175cdc94e3c0971caf01d3312fbc87a92821f))
* remove share public from integration tests ([#938](https://github.com/GreyhavenHQ/reflector/issues/938)) ([7b3b5b9](https://github.com/GreyhavenHQ/reflector/commit/7b3b5b98586449afd0b6996ba9fd7aec8308bbc6))
* remove unused settings and utils files ([#522](https://github.com/GreyhavenHQ/reflector/issues/522)) ([ad56165](https://github.com/GreyhavenHQ/reflector/commit/ad56165b547f513675c4402e1b0de5a7ecbf3203))
* rename averaged_perceptron_tagger to averaged_perceptron_tagger_eng ([#491](https://github.com/GreyhavenHQ/reflector/issues/491)) ([b05fc9c](https://github.com/GreyhavenHQ/reflector/commit/b05fc9c36a072ca1de4519e23679b790e54f127b))
* restore feature boolean logic ([#671](https://github.com/GreyhavenHQ/reflector/issues/671)) ([3660884](https://github.com/GreyhavenHQ/reflector/commit/36608849ec64e953e3be456172502762e3c33df9))
* restore previous behavior on live pipeline + audio downscaler ([#561](https://github.com/GreyhavenHQ/reflector/issues/561)) ([9265d20](https://github.com/GreyhavenHQ/reflector/commit/9265d201b590d23c628c5f19251b70f473859043))
* retry on workflow timeout ([#798](https://github.com/GreyhavenHQ/reflector/issues/798)) ([5f7dfad](https://github.com/GreyhavenHQ/reflector/commit/5f7dfadabd3e8017406ad3720ba495a59963ee34))
* return participant emails from transcript endpoint ([#769](https://github.com/GreyhavenHQ/reflector/issues/769)) ([d3a5cd1](https://github.com/GreyhavenHQ/reflector/commit/d3a5cd12d2d0d9c32af2d5bd9322e030ef69b85d))
* room concurrency (theoretically) ([#511](https://github.com/GreyhavenHQ/reflector/issues/511)) ([7e3027a](https://github.com/GreyhavenHQ/reflector/commit/7e3027adb63bb832e618a712a641070167045fb2))
* search-logspam ([#593](https://github.com/GreyhavenHQ/reflector/issues/593)) ([695d1a9](https://github.com/GreyhavenHQ/reflector/commit/695d1a957d4cd862753049f9beed88836cabd5ab))
* security review ([#656](https://github.com/GreyhavenHQ/reflector/issues/656)) ([5d98754](https://github.com/GreyhavenHQ/reflector/commit/5d98754305c6c540dd194dda268544f6d88bfaf8))
* separate browsing page into different components, limit to 10 by default ([#498](https://github.com/GreyhavenHQ/reflector/issues/498)) ([fc38345](https://github.com/GreyhavenHQ/reflector/commit/fc38345d6548775ea6c3d77522e8c478127ac032))
* Skip mixdown for multitrack ([#760](https://github.com/GreyhavenHQ/reflector/issues/760)) ([b51b7aa](https://github.com/GreyhavenHQ/reflector/commit/b51b7aa9176c1a53ba57ad99f5e976c804a1e80c))
* source kind for file processing ([#601](https://github.com/GreyhavenHQ/reflector/issues/601)) ([dc82f8b](https://github.com/GreyhavenHQ/reflector/commit/dc82f8bb3bdf3ab3d4088e592a30fd63907319e1))
* standalone on ubuntu ([#865](https://github.com/GreyhavenHQ/reflector/issues/865)) ([a8ad237](https://github.com/GreyhavenHQ/reflector/commit/a8ad237d8571d5ef5c78fb4427c538592d6a7b43))
* standalone server networking and setup diagnostics ([695f3c4](https://github.com/GreyhavenHQ/reflector/commit/695f3c49285254869f6a6cbd5f860d1169fa4daa))
* start raw tracks recording ([#729](https://github.com/GreyhavenHQ/reflector/issues/729)) ([3e47c2c](https://github.com/GreyhavenHQ/reflector/commit/3e47c2c0573504858e0d2e1798b6ed31f16b4a5d))
* switch structured output to tool-call with reflection retry ([#879](https://github.com/GreyhavenHQ/reflector/issues/879)) ([5d54758](https://github.com/GreyhavenHQ/reflector/commit/5d547586ef0f54514d1d65aacca8e57869013a82))
* sync backend and frontend token refresh logic ([#614](https://github.com/GreyhavenHQ/reflector/issues/614)) ([5a5b323](https://github.com/GreyhavenHQ/reflector/commit/5a5b3233820df9536da75e87ce6184a983d4713a))
* test selfhosted script ([#892](https://github.com/GreyhavenHQ/reflector/issues/892)) ([4d915e2](https://github.com/GreyhavenHQ/reflector/commit/4d915e2a9fe9f05f31cbd0018d9c2580daf7854f))
* token refresh locking ([#613](https://github.com/GreyhavenHQ/reflector/issues/613)) ([7f5a4c9](https://github.com/GreyhavenHQ/reflector/commit/7f5a4c9ddc7fd098860c8bdda2ca3b57f63ded2f))
* TypeError on not all arguments converted during string formatting in logger ([#667](https://github.com/GreyhavenHQ/reflector/issues/667)) ([565a629](https://github.com/GreyhavenHQ/reflector/commit/565a62900f5a02fc946b68f9269a42190ed70ab6))
* update transcript list on reprocess ([#676](https://github.com/GreyhavenHQ/reflector/issues/676)) ([9a71af1](https://github.com/GreyhavenHQ/reflector/commit/9a71af145ee9b833078c78d0c684590ab12e9f0e))
* upgrade nemo toolkit ([#678](https://github.com/GreyhavenHQ/reflector/issues/678)) ([eef6dc3](https://github.com/GreyhavenHQ/reflector/commit/eef6dc39037329b65804297786d852dddb0557f9))
* upgrade to nextjs 16 ([#888](https://github.com/GreyhavenHQ/reflector/issues/888)) ([f6cc032](https://github.com/GreyhavenHQ/reflector/commit/f6cc03286baf3e3a115afd3b22ae993ad7a4b7e3))
* use Daily API recording.duration as master source for transcript duration ([#844](https://github.com/GreyhavenHQ/reflector/issues/844)) ([8707c66](https://github.com/GreyhavenHQ/reflector/commit/8707c6694a80c939b6214bbc13331741f192e082))
* use structlog not logging ([#550](https://github.com/GreyhavenHQ/reflector/issues/550)) ([2fccd81](https://github.com/GreyhavenHQ/reflector/commit/2fccd81bcdb4866256bd521d24178c9e18ecec30))
* waveform can generate NaN in json database ([#481](https://github.com/GreyhavenHQ/reflector/issues/481)) ([f3ae187](https://github.com/GreyhavenHQ/reflector/commit/f3ae187274277a58049b5f2a14a34915f31b243e))
* webhook parity, pipeline rename, waveform constant fix ([#806](https://github.com/GreyhavenHQ/reflector/issues/806)) ([5f7b1ff](https://github.com/GreyhavenHQ/reflector/commit/5f7b1ff1a68ebbb907684c7c5f55c1f82dac8550))
* websocket tests ([#825](https://github.com/GreyhavenHQ/reflector/issues/825)) ([1ce1c7a](https://github.com/GreyhavenHQ/reflector/commit/1ce1c7a910b6c374115d2437b17f9d288ef094dc))
* webvtt db null expectation mismatch ([#556](https://github.com/GreyhavenHQ/reflector/issues/556)) ([07981e8](https://github.com/GreyhavenHQ/reflector/commit/07981e80909792956c3e7e24123bdc7666443c2f))
* whereby consent not displaying ([#505](https://github.com/GreyhavenHQ/reflector/issues/505)) ([24fabe3](https://github.com/GreyhavenHQ/reflector/commit/24fabe3e861ac04857264be5ec31d3a19804d54d))
* **www:** approve dependency build scripts for pnpm 11 ([#977](https://github.com/GreyhavenHQ/reflector/issues/977)) ([56324fd](https://github.com/GreyhavenHQ/reflector/commit/56324fd50e4a99ffb89cfb26117fb054c1a1c1a5))
* **www:** copy pnpm-workspace.yaml into Docker deps stage ([#975](https://github.com/GreyhavenHQ/reflector/issues/975)) ([3ad083e](https://github.com/GreyhavenHQ/reflector/commit/3ad083e527deed959ff9308a7e9aeb6ab4acc82b))
* **www:** stop leaking access and refresh tokens into frontend logs ([#973](https://github.com/GreyhavenHQ/reflector/issues/973)) ([19b19ff](https://github.com/GreyhavenHQ/reflector/commit/19b19ff6b5f934fcf5fcca6d0e4256b3d94df137))
* zulip and consent handler on the file pipeline ([#645](https://github.com/GreyhavenHQ/reflector/issues/645)) ([5f143fe](https://github.com/GreyhavenHQ/reflector/commit/5f143fe3640875dcb56c26694254a93189281d17))
* zulip stream and topic selection in share dialog ([#644](https://github.com/GreyhavenHQ/reflector/issues/644)) ([c546e69](https://github.com/GreyhavenHQ/reflector/commit/c546e69739e68bb74fbc877eb62609928e5b8de6))


### Miscellaneous Chores

* **main:** release 0.6.0 ([aea9de3](https://github.com/GreyhavenHQ/reflector/commit/aea9de393cd1d7789fbd96e7e9c78535432bdf8c))

## [1.0.1](https://github.com/GreyhavenHQ/reflector/compare/v1.0.0...v1.0.1) (2026-12-04)


### Bug Fixes

* not matching exact url events ([#994](https://github.com/GreyhavenHQ/reflector/issues/994)) ([833cc77](https://github.com/GreyhavenHQ/reflector/commit/833cc77ed73d576f5c86b767b0a210fd31d084bc))

## [0.48.1](https://github.com/GreyhavenHQ/reflector/compare/v0.48.0...v0.48.1) (2026-11-07)


### Bug Fixes

* hide transcript audio from anonymous downloads ([#989](https://github.com/GreyhavenHQ/reflector/issues/989)) ([259f96a](https://github.com/GreyhavenHQ/reflector/commit/259f96a85e8ad698ab84d4a4376d3b77839a633d))

## [0.48.0](https://github.com/GreyhavenHQ/reflector/compare/v0.47.1...v0.48.0) (2026-11-03)


### Features

* enable emojis reaction and hand raising ([#987](https://github.com/GreyhavenHQ/reflector/issues/987)) ([3e1f066](https://github.com/GreyhavenHQ/reflector/commit/3e1f0669e20f5d23004d4e564d724f0b0b08c85a))

## [0.47.1](https://github.com/GreyhavenHQ/reflector/compare/v0.47.0...v0.47.1) (2026-10-27)


### Bug Fixes

* **calendar:** keep scheduled meetings joinable and fix the fetch interval unit ([#985](https://github.com/GreyhavenHQ/reflector/issues/985)) ([569da23](https://github.com/GreyhavenHQ/reflector/commit/569da23b354456f1ea3bdc477ff96c17eddedecc))

## [0.47.0](https://github.com/GreyhavenHQ/reflector/compare/v0.46.2...v0.47.0) (2026-10-26)


### Features

* list attended meetings in browse and transcript API ([#984](https://github.com/GreyhavenHQ/reflector/issues/984)) ([51e7d1e](https://github.com/GreyhavenHQ/reflector/commit/51e7d1e1acb514833aefc441c3c77f8ef65ad44e))
* replace the transcript zip with a downloads panel ([#982](https://github.com/GreyhavenHQ/reflector/issues/982)) ([6923eea](https://github.com/GreyhavenHQ/reflector/commit/6923eea223ad134f44d44e7f008bc95e97a92541))

## [0.46.2](https://github.com/GreyhavenHQ/reflector/compare/v0.46.1...v0.46.2) (2026-08-24)


### Bug Fixes

* **www:** approve dependency build scripts for pnpm 11 ([#977](https://github.com/GreyhavenHQ/reflector/issues/977)) ([56324fd](https://github.com/GreyhavenHQ/reflector/commit/56324fd50e4a99ffb89cfb26117fb054c1a1c1a5))

## [0.46.1](https://github.com/GreyhavenHQ/reflector/compare/v0.46.0...v0.46.1) (2026-08-24)


### Bug Fixes

* **www:** copy pnpm-workspace.yaml into Docker deps stage ([#975](https://github.com/GreyhavenHQ/reflector/issues/975)) ([3ad083e](https://github.com/GreyhavenHQ/reflector/commit/3ad083e527deed959ff9308a7e9aeb6ab4acc82b))

## [0.46.0](https://github.com/GreyhavenHQ/reflector/compare/v0.45.0...v0.46.0) (2026-08-24)


### Features

* tag outbound LLM calls with app and context attribution ([#971](https://github.com/GreyhavenHQ/reflector/issues/971)) ([70d38db](https://github.com/GreyhavenHQ/reflector/commit/70d38db97080bd3a182fbc06d171970e1288adc6))
* **www:** show room and date on the transcript detail page ([#972](https://github.com/GreyhavenHQ/reflector/issues/972)) ([a9e74ec](https://github.com/GreyhavenHQ/reflector/commit/a9e74eccf22741f06b0340d233a93b1801e5fee9))


### Bug Fixes

* allow rejoining a long-running meeting ([#974](https://github.com/GreyhavenHQ/reflector/issues/974)) ([b77b237](https://github.com/GreyhavenHQ/reflector/commit/b77b237b8369a944d4b4ed276dd6df87c8de3387))
* past due meetings are now 8h for ics ([#958](https://github.com/GreyhavenHQ/reflector/issues/958)) ([52888f6](https://github.com/GreyhavenHQ/reflector/commit/52888f692fee2c5c06f62e51230b0ecfd54b8814))
* **www:** stop leaking access and refresh tokens into frontend logs ([#973](https://github.com/GreyhavenHQ/reflector/issues/973)) ([19b19ff](https://github.com/GreyhavenHQ/reflector/commit/19b19ff6b5f934fcf5fcca6d0e4256b3d94df137))

## [0.45.0](https://github.com/GreyhavenHQ/reflector/compare/v0.44.0...v0.45.0) (2026-04-09)


### Features

* make video recording optional, deleting video tracks ([#954](https://github.com/GreyhavenHQ/reflector/issues/954)) ([ee8db36](https://github.com/GreyhavenHQ/reflector/commit/ee8db36f2cd93b8f1ff4f4318e331fe2bac219c5))


### Bug Fixes

* better topic chunking and subject extraction ([#952](https://github.com/GreyhavenHQ/reflector/issues/952)) ([5f0c563](https://github.com/GreyhavenHQ/reflector/commit/5f0c5635eb77955b70168242ad7c336a20c98dd0))
* inline imports ([#955](https://github.com/GreyhavenHQ/reflector/issues/955)) ([739cd51](https://github.com/GreyhavenHQ/reflector/commit/739cd513751cd52d8e3d6d80b64568b1cf409414))

## [0.44.0](https://github.com/GreyhavenHQ/reflector/compare/v0.43.0...v0.44.0) (2026-04-07)


### Features

* allow livekit to work with tunnels udp and tcp with quickguide ([#948](https://github.com/GreyhavenHQ/reflector/issues/948)) ([f4f94a0](https://github.com/GreyhavenHQ/reflector/commit/f4f94a0d9998030e5ef7f01935d99722045165ac))
* Livekit - Selfhost video room solution ([#946](https://github.com/GreyhavenHQ/reflector/issues/946)) ([bc8338f](https://github.com/GreyhavenHQ/reflector/commit/bc8338fa4f136534f5f27784f5dd10d47cecf412))


### Bug Fixes

* allow anonymous recording start and add light theme email icon ([#949](https://github.com/GreyhavenHQ/reflector/issues/949)) ([08c276e](https://github.com/GreyhavenHQ/reflector/commit/08c276e4f493c7960158a44e77062af1b30c3352))
* deactivate meeting button and better deactivation heuristics ([#950](https://github.com/GreyhavenHQ/reflector/issues/950)) ([26239f0](https://github.com/GreyhavenHQ/reflector/commit/26239f05a34af07ebba764d669343c32e40e63bf))

## [0.43.0](https://github.com/GreyhavenHQ/reflector/compare/v0.42.0...v0.43.0) (2026-03-31)


### Features

* show trash for soft deleted transcripts and hard delete option ([#942](https://github.com/GreyhavenHQ/reflector/issues/942)) ([ec8b497](https://github.com/GreyhavenHQ/reflector/commit/ec8b49738e8e76f6e5d2496a42cb454ef6c2d7c7))


### Bug Fixes

* add parakeet as default transcriber and fix diarizer image ([#939](https://github.com/GreyhavenHQ/reflector/issues/939)) ([cc9c5cd](https://github.com/GreyhavenHQ/reflector/commit/cc9c5cd4a5f4123ef957ad82461ca37a727d1ba6))
* cpu usage + email improvements ([#944](https://github.com/GreyhavenHQ/reflector/issues/944)) ([8c4f5e9](https://github.com/GreyhavenHQ/reflector/commit/8c4f5e9c0f893f4cb029595505b53136f04760f4))

## [0.42.0](https://github.com/GreyhavenHQ/reflector/compare/v0.41.0...v0.42.0) (2026-03-30)


### Features

* custom ca for caddy ([#931](https://github.com/GreyhavenHQ/reflector/issues/931)) ([12bf0c2](https://github.com/GreyhavenHQ/reflector/commit/12bf0c2d77f9915b79b1eb1decd77ed2dadbb31d))
* mixdown modal services + processor pattern ([#936](https://github.com/GreyhavenHQ/reflector/issues/936)) ([d164e48](https://github.com/GreyhavenHQ/reflector/commit/d164e486cc33ff8babf6cff6c163893cfc56fd76))


### Bug Fixes

* grpc tls for local hatchet ([#937](https://github.com/GreyhavenHQ/reflector/issues/937)) ([a22789d](https://github.com/GreyhavenHQ/reflector/commit/a22789d5486bf8b83e33ab2fb5eb3ee9799c6d47))
* remove share public from integration tests ([#938](https://github.com/GreyhavenHQ/reflector/issues/938)) ([7b3b5b9](https://github.com/GreyhavenHQ/reflector/commit/7b3b5b98586449afd0b6996ba9fd7aec8308bbc6))

## [0.41.0](https://github.com/GreyhavenHQ/reflector/compare/v0.40.0...v0.41.0) (2026-03-25)


### Features

* add auto-generated captions, speaker-colored progress bar with sync controls, and speaker tooltip to cloud video player ([#926](https://github.com/GreyhavenHQ/reflector/issues/926)) ([f19113a](https://github.com/GreyhavenHQ/reflector/commit/f19113a3cfa27797a70b9496bfcf1baff9d89f0d))
* send email in share transcript and add email sending in room ([#924](https://github.com/GreyhavenHQ/reflector/issues/924)) ([e2ba502](https://github.com/GreyhavenHQ/reflector/commit/e2ba502697ce331c4d87fb019648fcbe4e7cca73))
* zulip dag monitor for failed runs ([#928](https://github.com/GreyhavenHQ/reflector/issues/928)) ([1f98790](https://github.com/GreyhavenHQ/reflector/commit/1f98790e7bc58013690ec81aefa051da5e36e93e))

## [0.40.0](https://github.com/GreyhavenHQ/reflector/compare/v0.39.0...v0.40.0) (2026-03-20)


### Features

* allow participants to ask for email transcript ([#923](https://github.com/GreyhavenHQ/reflector/issues/923)) ([55222ec](https://github.com/GreyhavenHQ/reflector/commit/55222ecc4736f99ad461f03a006c8d97b5876142))
* download files, show cloud video, solf deletion with no reprocessing ([#920](https://github.com/GreyhavenHQ/reflector/issues/920)) ([a76f114](https://github.com/GreyhavenHQ/reflector/commit/a76f1143783d3cf137a8847a851b72302e04445b))

## [0.39.0](https://github.com/GreyhavenHQ/reflector/compare/v0.38.2...v0.39.0) (2026-03-18)


### Features

* migrate file and live post-processing pipelines from Celery to Hatchet workflow engine ([#911](https://github.com/GreyhavenHQ/reflector/issues/911)) ([37a1f01](https://github.com/GreyhavenHQ/reflector/commit/37a1f0185057dd43b68df2b12bb08d3b18e28d34))


### Bug Fixes

* integration tests runner in CI ([#919](https://github.com/GreyhavenHQ/reflector/issues/919)) ([1e396ca](https://github.com/GreyhavenHQ/reflector/commit/1e396ca0ca91bc9d2645ddfc63a1576469491faa))
* latest vulns ([#915](https://github.com/GreyhavenHQ/reflector/issues/915)) ([a9200d3](https://github.com/GreyhavenHQ/reflector/commit/a9200d35bf856f65f24a4f34931ebe0d75ad0382))

## [0.38.2](https://github.com/GreyhavenHQ/reflector/compare/v0.38.1...v0.38.2) (2026-03-12)


### Bug Fixes

* add auth guards to prevent anonymous access to write endpoints in non-public mode ([#907](https://github.com/GreyhavenHQ/reflector/issues/907)) ([cf6e867](https://github.com/GreyhavenHQ/reflector/commit/cf6e867cf12c42411e5a7412f6ec44eee8351665))
* add tests that check some of the issues are already fixed ([#905](https://github.com/GreyhavenHQ/reflector/issues/905)) ([b53c8da](https://github.com/GreyhavenHQ/reflector/commit/b53c8da3981c394bdab08504b45d25f62c35495a))

## [0.38.1](https://github.com/GreyhavenHQ/reflector/compare/v0.38.0...v0.38.1) (2026-03-06)


### Bug Fixes

* pin hatchet sdk version ([#903](https://github.com/GreyhavenHQ/reflector/issues/903)) ([504ca74](https://github.com/GreyhavenHQ/reflector/commit/504ca74184211eda9020d0b38ba7bd2b55d09991))

## [0.38.0](https://github.com/GreyhavenHQ/reflector/compare/v0.37.0...v0.38.0) (2026-03-06)


### Features

* 3-mode selfhosted refactoring (--gpu, --cpu, --hosted) + audio token auth fallback ([#896](https://github.com/GreyhavenHQ/reflector/issues/896)) ([a682846](https://github.com/GreyhavenHQ/reflector/commit/a6828466456407c808302e9eb8dc4b4f0614dd6f))


### Bug Fixes

* improve hatchet workflow reliability ([#900](https://github.com/GreyhavenHQ/reflector/issues/900)) ([c155f66](https://github.com/GreyhavenHQ/reflector/commit/c155f669825e8e2a6e929821a1ef0bd94237dc11))

## [0.37.0](https://github.com/GreyhavenHQ/reflector/compare/v0.36.0...v0.37.0) (2026-03-03)


### Features

* enable daily co in selfhosted + only schedule tasks when necessary ([#883](https://github.com/GreyhavenHQ/reflector/issues/883)) ([045eae8](https://github.com/GreyhavenHQ/reflector/commit/045eae8ff2014a7b83061045e3c8cb25cce9d60a))


### Bug Fixes

* aws storage construction ([#895](https://github.com/GreyhavenHQ/reflector/issues/895)) ([f5ec2d2](https://github.com/GreyhavenHQ/reflector/commit/f5ec2d28cfa2de9b2b4aeec81966737b740689c2))
* remaining dependabot security issues ([#890](https://github.com/GreyhavenHQ/reflector/issues/890)) ([0931095](https://github.com/GreyhavenHQ/reflector/commit/0931095f49e61216e651025ce92be460e6a9df9e))
* test selfhosted script ([#892](https://github.com/GreyhavenHQ/reflector/issues/892)) ([4d915e2](https://github.com/GreyhavenHQ/reflector/commit/4d915e2a9fe9f05f31cbd0018d9c2580daf7854f))
* upgrade to nextjs 16 ([#888](https://github.com/GreyhavenHQ/reflector/issues/888)) ([f6cc032](https://github.com/GreyhavenHQ/reflector/commit/f6cc03286baf3e3a115afd3b22ae993ad7a4b7e3))

## [0.35.1](https://github.com/GreyhavenHQ/reflector/compare/v0.35.0...v0.35.1) (2026-02-25)


### Bug Fixes

* enable sentry on frontend ([#876](https://github.com/GreyhavenHQ/reflector/issues/876)) ([bc6bb63](https://github.com/GreyhavenHQ/reflector/commit/bc6bb63c32dc84be5d3b00388618d53f04f64e35))
* switch structured output to tool-call with reflection retry ([#879](https://github.com/GreyhavenHQ/reflector/issues/879)) ([5d54758](https://github.com/GreyhavenHQ/reflector/commit/5d547586ef0f54514d1d65aacca8e57869013a82))

## [0.35.0](https://github.com/Monadical-SAS/reflector/compare/v0.34.0...v0.35.0) (2026-02-23)


### Features

* Add Single User authentication to Selfhosted ([#870](https://github.com/Monadical-SAS/reflector/issues/870)) ([c8db373](https://github.com/Monadical-SAS/reflector/commit/c8db37362b6cfd8f772aee8857de2909f283c029))

## [0.34.0](https://github.com/Monadical-SAS/reflector/compare/v0.33.0...v0.34.0) (2026-02-20)


### Features

* add Caddy reverse proxy with auto HTTPS for LAN access and auto-derive WebSocket URL ([#863](https://github.com/Monadical-SAS/reflector/issues/863)) ([7f2a401](https://github.com/Monadical-SAS/reflector/commit/7f2a4013cbb3d3ee3e76885f28d73331dcaf325c))
* add change_seq to transcripts for ingestion support ([#868](https://github.com/Monadical-SAS/reflector/issues/868)) ([d4cc6be](https://github.com/Monadical-SAS/reflector/commit/d4cc6be1fed56ea7fba06acb8d50c9de43b26b07))
* local llm support + standalone-script doc/draft ([#856](https://github.com/Monadical-SAS/reflector/issues/856)) ([b468427](https://github.com/Monadical-SAS/reflector/commit/b468427f1bb12634f5840990e9d64b2c145d7c1a))
* remove network_mode host for standalone WebRTC ([#864](https://github.com/Monadical-SAS/reflector/issues/864)) ([9dbf155](https://github.com/Monadical-SAS/reflector/commit/9dbf155be4de7c059035a75f90c7bf0845344b74))
* standalone frontend uses production build instead of dev server ([#862](https://github.com/Monadical-SAS/reflector/issues/862)) ([5bca925](https://github.com/Monadical-SAS/reflector/commit/5bca92510a5c33f8baeeaac2c346fb1978366ac8))


### Bug Fixes

* auto-rebuild standalone images and blank Hatchet vars ([3d13e5d](https://github.com/Monadical-SAS/reflector/commit/3d13e5d42fc53ce3c005841265ed1e8735a61518))
* check compose version output, not just exit code ([e57c618](https://github.com/Monadical-SAS/reflector/commit/e57c6186f92d66e4525786e56b018c08cf792d2f))
* check for Docker BuildKit (buildx) before building images ([14a8b58](https://github.com/Monadical-SAS/reflector/commit/14a8b5808e5aed860e55aaed35a0fdf8b2f4afa3))
* check for Docker Compose plugin before running standalone setup ([36a8dae](https://github.com/Monadical-SAS/reflector/commit/36a8daee61c2b7a0937fd0914d51fb4ea8212ae7))
* live flow real-time updates during processing ([#861](https://github.com/Monadical-SAS/reflector/issues/861)) ([972a52d](https://github.com/Monadical-SAS/reflector/commit/972a52d22f989f9e2c6f52362b3f1a4e17773663))
* remove max_tokens cap to support thinking models (Kimi-K2.5) ([#869](https://github.com/Monadical-SAS/reflector/issues/869)) ([527a069](https://github.com/Monadical-SAS/reflector/commit/527a069ba9eff6717ccd4bb1e839674edebffceb))
* standalone on ubuntu ([#865](https://github.com/Monadical-SAS/reflector/issues/865)) ([a8ad237](https://github.com/Monadical-SAS/reflector/commit/a8ad237d8571d5ef5c78fb4427c538592d6a7b43))
* standalone server networking and setup diagnostics ([695f3c4](https://github.com/Monadical-SAS/reflector/commit/695f3c49285254869f6a6cbd5f860d1169fa4daa))

## [0.33.0](https://github.com/Monadical-SAS/reflector/compare/v0.32.2...v0.33.0) (2026-02-05)


### Features

* Daily+hatchet default ([#846](https://github.com/Monadical-SAS/reflector/issues/846)) ([15ab2e3](https://github.com/Monadical-SAS/reflector/commit/15ab2e306eacf575494b4b5d2b2ad779d44a1c7f))


### Bug Fixes

* websocket tests ([#825](https://github.com/Monadical-SAS/reflector/issues/825)) ([1ce1c7a](https://github.com/Monadical-SAS/reflector/commit/1ce1c7a910b6c374115d2437b17f9d288ef094dc))

## [0.32.2](https://github.com/Monadical-SAS/reflector/compare/v0.32.1...v0.32.2) (2026-02-03)


### Bug Fixes

* increase TIMEOUT_MEDIUM from 2m to 5m for LLM tasks ([#843](https://github.com/Monadical-SAS/reflector/issues/843)) ([4acde4b](https://github.com/Monadical-SAS/reflector/commit/4acde4b7fdef88cc02ca12cf38c9020b05ed96ac))
* make caddy optional ([#841](https://github.com/Monadical-SAS/reflector/issues/841)) ([a2ed7d6](https://github.com/Monadical-SAS/reflector/commit/a2ed7d60d557b551a5b64e4dfd909b63a791d9fc))
* use Daily API recording.duration as master source for transcript duration ([#844](https://github.com/Monadical-SAS/reflector/issues/844)) ([8707c66](https://github.com/Monadical-SAS/reflector/commit/8707c6694a80c939b6214bbc13331741f192e082))

## [0.32.1](https://github.com/Monadical-SAS/reflector/compare/v0.32.0...v0.32.1) (2026-01-30)


### Bug Fixes

* daily multitrack pipeline finalze dependency fix ([23eb137](https://github.com/Monadical-SAS/reflector/commit/23eb1371cb9348c4b81eb12ad506b582f8a4799e))
* match httpx pad with hatchet audio timeout ([c05d1f0](https://github.com/Monadical-SAS/reflector/commit/c05d1f03cd8369fc06efd455527e50246887efd0))

## [0.32.0](https://github.com/Monadical-SAS/reflector/compare/v0.31.0...v0.32.0) (2026-01-30)


### Features

* modal padding ([#837](https://github.com/Monadical-SAS/reflector/issues/837)) ([7fde64e](https://github.com/Monadical-SAS/reflector/commit/7fde64e2529a1d37b0f7507c62d983a7bd0b5b89))

## [0.31.0](https://github.com/Monadical-SAS/reflector/compare/v0.30.0...v0.31.0) (2026-01-23)


### Features

* mixdown optional ([#834](https://github.com/Monadical-SAS/reflector/issues/834)) ([fc3ef6c](https://github.com/Monadical-SAS/reflector/commit/fc3ef6c8933231c731fad84e7477a476a6220a5e))

## [0.30.0](https://github.com/Monadical-SAS/reflector/compare/v0.29.0...v0.30.0) (2026-01-23)


### Features

* brady bunch ([#816](https://github.com/Monadical-SAS/reflector/issues/816)) ([6c175a1](https://github.com/Monadical-SAS/reflector/commit/6c175a11d8a3745095bfad06a4ad3ccdfd278433))

## [0.29.0](https://github.com/Monadical-SAS/reflector/compare/v0.28.1...v0.29.0) (2026-01-21)


### Features

* set hatchet as default for multitracks ([#822](https://github.com/Monadical-SAS/reflector/issues/822)) ([c723752](https://github.com/Monadical-SAS/reflector/commit/c723752b7e15aa48a41ad22856f147a5517d3f46))

## [0.28.1](https://github.com/Monadical-SAS/reflector/compare/v0.28.0...v0.28.1) (2026-01-21)


### Bug Fixes

* ics non-sync bugfix ([#823](https://github.com/Monadical-SAS/reflector/issues/823)) ([23d2bc2](https://github.com/Monadical-SAS/reflector/commit/23d2bc283d4d02187b250d2055103e0374ee93d6))

## [0.28.0](https://github.com/Monadical-SAS/reflector/compare/v0.27.0...v0.28.0) (2026-01-20)


### Features

* worker affinity ([#819](https://github.com/Monadical-SAS/reflector/issues/819)) ([3b6540e](https://github.com/Monadical-SAS/reflector/commit/3b6540eae5b597449f98661bdf15483b77be3268))

## [0.27.0](https://github.com/Monadical-SAS/reflector/compare/v0.26.0...v0.27.0) (2025-12-26)


### Features

* devex/hatchet log progress track ([#813](https://github.com/Monadical-SAS/reflector/issues/813)) ([2d0df48](https://github.com/Monadical-SAS/reflector/commit/2d0df487674e5486208cd599e3338ebff8b6e470))


### Bug Fixes

* webhook parity, pipeline rename, waveform constant fix ([#806](https://github.com/Monadical-SAS/reflector/issues/806)) ([5f7b1ff](https://github.com/Monadical-SAS/reflector/commit/5f7b1ff1a68ebbb907684c7c5f55c1f82dac8550))

## [0.26.0](https://github.com/Monadical-SAS/reflector/compare/v0.25.0...v0.26.0) (2025-12-23)


### Features

* parallelize hatchet ([#804](https://github.com/Monadical-SAS/reflector/issues/804)) ([594bcc0](https://github.com/Monadical-SAS/reflector/commit/594bcc09e0ca744163de2f1525ebbf7c52a68448))

## [0.25.0](https://github.com/Monadical-SAS/reflector/compare/v0.24.0...v0.25.0) (2025-12-22)


### Features

* consent disable feature ([#799](https://github.com/Monadical-SAS/reflector/issues/799)) ([2257834](https://github.com/Monadical-SAS/reflector/commit/225783496f2e265d5cb58e3539a20bf6b55589b8))
* durable ([#794](https://github.com/Monadical-SAS/reflector/issues/794)) ([1dac999](https://github.com/Monadical-SAS/reflector/commit/1dac999b56997582ce400e7d56e915adc1e4728d))
* increase daily recording max duration ([#801](https://github.com/Monadical-SAS/reflector/issues/801)) ([f580b99](https://github.com/Monadical-SAS/reflector/commit/f580b996eef49cce16433c505abfc6454dd45de1))


### Bug Fixes

* logout redirect ([#802](https://github.com/Monadical-SAS/reflector/issues/802)) ([f0ee7b5](https://github.com/Monadical-SAS/reflector/commit/f0ee7b531a0911f214ccbb84d399e9a6c9b700c0))

## [0.24.0](https://github.com/Monadical-SAS/reflector/compare/v0.23.2...v0.24.0) (2025-12-18)


### Features

* identify action items ([#790](https://github.com/Monadical-SAS/reflector/issues/790)) ([964cd78](https://github.com/Monadical-SAS/reflector/commit/964cd78bb699d83d012ae4b8c96565df25b90a5d))


### Bug Fixes

* automatically reprocess daily recordings ([#797](https://github.com/Monadical-SAS/reflector/issues/797)) ([5f458aa](https://github.com/Monadical-SAS/reflector/commit/5f458aa4a7ec3d00ca5ec49d62fcc8ad232b138e))
* daily video optimisation ([#789](https://github.com/Monadical-SAS/reflector/issues/789)) ([16284e1](https://github.com/Monadical-SAS/reflector/commit/16284e1ac3faede2b74f0d91b50c0b5612af2c35))
* main menu login ([#800](https://github.com/Monadical-SAS/reflector/issues/800)) ([0bc971b](https://github.com/Monadical-SAS/reflector/commit/0bc971ba966a52d719c8c240b47dc7b3bdea4391))
* retry on workflow timeout ([#798](https://github.com/Monadical-SAS/reflector/issues/798)) ([5f7dfad](https://github.com/Monadical-SAS/reflector/commit/5f7dfadabd3e8017406ad3720ba495a59963ee34))

## [0.23.2](https://github.com/Monadical-SAS/reflector/compare/v0.23.1...v0.23.2) (2025-12-11)


### Bug Fixes

* build on push tags ([#785](https://github.com/Monadical-SAS/reflector/issues/785)) ([d7f140b](https://github.com/Monadical-SAS/reflector/commit/d7f140b7d1f4660d5da7a0da1357f68869e0b5cd))

## [0.23.1](https://github.com/Monadical-SAS/reflector/compare/v0.23.0...v0.23.1) (2025-12-11)


### Bug Fixes

* populate room_name in transcript GET endpoint ([#783](https://github.com/Monadical-SAS/reflector/issues/783)) ([0eba147](https://github.com/Monadical-SAS/reflector/commit/0eba1470181c7b9e0a79964a1ef28c09bcbdd9d7))

## [0.23.0](https://github.com/Monadical-SAS/reflector/compare/v0.22.4...v0.23.0) (2025-12-10)


### Features

* dockerhub ci ([#772](https://github.com/Monadical-SAS/reflector/issues/772)) ([00549f1](https://github.com/Monadical-SAS/reflector/commit/00549f153ade922cf4cb6c5358a7d11a39c426d2))
* llm retries ([#739](https://github.com/Monadical-SAS/reflector/issues/739)) ([61f0e29](https://github.com/Monadical-SAS/reflector/commit/61f0e29d4c51eab54ee67af92141fbb171e8ccaa))


### Bug Fixes

* celery inspect bug sidestep in restart script ([#766](https://github.com/Monadical-SAS/reflector/issues/766)) ([ec17ed7](https://github.com/Monadical-SAS/reflector/commit/ec17ed7b587cf6ee143646baaee67a7c017044d4))
* deploy frontend to coolify ([#779](https://github.com/Monadical-SAS/reflector/issues/779)) ([91650ec](https://github.com/Monadical-SAS/reflector/commit/91650ec65f65713faa7ee0dcfb75af427b7c4ba0))
* hide rooms settings instead of disabling ([#763](https://github.com/Monadical-SAS/reflector/issues/763)) ([3ad78be](https://github.com/Monadical-SAS/reflector/commit/3ad78be7628c0d029296b301a0e87236c76b7598))
* return participant emails from transcript endpoint ([#769](https://github.com/Monadical-SAS/reflector/issues/769)) ([d3a5cd1](https://github.com/Monadical-SAS/reflector/commit/d3a5cd12d2d0d9c32af2d5bd9322e030ef69b85d))

## [0.22.4](https://github.com/Monadical-SAS/reflector/compare/v0.22.3...v0.22.4) (2025-12-02)


### Bug Fixes

* Multitrack mixdown optimisation 2 ([#764](https://github.com/Monadical-SAS/reflector/issues/764)) ([bd5df1c](https://github.com/Monadical-SAS/reflector/commit/bd5df1ce2ebf35d7f3413b295e56937a9a28ef7b))

## [0.22.3](https://github.com/Monadical-SAS/reflector/compare/v0.22.2...v0.22.3) (2025-12-02)


### Bug Fixes

* align daily room settings ([#759](https://github.com/Monadical-SAS/reflector/issues/759)) ([28f87c0](https://github.com/Monadical-SAS/reflector/commit/28f87c09dc459846873d0dde65b03e3d7b2b9399))

## [0.22.2](https://github.com/Monadical-SAS/reflector/compare/v0.22.1...v0.22.2) (2025-12-02)


### Bug Fixes

* daily auto refresh fix ([#755](https://github.com/Monadical-SAS/reflector/issues/755)) ([fe47c46](https://github.com/Monadical-SAS/reflector/commit/fe47c46489c5aa0cc538109f7559cc9accb35c01))
* Skip mixdown for multitrack ([#760](https://github.com/Monadical-SAS/reflector/issues/760)) ([b51b7aa](https://github.com/Monadical-SAS/reflector/commit/b51b7aa9176c1a53ba57ad99f5e976c804a1e80c))

## [0.22.1](https://github.com/Monadical-SAS/reflector/compare/v0.22.0...v0.22.1) (2025-11-27)


### Bug Fixes

* participants update from daily ([#749](https://github.com/Monadical-SAS/reflector/issues/749)) ([7f0b728](https://github.com/Monadical-SAS/reflector/commit/7f0b728991c1b9f9aae702c96297eae63b561ef5))

## [0.22.0](https://github.com/Monadical-SAS/reflector/compare/v0.21.0...v0.22.0) (2025-11-26)


### Features

* Multitrack segmentation ([#747](https://github.com/Monadical-SAS/reflector/issues/747)) ([d63040e](https://github.com/Monadical-SAS/reflector/commit/d63040e2fdc07e7b272e85a39eb2411cd6a14798))

## [0.21.0](https://github.com/Monadical-SAS/reflector/compare/v0.20.0...v0.21.0) (2025-11-26)


### Features

* add transcript format parameter to GET endpoint ([#709](https://github.com/Monadical-SAS/reflector/issues/709)) ([f6ca075](https://github.com/Monadical-SAS/reflector/commit/f6ca07505f34483b02270a2ef3bd809e9d2e1045))

## [0.20.0](https://github.com/Monadical-SAS/reflector/compare/v0.19.0...v0.20.0) (2025-11-25)


### Features

* link transcript participants ([#737](https://github.com/Monadical-SAS/reflector/issues/737)) ([9bec398](https://github.com/Monadical-SAS/reflector/commit/9bec39808fc6322612d8b87e922a6f7901fc01c1))
* transcript restart script ([#742](https://github.com/Monadical-SAS/reflector/issues/742)) ([86d5e26](https://github.com/Monadical-SAS/reflector/commit/86d5e26224bb55a0f1cc785aeda52065bb92ee6f))

## [0.19.0](https://github.com/Monadical-SAS/reflector/compare/v0.18.0...v0.19.0) (2025-11-25)


### Features

* dailyco api module ([#725](https://github.com/Monadical-SAS/reflector/issues/725)) ([4287f8b](https://github.com/Monadical-SAS/reflector/commit/4287f8b8aeee60e51db7539f4dcbda5f6e696bd8))
* dailyco poll ([#730](https://github.com/Monadical-SAS/reflector/issues/730)) ([8e438ca](https://github.com/Monadical-SAS/reflector/commit/8e438ca285152bd48fdc42767e706fb448d3525c))
* multitrack cli ([#735](https://github.com/Monadical-SAS/reflector/issues/735)) ([11731c9](https://github.com/Monadical-SAS/reflector/commit/11731c9d38439b04e93b1c3afbd7090bad11a11f))


### Bug Fixes

* default platform fix ([#736](https://github.com/Monadical-SAS/reflector/issues/736)) ([c442a62](https://github.com/Monadical-SAS/reflector/commit/c442a627873ca667656eeaefb63e54ab10b8d19e))
* parakeet vad not getting the end timestamp ([#728](https://github.com/Monadical-SAS/reflector/issues/728)) ([18ed713](https://github.com/Monadical-SAS/reflector/commit/18ed7133693653ef4ddac6c659a8c14b320d1657))
* start raw tracks recording ([#729](https://github.com/Monadical-SAS/reflector/issues/729)) ([3e47c2c](https://github.com/Monadical-SAS/reflector/commit/3e47c2c0573504858e0d2e1798b6ed31f16b4a5d))

## [0.18.0](https://github.com/Monadical-SAS/reflector/compare/v0.17.0...v0.18.0) (2025-11-14)


### Features

* daily QOL: participants dictionary ([#721](https://github.com/Monadical-SAS/reflector/issues/721)) ([b20cad7](https://github.com/Monadical-SAS/reflector/commit/b20cad76e69fb6a76405af299a005f1ddcf60eae))


### Bug Fixes

* add proccessing page to file upload and reprocessing ([#650](https://github.com/Monadical-SAS/reflector/issues/650)) ([28a7258](https://github.com/Monadical-SAS/reflector/commit/28a7258e45317b78e60e6397be2bc503647eaace))
* copy transcript ([#674](https://github.com/Monadical-SAS/reflector/issues/674)) ([a9a4f32](https://github.com/Monadical-SAS/reflector/commit/a9a4f32324f66c838e081eee42bb9502f38c1db1))

## [0.17.0](https://github.com/Monadical-SAS/reflector/compare/v0.16.0...v0.17.0) (2025-11-13)


### Features

* add API key management UI ([#716](https://github.com/Monadical-SAS/reflector/issues/716)) ([372202b](https://github.com/Monadical-SAS/reflector/commit/372202b0e1a86823900b0aa77be1bfbc2893d8a1))
* daily.co support as alternative to whereby ([#691](https://github.com/Monadical-SAS/reflector/issues/691)) ([1473fd8](https://github.com/Monadical-SAS/reflector/commit/1473fd82dc472c394cbaa2987212ad662a74bcac))

## [0.16.0](https://github.com/Monadical-SAS/reflector/compare/v0.15.0...v0.16.0) (2025-10-24)


### Features

* search date filter ([#710](https://github.com/Monadical-SAS/reflector/issues/710)) ([962c40e](https://github.com/Monadical-SAS/reflector/commit/962c40e2b6428ac42fd10aea926782d7a6f3f902))

## [0.15.0](https://github.com/Monadical-SAS/reflector/compare/v0.14.0...v0.15.0) (2025-10-20)


### Features

* api tokens  ([#705](https://github.com/Monadical-SAS/reflector/issues/705)) ([9a258ab](https://github.com/Monadical-SAS/reflector/commit/9a258abc0209b0ac3799532a507ea6a9125d703a))

## [0.14.0](https://github.com/Monadical-SAS/reflector/compare/v0.13.1...v0.14.0) (2025-10-08)


### Features

* Add calendar event data to transcript webhook payload ([#689](https://github.com/Monadical-SAS/reflector/issues/689)) ([5f6910e](https://github.com/Monadical-SAS/reflector/commit/5f6910e5131b7f28f86c9ecdcc57fed8412ee3cd))
* container build for www / github ([#672](https://github.com/Monadical-SAS/reflector/issues/672)) ([969bd84](https://github.com/Monadical-SAS/reflector/commit/969bd84fcc14851d1a101412a0ba115f1b7cde82))
* docker-compose for production frontend ([#664](https://github.com/Monadical-SAS/reflector/issues/664)) ([5bf64b5](https://github.com/Monadical-SAS/reflector/commit/5bf64b5a41f64535e22849b4bb11734d4dbb4aae))


### Bug Fixes

* restore feature boolean logic ([#671](https://github.com/Monadical-SAS/reflector/issues/671)) ([3660884](https://github.com/Monadical-SAS/reflector/commit/36608849ec64e953e3be456172502762e3c33df9))
* security review ([#656](https://github.com/Monadical-SAS/reflector/issues/656)) ([5d98754](https://github.com/Monadical-SAS/reflector/commit/5d98754305c6c540dd194dda268544f6d88bfaf8))
* update transcript list on reprocess ([#676](https://github.com/Monadical-SAS/reflector/issues/676)) ([9a71af1](https://github.com/Monadical-SAS/reflector/commit/9a71af145ee9b833078c78d0c684590ab12e9f0e))
* upgrade nemo toolkit ([#678](https://github.com/Monadical-SAS/reflector/issues/678)) ([eef6dc3](https://github.com/Monadical-SAS/reflector/commit/eef6dc39037329b65804297786d852dddb0557f9))

## [0.13.1](https://github.com/Monadical-SAS/reflector/compare/v0.13.0...v0.13.1) (2025-09-22)


### Bug Fixes

* TypeError on not all arguments converted during string formatting in logger ([#667](https://github.com/Monadical-SAS/reflector/issues/667)) ([565a629](https://github.com/Monadical-SAS/reflector/commit/565a62900f5a02fc946b68f9269a42190ed70ab6))

## [0.13.0](https://github.com/Monadical-SAS/reflector/compare/v0.12.1...v0.13.0) (2025-09-19)


### Features

* room form edit with enter ([#662](https://github.com/Monadical-SAS/reflector/issues/662)) ([47716f6](https://github.com/Monadical-SAS/reflector/commit/47716f6e5ddee952609d2fa0ffabdfa865286796))


### Bug Fixes

* invalid cleanup call ([#660](https://github.com/Monadical-SAS/reflector/issues/660)) ([0abcebf](https://github.com/Monadical-SAS/reflector/commit/0abcebfc9491f87f605f21faa3e53996fafedd9a))

## [0.12.1](https://github.com/Monadical-SAS/reflector/compare/v0.12.0...v0.12.1) (2025-09-17)


### Bug Fixes

* production blocked because having existing meeting with room_id null ([#657](https://github.com/Monadical-SAS/reflector/issues/657)) ([870e860](https://github.com/Monadical-SAS/reflector/commit/870e8605171a27155a9cbee215eeccb9a8d6c0a2))

## [0.12.0](https://github.com/Monadical-SAS/reflector/compare/v0.11.0...v0.12.0) (2025-09-17)


### Features

* calendar integration ([#608](https://github.com/Monadical-SAS/reflector/issues/608)) ([6f680b5](https://github.com/Monadical-SAS/reflector/commit/6f680b57954c688882c4ed49f40f161c52a00a24))
* self-hosted gpu api ([#636](https://github.com/Monadical-SAS/reflector/issues/636)) ([ab859d6](https://github.com/Monadical-SAS/reflector/commit/ab859d65a6bded904133a163a081a651b3938d42))


### Bug Fixes

* ignore player hotkeys for text inputs ([#646](https://github.com/Monadical-SAS/reflector/issues/646)) ([fa049e8](https://github.com/Monadical-SAS/reflector/commit/fa049e8d068190ce7ea015fd9fcccb8543f54a3f))

## [0.11.0](https://github.com/Monadical-SAS/reflector/compare/v0.10.0...v0.11.0) (2025-09-16)


### Features

* remove profanity filter that was there for conference ([#652](https://github.com/Monadical-SAS/reflector/issues/652)) ([b42f7cf](https://github.com/Monadical-SAS/reflector/commit/b42f7cfc606783afcee792590efcc78b507468ab))


### Bug Fixes

* zulip and consent handler on the file pipeline ([#645](https://github.com/Monadical-SAS/reflector/issues/645)) ([5f143fe](https://github.com/Monadical-SAS/reflector/commit/5f143fe3640875dcb56c26694254a93189281d17))
* zulip stream and topic selection in share dialog ([#644](https://github.com/Monadical-SAS/reflector/issues/644)) ([c546e69](https://github.com/Monadical-SAS/reflector/commit/c546e69739e68bb74fbc877eb62609928e5b8de6))

## [0.10.0](https://github.com/Monadical-SAS/reflector/compare/v0.9.0...v0.10.0) (2025-09-11)


### Features

* replace nextjs-config with environment variables ([#632](https://github.com/Monadical-SAS/reflector/issues/632)) ([369ecdf](https://github.com/Monadical-SAS/reflector/commit/369ecdff13f3862d926a9c0b87df52c9d94c4dde))


### Bug Fixes

* anonymous users transcript permissions ([#621](https://github.com/Monadical-SAS/reflector/issues/621)) ([f81fe99](https://github.com/Monadical-SAS/reflector/commit/f81fe9948a9237b3e0001b2d8ca84f54d76878f9))
* auth post ([#624](https://github.com/Monadical-SAS/reflector/issues/624)) ([cde99ca](https://github.com/Monadical-SAS/reflector/commit/cde99ca2716f84ba26798f289047732f0448742e))
* auth post ([#626](https://github.com/Monadical-SAS/reflector/issues/626)) ([3b85ff3](https://github.com/Monadical-SAS/reflector/commit/3b85ff3bdf4fb053b103070646811bc990c0e70a))
* auth post ([#627](https://github.com/Monadical-SAS/reflector/issues/627)) ([962038e](https://github.com/Monadical-SAS/reflector/commit/962038ee3f2a555dc3c03856be0e4409456e0996))
* missing follow_redirects=True on modal endpoint ([#630](https://github.com/Monadical-SAS/reflector/issues/630)) ([fc363bd](https://github.com/Monadical-SAS/reflector/commit/fc363bd49b17b075e64f9186e5e0185abc325ea7))
* sync backend and frontend token refresh logic ([#614](https://github.com/Monadical-SAS/reflector/issues/614)) ([5a5b323](https://github.com/Monadical-SAS/reflector/commit/5a5b3233820df9536da75e87ce6184a983d4713a))

## [0.9.0](https://github.com/Monadical-SAS/reflector/compare/v0.8.2...v0.9.0) (2025-09-06)


### Features

* frontend openapi react query ([#606](https://github.com/Monadical-SAS/reflector/issues/606)) ([c4d2825](https://github.com/Monadical-SAS/reflector/commit/c4d2825c81f81ad8835629fbf6ea8c7383f8c31b))


### Bug Fixes

* align whisper transcriber api with parakeet ([#602](https://github.com/Monadical-SAS/reflector/issues/602)) ([0663700](https://github.com/Monadical-SAS/reflector/commit/0663700a615a4af69a03c96c410f049e23ec9443))
* kv use tls explicit ([#610](https://github.com/Monadical-SAS/reflector/issues/610)) ([08d88ec](https://github.com/Monadical-SAS/reflector/commit/08d88ec349f38b0d13e0fa4cb73486c8dfd31836))
* source kind for file processing ([#601](https://github.com/Monadical-SAS/reflector/issues/601)) ([dc82f8b](https://github.com/Monadical-SAS/reflector/commit/dc82f8bb3bdf3ab3d4088e592a30fd63907319e1))
* token refresh locking ([#613](https://github.com/Monadical-SAS/reflector/issues/613)) ([7f5a4c9](https://github.com/Monadical-SAS/reflector/commit/7f5a4c9ddc7fd098860c8bdda2ca3b57f63ded2f))

## [0.8.2](https://github.com/Monadical-SAS/reflector/compare/v0.8.1...v0.8.2) (2025-08-29)


### Bug Fixes

* search-logspam ([#593](https://github.com/Monadical-SAS/reflector/issues/593)) ([695d1a9](https://github.com/Monadical-SAS/reflector/commit/695d1a957d4cd862753049f9beed88836cabd5ab))

## [0.8.1](https://github.com/Monadical-SAS/reflector/compare/v0.8.0...v0.8.1) (2025-08-29)


### Bug Fixes

* make webhook secret/url allowing null ([#590](https://github.com/Monadical-SAS/reflector/issues/590)) ([84a3812](https://github.com/Monadical-SAS/reflector/commit/84a381220bc606231d08d6f71d4babc818fa3c75))

## [0.8.0](https://github.com/Monadical-SAS/reflector/compare/v0.7.3...v0.8.0) (2025-08-29)


### Features

* **cleanup:** add automatic data retention for public instances ([#574](https://github.com/Monadical-SAS/reflector/issues/574)) ([6f0c7c1](https://github.com/Monadical-SAS/reflector/commit/6f0c7c1a5e751713366886c8e764c2009e12ba72))
* **rooms:** add webhook for transcript completion ([#578](https://github.com/Monadical-SAS/reflector/issues/578)) ([88ed7cf](https://github.com/Monadical-SAS/reflector/commit/88ed7cfa7804794b9b54cad4c3facc8a98cf85fd))


### Bug Fixes

* file pipeline status reporting and websocket updates ([#589](https://github.com/Monadical-SAS/reflector/issues/589)) ([9dfd769](https://github.com/Monadical-SAS/reflector/commit/9dfd76996f851cc52be54feea078adbc0816dc57))
* Igor/evaluation ([#575](https://github.com/Monadical-SAS/reflector/issues/575)) ([124ce03](https://github.com/Monadical-SAS/reflector/commit/124ce03bf86044c18313d27228a25da4bc20c9c5))
* optimize parakeet transcription batching algorithm ([#577](https://github.com/Monadical-SAS/reflector/issues/577)) ([7030e0f](https://github.com/Monadical-SAS/reflector/commit/7030e0f23649a8cf6c1eb6d5889684a41ce849ec))

## [0.7.3](https://github.com/Monadical-SAS/reflector/compare/v0.7.2...v0.7.3) (2025-08-22)


### Bug Fixes

* cleaned repo, and get git-leaks clean ([359280d](https://github.com/Monadical-SAS/reflector/commit/359280dd340433ba4402ed69034094884c825e67))
* restore previous behavior on live pipeline + audio downscaler ([#561](https://github.com/Monadical-SAS/reflector/issues/561)) ([9265d20](https://github.com/Monadical-SAS/reflector/commit/9265d201b590d23c628c5f19251b70f473859043))

## [0.7.2](https://github.com/Monadical-SAS/reflector/compare/v0.7.1...v0.7.2) (2025-08-21)


### Bug Fixes

* docker image not loading libgomp.so.1 for torch ([#560](https://github.com/Monadical-SAS/reflector/issues/560)) ([773fccd](https://github.com/Monadical-SAS/reflector/commit/773fccd93e887c3493abc2e4a4864dddce610177))
* include shared rooms to search ([#558](https://github.com/Monadical-SAS/reflector/issues/558)) ([499eced](https://github.com/Monadical-SAS/reflector/commit/499eced3360b84fb3a90e1c8a3b554290d21adc2))

## [0.7.1](https://github.com/Monadical-SAS/reflector/compare/v0.7.0...v0.7.1) (2025-08-21)


### Bug Fixes

* webvtt db null expectation mismatch ([#556](https://github.com/Monadical-SAS/reflector/issues/556)) ([e67ad1a](https://github.com/Monadical-SAS/reflector/commit/e67ad1a4a2054467bfeb1e0258fbac5868aaaf21))

## [0.7.0](https://github.com/Monadical-SAS/reflector/compare/v0.6.1...v0.7.0) (2025-08-21)


### Features

* delete recording with transcript ([#547](https://github.com/Monadical-SAS/reflector/issues/547)) ([99cc984](https://github.com/Monadical-SAS/reflector/commit/99cc9840b3f5de01e0adfbfae93234042d706d13))
* pipeline improvement with file processing, parakeet, silero-vad ([#540](https://github.com/Monadical-SAS/reflector/issues/540)) ([bcc29c9](https://github.com/Monadical-SAS/reflector/commit/bcc29c9e0050ae215f89d460e9d645aaf6a5e486))
* postgresql migration and removal of sqlite in pytest ([#546](https://github.com/Monadical-SAS/reflector/issues/546)) ([cd1990f](https://github.com/Monadical-SAS/reflector/commit/cd1990f8f0fe1503ef5069512f33777a73a93d7f))
* search backend ([#537](https://github.com/Monadical-SAS/reflector/issues/537)) ([5f9b892](https://github.com/Monadical-SAS/reflector/commit/5f9b89260c9ef7f3c921319719467df22830453f))
* search frontend  ([#551](https://github.com/Monadical-SAS/reflector/issues/551)) ([3657242](https://github.com/Monadical-SAS/reflector/commit/365724271ca6e615e3425125a69ae2b46ce39285))


### Bug Fixes

* evaluation cli event wrap ([#536](https://github.com/Monadical-SAS/reflector/issues/536)) ([941c3db](https://github.com/Monadical-SAS/reflector/commit/941c3db0bdacc7b61fea412f3746cc5a7cb67836))
* use structlog not logging ([#550](https://github.com/Monadical-SAS/reflector/issues/550)) ([27e2f81](https://github.com/Monadical-SAS/reflector/commit/27e2f81fda5232e53edc729d3e99c5ef03adbfe9))

## [0.6.1](https://github.com/Monadical-SAS/reflector/compare/v0.6.0...v0.6.1) (2025-08-06)


### Bug Fixes

* delayed waveform loading ([#538](https://github.com/Monadical-SAS/reflector/issues/538)) ([ef64146](https://github.com/Monadical-SAS/reflector/commit/ef64146325d03f64dd9a1fe40234fb3e7e957ae2))

## [0.6.0](https://github.com/Monadical-SAS/reflector/compare/v0.5.0...v0.6.0) (2025-08-05)


### ⚠ BREAKING CHANGES

* Configuration keys have changed. Update your .env file:
    - TRANSCRIPT_MODAL_API_KEY → TRANSCRIPT_API_KEY
    - LLM_MODAL_API_KEY → (removed, use TRANSCRIPT_API_KEY)
    - Add DIARIZATION_API_KEY and TRANSLATE_API_KEY if using those services

### Features

* implement service-specific Modal API keys with auto processor pattern ([#528](https://github.com/Monadical-SAS/reflector/issues/528)) ([650befb](https://github.com/Monadical-SAS/reflector/commit/650befb291c47a1f49e94a01ab37d8fdfcd2b65d))
* use llamaindex everywhere ([#525](https://github.com/Monadical-SAS/reflector/issues/525)) ([3141d17](https://github.com/Monadical-SAS/reflector/commit/3141d172bc4d3b3d533370c8e6e351ea762169bf))


### Miscellaneous Chores

* **main:** release 0.6.0 ([ecdbf00](https://github.com/Monadical-SAS/reflector/commit/ecdbf003ea2476c3e95fd231adaeb852f2943df0))

## [0.5.0](https://github.com/Monadical-SAS/reflector/compare/v0.4.0...v0.5.0) (2025-07-31)


### Features

* new summary using phi-4 and llama-index ([#519](https://github.com/Monadical-SAS/reflector/issues/519)) ([1bf9ce0](https://github.com/Monadical-SAS/reflector/commit/1bf9ce07c12f87f89e68a1dbb3b2c96c5ee62466))


### Bug Fixes

* remove unused settings and utils files ([#522](https://github.com/Monadical-SAS/reflector/issues/522)) ([2af4790](https://github.com/Monadical-SAS/reflector/commit/2af4790e4be9e588f282fbc1bb171c88a03d6479))

## [0.4.0](https://github.com/Monadical-SAS/reflector/compare/v0.3.2...v0.4.0) (2025-07-25)


### Features

* Diarization cli ([#509](https://github.com/Monadical-SAS/reflector/issues/509)) ([ffc8003](https://github.com/Monadical-SAS/reflector/commit/ffc8003e6dad236930a27d0fe3e2f2adfb793890))


### Bug Fixes

* remove faulty import Meeting ([#512](https://github.com/Monadical-SAS/reflector/issues/512)) ([0e68c79](https://github.com/Monadical-SAS/reflector/commit/0e68c798434e1b481f9482cc3a4702ea00365df4))
* room concurrency (theoretically) ([#511](https://github.com/Monadical-SAS/reflector/issues/511)) ([7bb3676](https://github.com/Monadical-SAS/reflector/commit/7bb367653afeb2778cff697a0eb217abf0b81b84))

## [0.3.2](https://github.com/Monadical-SAS/reflector/compare/v0.3.1...v0.3.2) (2025-07-22)


### Bug Fixes

* match font size for the filter sidebar ([#507](https://github.com/Monadical-SAS/reflector/issues/507)) ([4b8ba5d](https://github.com/Monadical-SAS/reflector/commit/4b8ba5db1733557e27b098ad3d1cdecadf97ae52))
* whereby consent not displaying ([#505](https://github.com/Monadical-SAS/reflector/issues/505)) ([1120552](https://github.com/Monadical-SAS/reflector/commit/1120552c2c83d084d3a39272ad49b6aeda1af98f))

## [0.3.1](https://github.com/Monadical-SAS/reflector/compare/v0.3.0...v0.3.1) (2025-07-22)


### Bug Fixes

* remove fief out of the source code ([#502](https://github.com/Monadical-SAS/reflector/issues/502)) ([890dd15](https://github.com/Monadical-SAS/reflector/commit/890dd15ba5a2be10dbb841e9aeb75d377885f4af))
* remove primary color for room action menu ([#504](https://github.com/Monadical-SAS/reflector/issues/504)) ([2e33f89](https://github.com/Monadical-SAS/reflector/commit/2e33f89c0f9e5fbaafa80e8d2ae9788450ea2f31))

## [0.3.0](https://github.com/Monadical-SAS/reflector/compare/v0.2.1...v0.3.0) (2025-07-21)


### Features

* migrate from chakra 2 to chakra 3 ([#500](https://github.com/Monadical-SAS/reflector/issues/500)) ([a858464](https://github.com/Monadical-SAS/reflector/commit/a858464c7a80e5497acf801d933bf04092f8b526))

## [0.2.1](https://github.com/Monadical-SAS/reflector/compare/v0.2.0...v0.2.1) (2025-07-18)


### Bug Fixes

* separate browsing page into different components, limit to 10 by default ([#498](https://github.com/Monadical-SAS/reflector/issues/498)) ([c752da6](https://github.com/Monadical-SAS/reflector/commit/c752da6b97c96318aff079a5b2a6eceadfbfcad1))

## [0.2.0](https://github.com/Monadical-SAS/reflector/compare/0.1.1...v0.2.0) (2025-07-17)


### Features

* improve transcript listing with room_id ([#496](https://github.com/Monadical-SAS/reflector/issues/496)) ([d2b5de5](https://github.com/Monadical-SAS/reflector/commit/d2b5de543fc0617fc220caa6a8a290e4040cb10b))


### Bug Fixes

* don't attempt to load waveform/mp3 if audio was deleted ([#495](https://github.com/Monadical-SAS/reflector/issues/495)) ([f4578a7](https://github.com/Monadical-SAS/reflector/commit/f4578a743fd0f20312fbd242fa9cccdfaeb20a9e))

## [0.1.1](https://github.com/Monadical-SAS/reflector/compare/0.1.0...v0.1.1) (2025-07-17)


### Bug Fixes

* postgres database not connecting in worker ([#492](https://github.com/Monadical-SAS/reflector/issues/492)) ([123d09f](https://github.com/Monadical-SAS/reflector/commit/123d09fdacef7f5a84541cf01732d4f5b6b9d2d0))
* process meetings with utc ([#493](https://github.com/Monadical-SAS/reflector/issues/493)) ([f3c85e1](https://github.com/Monadical-SAS/reflector/commit/f3c85e1eb97cd893840125ed056dcb290fccb612))
* punkt -&gt; punkt_tab + pre-download nltk packages to prevent runtime not working ([#489](https://github.com/Monadical-SAS/reflector/issues/489)) ([c22487b](https://github.com/Monadical-SAS/reflector/commit/c22487b41f311a3fdba2eac04c7637bd396cccee))
* rename averaged_perceptron_tagger to averaged_perceptron_tagger_eng ([#491](https://github.com/Monadical-SAS/reflector/issues/491)) ([a7b7846](https://github.com/Monadical-SAS/reflector/commit/a7b78462419b3af81c6dbf1ddfccb3d532f660a3))
