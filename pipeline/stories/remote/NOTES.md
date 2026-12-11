# Remote short - working notes (2026-12-12 Dubai run / 12-11 UTC)
- Code: studio/src/videos/remote (composition RemoteShort, 1080x1920, 30 fps, 1035 f = 34.5 s). Base: folds (post chain, toon, cast core).
- New: buildLiving (living room: mustard couch, coffee table + popcorn, side tables with hub + router, lamp, TV on a low stand with a swappable
  picture, wall clock with 3D hands above it, framed art, plants), buildSky (flat-shaded inked cloud island + server house with rack windows,
  wall socket, barrier + cone, a 3D plug that pops out, roof beacon), screens.ts chanTex (hills / fish / cook / status page) + clockFaceTex +
  rackTex("off"), remote_fx.ts (universal remote plain / ice / glow, crossed ear, cloud face awake / asleep / waking, sun, moon, plug, mute
  bubble, potato, clock loop).
- Self-checks: seated cards behind the couch front read as standing behind it (moved to z -2.27, in front of the seat); lit sphere clouds read as
  snowballs (flat MeshBasic puffs, squashed); clock beside the TV fell out of the portrait insert (moved above the TV).
- Opus verifier round 1 (hook 5, readability 6, comp 6, look 7) -> fixed: black plug + pow burst read as a gun firing (white plug drooping from a
  visible socket, sparkles), static hook (camera pushed in, remote 1.35x at the lens), speaker + mute bubble tiny at the frame edge (speaker
  moved to the coffee table, medium framing), "instant flip" unclear (POV remote in the foreground + burst per flip), ice = blister pack
  (blue tint, icicles, snowflake), stray cable line in the sky (removed), signal arcs 2x, ear icon 1.5x, potato bigger.
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1, MAX_GAP 0.25) 34.0 s, whisper check (fixed onsets On 10.0, Voice 15.84, Then 19.12);
  ElevenLabs music_v1 plan (8 sections); mix_remote.py (button presses, clock whizz, channel flips, plug clunk + power-down, ice, warble,
  crickets, yank, instant flips, power-up, potato boing).
