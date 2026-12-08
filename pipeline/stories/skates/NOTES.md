# Skates short - working notes (2026-12-09 Dubai run / 12-08 UTC)
- Code: studio/src/videos/skates (composition SkatesShort, 990 f = 33.0 s). Base: delivery (yard, post chain) + new parts:
  rivr.ts = wheel-legged delivery robot (blue rounded cargo box, bumper band, face panel with cyan pill eyes: open / happy arcs / wide rings,
  antenna, strapped parcel; 4 two-bone IK legs ending in spoked wheels). Each wheel centre sits on story.groundAt() with a look-ahead
  (lift ramps in over the last 0.22 m before a step up, eases down over 0.14 m after a step down; `step: false` = no lift, used for the
  bonk); body height/pitch/roll follow the four wheels, wheel spin from distance travelled (moving()).
- story.ts groundAt(): road 0, kerb 0.17, lawn 0.15 (LAWN), van cargo floor 0.5, stoop landing + 2 steps, a half-buried root tube bump
  (ROOT polyline, ROOT_H 0.15 > wheel radius 0.1275 at RS 1.5, so the wheels can't roll over it). build.ts: van() (white van, open back,
  dark interior + parcel shelves, cab glass, open rear doors), rootTree(), stoop + door surround; world.ts: the 3D front door swings
  INWARD (it disappears behind the dark doorway quad) - outward would sweep the robot on the landing.
- Framing lessons: a 1.1 m robot needs 4-5.5 m of distance for a side view in portrait (fov 40-46); a reveal of someone "right behind"
  works by keeping him 1.3 m to the side in the tight shot, then sliding him in behind it during the pull-back (operAt blend).
  A character on the road beside an open van door ended up behind the door slab (door edge across his face) - put the reactor on the sidewalk.
- Verifier round 1 (7/10): jogging driver merged with the robot (moved to the near lane + hands drawn on the parcel card), weak reveal,
  passer's hand over the van shelves, tight crops, a wheel past the step edge at the end (robot moved onto the landing). All fixed.
- Audio: ElevenLabs George 31.85 s; ElevenLabs music_v1 plan (9 sections); mix_skates.py (wheel roll beds, leg servos + clunks per step,
  bonk + boing + dizzy tweets, reverse beeps, a lazy whistle, reveal sting, remote clicks, jog steps + whoosh, door latch + creak).
