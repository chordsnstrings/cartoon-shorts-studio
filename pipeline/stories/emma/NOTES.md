# Emma short - working notes (2026-12-03 Dubai run / 12-02 UTC)
- Code: studio/src/videos/emma (composition EmmaShort, 1080x1920, 30 fps, 1035 f = 34.5 s). Base: duo (room, post chain, toon, cast core);
  store/office builders dropped.
- New reusable pieces: emmascreen.ts = a LIVE canvas texture for a video-call screen (character drawn with the toon Pen in head-and-shoulders
  crop, call UI: self-view PiP of the user, mic + red hang-up buttons, live dot, a 10-dot count bar that can tumble; 2D glitch = jitter,
  magenta/cyan RGB-split ghosts, torn slices, pixel blocks, scan bands; redrawn only when the state key changes, glitch seed every 2 f).
  story.ts screenAt(id, t) drives it. world.ts: portrait screen in a bezel on a floor stand (EMMA_SCR), hidden in the webcam shot.
  emma_fx.ts: fxRings (sound arcs), fxZig (shriek bolts), fxGift, fxBubble, fxQ, fxCall, fxPlane, fxList (can't-do-yet clipboard).
  toon.ts new faces: ah (dot eyes + O mouth), talk, shriek, cackle (spiral eyes + laugh). Short.tsx WebcamUI overlay (corner brackets + REC dot).
- Self-checks: two-shots cropped the screen/user until the user stood 0.5 m from the screen (USR x -0.12, z -0.6) and the lens ~3.1 m out;
  icons placed with scrPt(u, v) must stay within |u| <= 0.35 in screen CUs or they leave the portrait frame.
- Opus verifier round 1 (hook 8, readability 6, comp 5, look 8) -> fixed: user head over the clipboard (user dropped from the list shot),
  bigger list icons, sparkles/call/calendar/bubble pulled into frame, webcam shot tightened + REC brackets + screen hidden, paper plane off
  Emma's face (above the user, flying up-right), user sliver dropped from the meet shot.
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1, MAX_GAP 0.25) 34.0 s, whisper clean; ElevenLabs music_v1 plan (8 sections); mix_emma.py
  (glitchy bed = gated static + bit-crushed warbling squeals, robotic cackle chirps, zaps, blips per "A", call ring, page flips, ? pop,
  dot tumbles, cross stamps, send whoosh + ding).
