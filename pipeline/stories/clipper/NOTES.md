# Clipper short - working notes (2026-12-04/05 UTC run)
- Code: studio/src/videos/clipper (composition ClipperShort, 1080x1920, 30 fps, 1080 f = 36.0 s). Base: million (drawn satellite in
  sat.ts, Earth R 120 + atmosphere rim, night hill + telescope + stargazer, eyepiece ring, space light/stars, post chain).
- New reusable pieces: one planet sphere re-painted per shot (`planetAt`: earth / mars / europa maps swapped on the material, atmosphere
  colour per planet, hidden over Mars), build.ts `earthClip` (no polar caps, fine wave dashes / land clumps for close-ups), `marsTex`
  (fine craters + dunes), `europaTex` (branching jagged cracks), `jupiterTex` (banded camera-facing card: small far target or a huge
  backdrop behind Europa); world.ts glowing trail tube behind the probe (slingshot hyperbola `slPt`/`slTh`, departure `depPt`);
  cast.ts `rush()` speed streaks along the camera's right axis, `fxGauge` fuel gauge + pump, 9 coloured check pips, green scan band,
  unlit probe fx card in the eyepiece ("satfx" key gets a 1.9 colour boost).
- Close-ups over a planet: probe 25 m above the surface (HERO_Y 14 with the top at -11), camera ~7 m back and ~3 m above looking down
  ~27 deg -> limb at ~2/3 height, real curvature, surface detail at 25-60 m. At 4 m altitude the 2048 map is mush and the limb fills.
- Equator-up rotation for the close-ups (poles off the top, spin about the mesh's own y slides the surface sideways); wides use the
  original tilt (pole-on view showed a white polar disc in the wide).
- Opus verifier round 1 (hook 7, readability 6, composition 6, look 7) -> fixed: eyepiece probe bigger/brighter + waving + bigger hole
  (shot lit as "space" so the night grade doesn't mute it), gauge below the probe + fuller pump, wides' probe 2x, Jupiter 1.5x,
  Europa cracks branching (smooth arcs read as baseball seams), red spot moved into view, raised arms on the stargazer, less lens blur.
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1) 35.9 s (first take 36.4 s with 97 words -> trimmed to 91), whisper check clean;
  ElevenLabs music_v1 composition plan (plan.json, 8 sections); mix_clipper.py.
- Render: 6 chunks x ~7 min at 2K, jobs=1.
