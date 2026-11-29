# Duo short - working notes (2026-11-30 Dubai run / 11-29 UTC)
- Code: studio/src/videos/duo (composition DuoShort, 1080x1920, 30 fps, 1040 f = 34.7 s). Base: outage (store, post chain, toon, cast core).
- New reusable pieces: build.ts buildRoom (streamer room: standing desk with modesty panel, foam squares, pink/cyan LED strips, plushie shelf,
  abstract posters, stream camera on a mini tripod + blinking tally, chat monitor on an arm, floor ring light) and buildOffice rewritten as a
  repair bench (pegboard of tool silhouettes, parts bins, green mat, lamp, side monitor). screens.ts: heroFoldTex (giant open foldable on the
  wall screen), foldOnTex (open foldables on the display stands), chatTex happy/shock (message bars + hearts / gasp faces), benchTex.
  duo_fx.ts: fxFold(open 0..1, dark/on/line, k) = a foldable held in two hands that opens like a book (back of the top half while shut),
  bright fold line + soft inky stain growing along the fold; fxFoldShut, fxDrop, fxBend, fxCal(flip), fxHeart, fxGasp, fxPanel, fxHinge,
  fxBattery, fxRec. cast.ts foldAtHand(), chatFloat() (hearts/gasps rising from the chat monitor).
- Self-checks: first cameras 1-2 m from 2.1 m cards = faces filling the frame (pulled to 2.3-3.7 m, aim distance = subject distance so the
  push creeps toward the subject, not past her); legs visible under the desk in the wide (modesty panel); frame 0 was a shut phone (now the
  failing screen + spark + shocked face from frame 0).
- Opus verifier round 1 (hook 8, readability 6, comp 6, look 7) -> fixed: black phone over her lower face read as a gag (phone lowered, camera
  re-aimed); jagged black patch with shards read as a bullet hole (soft inky stain along the fold, no shards); tiny corner icons (one big icon at
  a time centred above her head, cross 0.12 s after); bench: hinge on the tech's chest read as a bandage + one battery out of frame (low row in
  front of the bench, both batteries in frame); REC dot bigger + wide pushed in; calendar off the screen edge.
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1, MAX_GAP 0.25) 34.4 s, whisper check clean (fixed onsets: Since 20.64, Send 32.30, A 25.76);
  ElevenLabs music_v1 plan (8 sections); mix_duo.py (glass crack = snap + tick crackle + ring, screen fizz, hinge creaks, icon pops + cross
  stamps, patch thud + spreading crackles, showroom chime, calendar flips + ding, a crack per owner, tool ticks, part pops, sigh warble,
  battery ding, send ding).
- Final Opus audit: PASS (no must-fix). NICE leftovers: f299-304 the phone shows dark at the shot-5 cut after being lit (continuity pop),
  f967 the phone vanishes on the pose change, f660-743 the near owner half cut at the left edge, f819-883 hinge icon over the tech's legs.
- Render: 4 chunks x ~13 min at 2K (jobs=1). QA: no black/white/frozen frames; pops 180/264/305/967 are planned (screen on, icon off, pose).
