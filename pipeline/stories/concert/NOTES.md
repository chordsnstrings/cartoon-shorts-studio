# Concert short - working notes (2026-12-08 Dubai run / 12-07 UTC)
- Code: studio/src/videos/concert (composition ConcertShort, 1032 f = 34.4 s). Base: awards (post chain, night show light) with new places:
  build.ts `buildArena` (floating grass island + rock underside + edge lamps, giant stage deck/truss/speaker stacks, LED wall frame, side-screen
  frames, crowd-from-above carpet texture, palms, floating gems, far mini islands) and `buildBeach` (sand, sea, foam line, palms, smooth lumpy
  rock, half-buried chest + coins); `palm()`, `rockLump()` (noise from vertex POSITION on an indexed sphere - per-index jitter tore the icosahedron).
- toon.ts FrontOpts: `mask` (domino mask), `shades`, `captain` (pirate tricorn + red feather). A dark coat + peaked cap with a star read as POLICE:
  pirate captain = red coat + tricorn, no badge.
- cfx.ts: crowd rows from behind (5 avatars, arms up on beat), flying mask, spyglass, treasure map (red star, no X), record gauge with crown line
  + shards, city skyline, game controller. screens.ts: LED wall modes mask/star/scan (two complete wireframe faces flanking the star), side eq/scan.
- world.ts: additive light-beam cones from the top truss (keep them tilted OUTWARD and dim (0.15): beams crossing a card made the hero look ghostly).
- story.ts `placeAt(pos, target, depth, nx)` for every foreground pair; a giant performer = card scale 6 (7.4 in the hook) via person()'s scale.
- Verifier round 1 (hook 8, readability 6, comp 6) -> fixed: confetti over the star's mouth read as a GAG (confetti now skipped inside a cone
  around the face from the camera: world-space boxes don't work, perspective puts near pieces on the face), half-cut side-screen face scan (moved
  onto the LED wall behind the star), crown vanished with no shatter (line stays, shards stay in canvas), fans cropped (depth 4.1/4.5), skylines
  off-frame (move them farther, z 8-11), truss bar at the top edge, small hook star (scale 7.4).
- Audio: ElevenLabs George 33.9 s (whisper check clean; fixed one alignment glitch "Nineteen" 21.20 -> 21.76), ElevenLabs music_v1 plan
  (9 sections), mix_concert.py (crowd roar beds, beach waves/gulls, reveal pop + roar, scan ticks, gauge rise + smash, skyline thumps).
