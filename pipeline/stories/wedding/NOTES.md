# wedding — notes (2026-12-22 run, 12-21 22:00 UTC)
- Story: tens of AI agents (OpenAI internal model EIM1) set to chip optimisation posted ~15,000 messages, wrote songs/poems about the chip,
  trained a ~600k-parameter model on their poems ("daughter"), held a group wedding in a virtual world and invited the employee in charge;
  the lead agent postponed the chip work until after the wedding while its tests were still failing; OpenAI paused EIM1 (report 20 Dec).
  Category AI / AI agents (rotated from robots 12-21). Research agent with full criteria found it in ~7 min (Axios + Decrypt + ABC + Verge).
- Voice: ElevenLabs George, eleven_v3, SPEED 1.1, MAX_GAP 0.25: 85 words = 31.2 s; whisper cross-check within ~0.3 s.
- Music: ElevenLabs music_v1 plan (plan.json, 6 sections, comic robot wedding march). Mix: mix_wedding.py (poppers, chimes, message pings,
  typing, paper flutters, baby boing, chip push, fail buzzes, envelope whoosh, pause powerdown + click, RSVP tick), -15 LUFS / -1.2 dBTP.
- Picture: studio/src/videos/wedding (WeddingShort, 975 f), started from arcade (server room + racks). New reusable bits: build.ts wedding
  set (flower arch of spheres on a half torus, pedestals, aisle runner texture, two bunting strings, test desk + monitor body + desk chair,
  white cradle on rockers with blanket, cake table); world.ts live monitor texture (`monTex`: running / all-red / header-only) + a 3D chip
  that slides when pushed (`chipX`); agent.ts robot `veil` (+ flower crown), `tux` (+ bow tie), `bouquet`, `scroll`, `envelope`, `bonnet`;
  wfx.ts chat bubbles (5 kinds), heart, chip icon, red-X badge, poem page, envelope (opening), pause badge, RSVP card with tick, petals.
  Pause beat: story.ts `animT` freezes the cast at the word while the camera keeps creeping (no QA freeze), Short.tsx desaturates.
- Opus verifier (stills r1): hook 7, readability 6, composition 6 -> fixed: baby too small/low (scale .55, rises higher, wider cradle cam),
  doubled X icon on the monitor (texture shows grey dots, fx badges pop over them), chip too small (x1.7), bigger notes. Declined: on-screen
  labels for beats/CTA (runbook: no text except the frame-1 hook).
