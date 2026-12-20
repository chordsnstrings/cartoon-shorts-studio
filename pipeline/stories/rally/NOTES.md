# rally — notes (2026-12-21 run, 12-20 22:00 UTC)
- Story: world No. 8 badminton player vs the robot Yulong No. 1 (Nanjing, Sat 19 Dec 2026): lost 4-21, then won 21-13, 23-21 by exploiting
  the arm's fixed positioning time (fast smashes, pace changes, feints); joked the robot may have been "turned down". Event ~50 h old.
  Athlete drawn as an ORIGINAL toon (red shirt), name once in narration only. Category robots / sport-tech (rotated from drones 12-20).
- Research agent with the full criteria found it in ~6 min (Global Times + BadmintonPlanet + Inshorts/Moneycontrol).
- Voice: ElevenLabs George, eleven_v3, SPEED 1.1, MAX_GAP 0.25: 82 words = 34.2 s, no holes; whisper matched 82/82 (only "They" start fixed).
- Music: ElevenLabs music_v1 plan (plan.json, 8 sections). Mix: mix_rally.py (racket thwack, shuttle zoom, land tap, shoe squeaks,
  slow servo, dial clicks, powerdown; crowd bed = applause synth), -15 LUFS / -1.2 dBTP.
- Picture: studio/src/videos/rally (RallyShort), started from stubborn. New reusable bits: build.ts `buildHall` (indoor badminton hall:
  green court texture with all lines, NOINK alpha-tested net mesh + posts, tiered back/side stands with red/blue risers, LED wall, ceiling
  light rigs, wall banners); rfx.ts `drawRacket` (into toon `racket` opt and neo `racket` pose), fxShuttle/fxTrail, fxBulb, fxDial (power
  knob), fxArrowDown, fxConfetti; story.ts `Flight` + `shuttleAt` (scripted shuttle arcs with landing hold), `robotPos7`; neo face "sad".
- Opus verifier (stills r4): readability 6, composition 7, characters 8 -> fixed: slow-arm beat unreadable (bigger loading ring by the
  hand, landed shuttle moved into view + puff), win pose read as despair (one fist up), radar arcs read as headphones (scan beam cone
  from the visor), racket strings moire (fewer, thicker strings + pale fill), stray crowd-card arms at the wide shot's frame edges.
