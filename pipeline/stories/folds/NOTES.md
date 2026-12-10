# Folds short - working notes (2026-12-11 Dubai run / 12-10 UTC)
- Code: studio/src/videos/folds (composition FoldsShort, 1080x1920, 30 fps, 945 f = 31.5 s). Base: duo (room, store, post chain, toon, cast core).
- New: 3D folding rig (world.ts pivot group, rigAt), wall gauge (gaugeAt), screens.ts gaugeTex/gaugeTicks/starTex/rigScreenTex/rigBackTex,
  duo_fx.ts fxWire (grey lead + copper fray), fxHingeV, jagged white cracks in fxFold line mode.
- Self-checks: rig cut at frame edge (cameras recentred between rig and host), hinge icon on the host's head (moved above the hinge),
  clock icon + motion ticks over the host's mouth in the 3/4 wide (ticks dropped, clock offset along camera-left).
- Opus verifier round 1 (hook 7, readability 6, comp 6, look 8) -> fixed: hinge pictogram read as a band-aid (V hinge), wire tiny (2x, held up
  beside the head, copper + sparkle), jam sparks too small (4 big sparkles), gauge star cut at the right edge (gauge moved left, camera
  shifted), stream camera body = detonator (light grey), cracks read as a seam (jagged white cracks), pow next to the head (sparkle burst).
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1, MAX_GAP 0.25) 31.0 s, whisper check clean (fixed onsets The 22.80, screen 22.95,
  Send 28.50); ElevenLabs music_v1 plan (8 sections); mix_folds.py (rig motor + a clack per shut computed from rigAt's cycle, tired creaks,
  boing on "snap", million chimes + coin + sparkle pops, owner cracks, clock ticks, jam clunk + spin-down + sputter + fault beeps, wire pop +
  zap, still-working ding, page flips, send ding).
