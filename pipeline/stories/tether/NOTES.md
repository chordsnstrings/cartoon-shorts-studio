# Tether short - working notes (2026-12-20 run)
- Code: studio/src/videos/tether (composition TetherShort, 1080x1920, 30 fps, 1020 f = 34.0 s). Base: delivery (yard, hexacopter, cables, post chain).
- New reusable pieces:
  - zip3d.ts `Zip`: generic WINGED delivery drone (white fuselage + teal band, straight wing with teal tips, two booms with 4 lift rotors + blur
    discs, V-tail, pusher prop, nose LED eyes) + a delivery POD on a TETHER (white teardrop, teal band, fins, dot eyes; own world group, faces the
    camera via podSpin; tether = open cylinder from the belly point, inked). ZipState.pod = pod top in world space (null = docked).
  - story.ts `zipAt` (hover / swoop / cruise / lower from 62 m with ease-out `lowerY`, wind back up), `lowerYs` smooth lowering.
  - dfx.ts: `fxContract` (lined sheet + green check stamp, no letters), `fxBang` ("!"), `fxHeart`, `fxShampoo` (flip-cap bottle; the pump bottle
    read as hand soap). cast.ts `poof()` = soft puff for soft landings (a pow star at a pod landing reads as an explosion).
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1) 32.85 s, 89 words; ElevenLabs music_v1 composition plan (plan.json, 6 sections);
  mix_tether.py (winch whine, rotors, stamp, swoop, pass-by, crash, bottle squeak).
