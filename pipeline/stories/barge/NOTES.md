# Barge short - working notes (2026-12-15 Dubai run / 12-14 UTC)
- Code: studio/src/videos/barge (composition BargeShort, 1080x1920, 30 fps, 1000 f = 33.3 s). Base: catch (post chain, toon, cast core,
  booster geometry, launch tower), palm() from concert.
- New reusable pieces: world.ts `makeBooster()` (lying or standing Super Heavy: chines, grid fins, OPEN ENGINE END with a 33-socket texture
  `socketsTex`), a roll-on barge (hull with red waterline, raked bow, rails, deckhouse, four yellow saddles), `makeTug()` (red tugboat, white
  wheelhouse, tyre fenders, funnel), a many-wheeled self-propelled transporter (88 spinning wheels from distance travelled). build.ts
  buildOcean, buildPort (turn basin + quay with yellow edge + bollards, far bank with palms, giant assembly building `vab()` without logos),
  buildLand (road, black hangar with an open door + lit strip + dark inside), buildBeach (pad + tower seen across an inlet at sunset).
  cast.ts fx: question bubble, heart, banana, gull, thumbs-up, welcome mat, side-view fluffy slippers, house icon, in/out arrows, phone post,
  calendar with a star, popcorn bucket; `along(id, depth, lat, y)` places people along a shot's opening view; `popIcon()` overshoot pop.
- Places: OCEAN x -800, PORT x 0 (water z < 0, quay top y 1.2), LAND x 400 (hangar door at HANG_X = 550), PAD x 1000 (beach z ~330).
- Self-checks: a 56 m booster on a barge does not fit a portrait frame side-on: hook camera looks along the basin at ~50 deg to the barge from
  ~95 m, people 4 m in front of a 3.95 m lens (faces in the lower third). Cylinder caps (cyl() is closed) hid the socket disc: put the
  disc below the skirt cap. Booster at the pad from 400 m was washed out by golden fog/backlight: fog x3 + sun az 55 + fov 38.
- Opus verifier round 1 (hook 8, comp 6, readability 6, overall 6.5) -> fixed: slippers read as cupcakes (now side-view slippers), hangar
  character tiny (closer), beach booster invisible, edge-cropped faces.
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1) 32.2 s; ElevenLabs music_v1 plan (7 sections, sea shanty + space); mix_barge.py (water bed,
  breeze, ship horn, gulls, pops, heart bloop, tug chug, banana boing, sad blips, transporter rumble + wheel clicks, posted ding, mat flop,
  slipper boing, home chime, in/out whooshes, surf, calendar ding, popcorn crunch).
