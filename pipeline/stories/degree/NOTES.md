# Degree short - working notes (2026-12-16 Dubai run / 12-15 UTC)
- Code: studio/src/videos/degree (composition DegreeShort, 1080x1920, 30 fps, 1026 f = 34.2 s). Base: arcade (post chain, toon, cast core, agent.ts).
- New reusable pieces: build.ts `buildCampus` (wooden graduation stage, navy curtain, pennants as a separate "pennants" group, red rug, brick
  college hall with portico + clock tower, lawn + trees), `buildRoom` (student room with desk + big monitor facing the lens), `buildOffice`
  (professor's office: book walls, window, desk, globe). screens.ts = live canvas for a landscape monitor (portal with 22 ticking course tiles,
  essay with red squiggles, professor video call with self-view, AI-use slider). toon.ts: hat "grad" (hair + mortarboard), `glasses`, `bun`, gown
  sleeves + skin hands, bigger ice cream. agent.ts: `gown`, `grad`, `ant` (growing antenna). dgfx.ts: diploma, flying cap, bar-chart bubble, essay
  sheet, cue card + matching speech bubble, halo, lemonade, graduate from behind, confession bubble. world.ts: pile of 22 falling books.
- Opus verifier round 1: hook 8, readability 7, composition 6, characters 7, look 8 -> fixed: star + night-cap tail read as a punch (star removed,
  tail flipped inward), star on the antenna read as a lit fuse (removed), book pile under the TikTok buttons (pulled back, panned), no picture for the
  confession (speech bubble with the robot's face), bunting behind the hook text (hidden in shot 1), push-ins halved, gown hands, blink on the end shot.
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1, MAX_GAP 0.25) 33.85 s, whisper clean on voice and on the final mix; music_v1 plan (8 sections);
  mix_degree.py (applause, typing, course ticks, squiggles, cue cards, slide whistle for the antenna, 22 book thumps, record scratch).
- Final Opus audit -> fixed: cast vanished one frame before a hard cut (stage branch used W.so - 0.1 while the camera cut at W.so - 0.12 + rounding),
  and the robot's pop-in burst overlapped the man's head for 2 frames. Next time: graduates' gowns need longer cards (flat cut above the lawn, f776-785).
