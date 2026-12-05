# flip — notes (2026-12-06 run, 12-05 22:00 UTC)
- Story: 1X NEO home humanoid (beige knit suit, 36 kg, $20k) does a backflip on concrete between two foam pads; staff film it;
  CEO posts "Safe does not mean less capable"; no word on attempts. Event Thu 3 Dec 2026 (~72 h: nothing from 4-6 Dec passed 2 sources + visual).
- Category: robots / home robots (stunt). Rotated from space (12-05) and AI avatars (12-03).
- Voice: ElevenLabs George JBFqnCBsd6RMkjVDRZzb, eleven_v3, SPEED 1.1, 87 words, 32.9 s; words.json = ElevenLabs alignment (whisper split "$20,000").
- Music: ElevenLabs music_v1 plan (plan.json), 33.3 s. Mix: mix_flip.py (-15 LUFS, -1.2 dBTP).
- Picture: studio/src/videos/flip (FlipShort, 1000 f). Started from garage (post chain). New reusable bits:
  neo.ts `drawNeo` = a human-proportioned knit humanoid with FRONT and right-facing PROFILE views from the same joint params
  (2-bone IK legs from foot targets or FK hip/knee angles, crouch `drop`, `lean`, shirt-folding pose, phone) and `flipAt(u)`
  (crouch -> take-off -> tucked backflip roll/lift -> landing); cast.ts `neoP` spins a card about its body centre (roll + lift)
  and can mirror (profile facing left). build.ts `buildHall` (white robot test hall, concrete, ceiling panels, standing desks with
  monitors, shelves, roll-up door, foam pads in PAD_GROUP) + `buildLiving` (sofa, rug, coffee table with folded-tee stack, window).
  ffx.ts: shield-heart, feather, snail, calendar, flexed arm, retry loop, social post card, laundry basket, tee.
- Opus verifier round 1 (stills): readability 7, composition 6, characters 7, colour 9 -> fixed: flip overlapping background staff
  (low lens 0.75 m looking up + staff spread to the sides), knee-drop landing read as a crash (two-foot squat, arms forward, sparkles
  instead of impact rings), crouch read as kneeling (shallower drop), icons cut at the frame edges, boss cut off, robot not looking away.
- Final 2K render ~8 min per 167-frame chunk (6 chunks, jobs=1).
