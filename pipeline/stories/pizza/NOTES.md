# Pizza short - working notes (2026-11-29 Dubai run / 11-28 UTC)
- Code: studio/src/videos/pizza (composition PizzaShort, 1080x1920, 30 fps, 906 f = 30.2 s). Base: delivery (yard, post chain, toon, cast core).
- New reusable pieces: agent.ts = the robot (mirror/hotpot lineage) with `phone` (phone in the near hand), `box` (pizza box held out at
  chest, slice badge), `cover` (both hands over the screen eyes: reads instantly as "not looking"); world.ts 3D picnic table + a stack of up to
  nine pizza boxes (lid texture with a badge, red-band edges) that wobbles in a courier's hands; pfx.ts: crossed-out bank card, top-view
  pizzas (3 flavours), fxThink thought bubble (party+diets / flavours / 3x3 boxes / dreams: pizza-house-car-cart), bank, pizza shop,
  padlock with hidden password dots, spending gauge with a red limit line; cast.ts `beside(cam, x, z, lat, y)` places fx relative to a
  card along the camera's right (keeps icons in frame).
- Verifier round 1 (hook 7, readability 6, comp 6, look 7) -> fixed: bubble boxes read as bricks/banknotes (now slanted lids with a
  slice badge), plain stack read as planks (red bands + badges), regulator cropped + horizontal magnifier read as a rifle (pulled back,
  lens held upright at the face), red oval on the box read as a pig snout (slice badge), burst over the gauge read as a glove (removed),
  diet icons too small (bigger, bubble pops on "told"), pay icons tiny (bigger, dotted path), question mark over the woman (over the robot).
- Earlier self-checks: medium shots 2.3 m from the robot cropped everything (cameras pulled to ~3-3.7 m, look at the pair's midpoint);
  fxBurst rays behind a bubble poked out as sticks (removed); hook text wrapped to 3 lines at 4.9vh (4.4vh, 2 lines).
- Audio: ElevenLabs George (eleven_v3, SPEED 1.1, MAX_GAP 0.25) 29.7 s; whisper check clean except "Send" (27.06); ElevenLabs music_v1
  plan (6 sections); mix_pizza.py (doorbell, cheer servos, box creaks, NO-card pop + buzzer, party squeaker, flavour plinks, count 1-9 ticks,
  NINE ta-da, phone taps, coins, cover servo, lock click, gauge fill + LIMIT stop + error bloops, pen ticks, dream pops, send ding).
