# grenade notes
- Picture: studio/src/videos/grenade (copied from firedog). One place: crash-test yard (build.ts buildTestYard) with a concrete
  inspection PIT under the car and two steel runways under the wheels; makeCar() = teal SUV with glass, near-side door on a pivot,
  battery pack + blue cooling band, swappable skid-shield texture (clean / sooty / dented with a torn hole), emissive lights.
- Under-car shots look up from inside the pit (cameras at y -0.8). They read as "metal ceiling" more than "car underside"; the verifier
  asked for a tyre in frame, which the pit geometry cannot show (body covers the runways). Next time: a raised lift / cutaway.
- Blast = HDR flame cards (world.ts Flames) + gfx.ts fxBlast star + fxPoof cream clouds + fxStreak sparks; shrapnel hits = robot.ts fxPow
  (thin-ray fxBurst read as spiders).
- Stills render ~5 s each; final 990 frames at 2K, 6 chunks jobs=1.
