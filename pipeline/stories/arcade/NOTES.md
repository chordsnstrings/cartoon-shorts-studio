# Arcade short - working notes (2026-12-14 Dubai run / 12-13 UTC)
- Code: studio/src/videos/arcade (composition ArcadeShort, 1080x1920, 30 fps, 1035 f = 34.5 s). Base: remote (post chain, toon, cast core,
  buildSky cloud island + server house, minus barrier/cone/plug/beacon); robots from shops/agent.ts.
- New: buildArcade (server room: raised-floor tiles, 16 racks with LED fronts on the back wall, cable tray, ceiling light strips, six arcade
  cabinets with side art, slanted control panels, joystick + 3 buttons, coin doors, marquee strips), world.ts per-cabinet screens swapped per
  frame from screens.ts pixel-art textures (tetrisTex rotating T, pongTex with pixel digits, frogTex, invTex, breakTex, dungeonTex swamp,
  prizeTex golden key, alarmTex), a hinged rack door (rackDoorAt), red alarm beacons on the cabinets (dome + additive beams), afx.ts (six game
  icons, golden key with glint, swamp bubbles, siren), agent.ts `hoodie` (torso, sleeves, hood + rim) and faces spiral / heart / droop.
- Red alarm wash = Short.tsx overlay (multiply only in shot 7, light tint in shot 8) + beams; beams lifted above head height (crossed faces).
- Hook text: no game/brand names on screen ("then played games"); narration says Tetris/Pong.
- Self-checks: first cameras too close (heads cropped, icons cut) -> all medium cameras ~0.6 m further back; fast robot hidden behind the end
  cabinet from a front camera -> camera from the right wall side; key-in-hand canvas point must follow the arm pose (ra 150 -> hand ~485,515).
- Opus verifier round 1 (hook 6, readability 7.5, comp 6, look 8.5) -> fixed: ending not wide enough, red wash darkening faces, hook robot calm
  (now squint/smug + stronger push-in), sky robots tiny (closer camera, tighter icon ring), yellow cabinet edge filling the frame (re-angled),
  trophy moved to the robot's hand.
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1, MAX_GAP 0.25) 34.0 s; ElevenLabs music_v1 plan (8 sections, chiptune); mix_arcade.py
  (button mashing, rotate blips, padlock click, six pops, key ta-da, rack clunk + creak, stopwatch whizz, love bloop, frantic rotates, dizzy
  warble, pong blips, trophy ding, swamp bubbles + glub, key chime, glint, grab whoosh, alarm beeps softened under the ending).
