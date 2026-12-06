# Shops short - working notes (2026-12-07 Dubai run / 12-06 UTC)
- Code: studio/src/videos/shops (composition ShopsShort, 1080x1920, 30 fps, 1050 f = 35.0 s). Base: market (DREAM set only: snowy twilight
  Christmas market, glowing huts, fairy lights, tree, falling snow) + pizza's agent.ts robot.
- New reusable pieces: agent.ts robot options `tint` (chest panel + antenna), `apronCol`, `santa` hat, `cap` (striped night cap), `mega`
  (megaphone pointing up from the near hand; keep the hand x < ~430 so the bell stays inside the 600-wide canvas), `sit` (striped deckchair,
  legs out), `trophy` (gold cup at the chest), `sack` (money sack in the near hand, fullness 0..1, bills peeking out). sfx.ts: banknote,
  ad billboard with megaphone, toddler babble bubble (spirals/dots/squiggle), hang-up handset, tumbleweed (+ speed lines + dust in cast),
  empty santa throne, empty cash box with a moth, sale tick, present-with-swoosh, money sack, trophy. world.ts: snow points within 2.3 m of
  the lens are hidden (cameras inside the snow volume).
- Verifier round 1 (hook 6, readability 7, comp 6) -> fixed: bills over the hook text/faces (now rise behind the robots, below y 2.4),
  arms-up robots read as cheering under "All lost money" (now one arm reaching after the bills, shocked faces), tumbleweed read as a wreath
  (speed lines + dust puffs), cash box too small (bigger, foreground), toddler read as older kid (card scale 0.64), heart in the babble muddled
  "can't understand" (spirals only), present icon hidden too early, ad billboard cut by the edge, ending too small (fov 41).
- Earlier self-checks: placeAt depths of 2.6-2.9 m with pushK 0.002 over 4-5 s holds crept ~25 % closer and cropped heads/props: long holds use
  pushK 0.0011. Counter ledges protrude ~0.47 m from the hut front: keep characters >= 1 m in front of it or the ledge crosses their chest.
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1, MAX_GAP 0.25) 35.3 s, whisper check clean; ElevenLabs music_v1 plan (8 sections, the
  2.4 s sacks beat stretched to 3 s by moving its edges 0.4/0.2 s); mix_shops.py.
