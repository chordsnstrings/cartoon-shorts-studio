# Beachcab short - working notes (2026-12-18 run, 12-17 22:00 UTC)
- Code: studio/src/videos/beachcab (composition BeachcabShort, 1080x1920, 30 fps, 1062 f = 35.4 s). Base: trolley (story / cast / world core), holo toon.ts + Short.tsx.
- New reusable pieces: build.ts `buildBeach` (paver promenade with coral waves, post-and-rope fence, dunes + sea grass, sand, sea, pastel deco hotels
  with textured sides, access road, walker/bicycle path sign, striped umbrellas, sandcastle), arching-frond `palm()`, `makeTaxi()` (our own round yellow
  two-seat pod with checker band + LED FACE, 8 expressions via story.ts `faceAt`), `makeBike()` (3D city bike), `makeFence()` (glowing digital fence,
  scale.y = height); toon hat "bike" (helmet); story.ts `togo()` (distance left before a braked stop), `onHood()` bike lift + plonk;
  cast.ts fx: praying hands, phone at the ear, crab, bell, question mark, pow star.
- Opus verifier round 1: hook 6, readability 5, comp 5, characters 6, look 7 -> fixed: prayer read as pain/gagged (palms card + calm face), bike covered the
  taxi's face (bike left, taxi right), driver was a ghost behind the glass (opacity .07, bigger), phone at the ear, people tucked behind the palm, cropped
  runners, brown taxi (sun on the far side), taxi's "sad" brows read as angry (inner ends must be HIGH).
- Audio: ElevenLabs George 35.1 s (95 words), whisper clean; music_v1 plan (8 sections); mix_beachcab.py.
- Render: scripts/final.sh BeachcabShort beachcab 1062 6 1.
