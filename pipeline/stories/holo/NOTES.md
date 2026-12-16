# Holo short - working notes (2026-12-17 run)
- Code: studio/src/videos/holo (composition HoloShort, 1080x1920, 30 fps, 1056 f = 35.2 s). Base: degree (post chain, toon, cast core, agent.ts).
- New reusable pieces: world.ts giant PHONE on a stand / on a desk (rounded body, live canvas from screens.ts, `phoneAt(id)`), screens.ts call + face-scan
  screens with a robot badge, slashed-camera button, drop-down notice; toon.ts tops (robe, suit, pyjama, hawaii, puffer), swim ring, smart glasses, hats
  "messy" + "beanie", expressions roll (eye roll, `look` sweeps the pupils), yawn, talk, sad; agent.ts `phones`; hfx.ts cereal bowl, glasses,
  projected hologram bust, no-camera sign, face cards, outfit-change poof; cast.ts `onPhone(id, u, v)`, `waves()`.
- Opus round 1: hook 7, readability 7, composition 6.5, characters 8, look 8 -> fixed: ghost badge looked like a messenger logo (robot head), active camera
  button under "No camera" (slashed), the suited man read as someone else (he now poofs from robe to suit on camera), messy falling cards (row of three).
- Audio: ElevenLabs George 34.97 s (95 words), whisper clean on voice and mix; music_v1 plan (8 sections); mix_holo.py.
- Final audit -> fixed: boss shot had no ink outlines for 6 frames (lens outside the front wall), robot popped in at the frame edge.
