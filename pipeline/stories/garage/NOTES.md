# garage — notes (2026-12-02 run, 12-01 22:00 UTC)
- Story: humanoid robot parking guide PoC at Lotte World Tower & Mall car park (30 Nov - 18 Dec 2026). Sources in SCRIPT.md.
- Category: robots / humanoid service robots (rotated from cars 11-30/12-01 and Apple 11-30).
- Voice: ElevenLabs George JBFqnCBsd6RMkjVDRZzb, eleven_v3, SPEED 1.1, 93 words, 32.4 s; words.json = script words with whisper timings (counts matched 93/93).
- Music: ElevenLabs music_v1 composition plan (plan.json), 33.0 s. Mix: mix_garage.py (-15 LUFS, -1.2 dBTP).
- Picture: studio/src/videos/garage (GarageShort, 990 f). Started from grenade (post chain, makeCar) + pizza agent.ts robot.
  New reusable bits: build.ts `buildGarage` (underground car park: epoxy aisle/bays, bay lines, wheel stops, pillars with chevrons,
  strip lights, red sprinkler pipe, duct, per-bay green/red indicator lights BAY_LIGHTS, ceiling dome cameras DOMES, kiosk desk +
  laptop), `addCarToBatch` (static parked cars merged per material: 30+ cars cheaply), `makeCar(col)`, `buildStreet` (tall tapering
  skyscraper on a mall podium + car park ramp mouth + barrier arm). agent.ts robot: `vest` (hi-vis), `handL/handR: "palm" | "point"`
  (open palm / pointing finger along the forearm), `peek` (cover with one hand lifted), `facepalm`. gfx.ts: bag, target brackets,
  scan cone, remote with red button, bay-light icon, "!" pip, skid decal. story.ts: `carsAt` (stopAt / goFrom / intoBay paths), cast.ts `onCard`.
- Opus verifier round 1 (stills): readability 7, composition 6, characters 8, colour 7 -> fixed: crooked car not visible (moved camera
  into the lane at z -2.75 + freed the bay between), robot off-frame on "points" (pulled camera back), facepalm repeated the cover pose
  (new one-hand facepalm), tower cropped (tilt ends higher, fov 62), signal arcs/icons 2x, remote held at the mouth (kept at chest).
- Final 2K render ~10 min per 248-frame chunk (4 chunks, jobs=1).
