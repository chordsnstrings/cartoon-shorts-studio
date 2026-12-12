# stubborn — notes (2026-12-13 run, 12-12 22:00 UTC)
- Story: a famous streamer's Shenzhen robot livestream (Thu 10 Dec 2026): wins a sprint vs "China's fastest robot runner" (fans: short
  track, robot let him win), a robot copies his moves in robot boxing, then he can't keep a humanoid down and gives up. ~60 h old
  (nothing from 11-12 Dec passed fresh + 2 sources + visual). Streamer drawn as an ORIGINAL toon, name once in narration only.
- Category: robots / humanoids (human vs robot). Rotated from smart home (12-12) and Apple (12-11).
- Voice: ElevenLabs George JBFqnCBsd6RMkjVDRZzb, eleven_v3, SPEED 1.1, MAX_GAP 0.25, 89 words. Raw take was 38.2 s: a 1.6 s hole after
  "polite" (laugh tag) squeezed out, and "Thursday" cut from the audio (alignment was ~0.3 s early there: cut by RMS, not by words.json)
  -> 35.7 s. Film 1074 f (35.8 s).
- Music: ElevenLabs music_v1 plan (plan.json). Mix: mix_stubborn.py (-15 LUFS, -1.2 dBTP; crowd bed = applause synth).
- Picture: studio/src/videos/stubborn (StubbornShort). Started from flip (neo.ts humanoid, post chain). New reusable bits:
  build.ts `buildPlaza` (paved city plaza, 2-lane red running track with start line + chequered finish + inflatable arch, crowd
  barriers, boxing ring with posts/ropes, blue foam mat, LED screen with a painted robot face, palms, glass towers with window
  textures) + `buildTape` (finish tape halves hinged at the posts, swung open in world.ts after TAPE_T);
  neo.ts `col/acc/ribs` (any colour robot, plastic look with an accent band + chest light);
  cast.ts `bot()` = a side-view robot tipped back about its HEELS (tilt 0..1, lying clearance, knee-bend rise) + `knockAt` timeline
  (story.ts) + landing poofs; `crowd()` rows of front-facing spectators (sfx.ts `fxCrowdF`: phones up, waving) behind the barriers;
  sfx.ts hearts, eye icon, live dot, medal, tape measure, towel (flies as a card, lands as a FLAT floor card), sweat.
- Opus verifier round 1 (stills): readability 6, composition 6, characters 7 -> fixed: towel read as a bag/box (floppy cloth, flat on the
  mat after landing), track overview unreadable (dropped for a medal close-up with a tape-measure icon), sprint read as strolling (card
  roll -0.2 = forward lean + bigger stomp), crew didn't read as filming (streamer holds his own phone up + live dot), robot bow read as
  slumping (deeper waist bow, hands at sides), robot waved too late, beckon read as a wave (both-forearms "bring it on" curl).
