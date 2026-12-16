// Evenly distribute N speakers along an orange→green hue arc (passing
// through yellow/olive). The lightness alternates between two steps so
// adjacent speakers stay distinguishable even at high counts (20+ speakers):
// in a ~110° arc with 30 entries each hue step is ~3.5°, which is hard to
// read on its own — pairing it with a lightness flip effectively doubles the
// perceptual separation without breaking the tonal family.
export function speakerColor(speaker: number, total: number): string {
  const count = Math.max(total, 1)
  const arcStart = 20 // orange
  const arcEnd = 130 // green
  const t = count === 1 ? 0.5 : (speaker % count) / (count - 1)
  const hue = arcStart + t * (arcEnd - arcStart)
  const lightness = speaker % 2 === 0 ? 40 : 48
  return `hsl(${Math.round(hue)} 55% ${lightness}%)`
}
