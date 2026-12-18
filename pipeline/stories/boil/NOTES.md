# Boil short - working notes (2026-12-19 run, 12-18/19 UTC)
- Code: studio/src/videos/boil (composition BoilShort, 1080x1920, 30 fps, 1020 f = 34.0 s). Base: holo (post chain, toon, cast core).
- New reusable pieces: build.ts `buildKitchen` (checker floor, blue cabinets + wooden worktop, tiled backsplash, black-glass hob with painted zone
  rings, chimney hood, window + sink, open shelves, utensil rail with pans, mint fridge, pasta jar); world.ts live LED FACE PANEL on the hob's backguard
  (canvas: happy/shock/alert/closed/feel/wink/love/dots/proud/blink faces + 9 heat bars + a vibration wave) and `makePot`/`posePot` (open pot with
  rim + handles, water surface, popping bubbles, foam cap + foam balls + drips over the rim, pasta sticks or carrot coins + ladle, tremble),
  glowing zone rings whose colour follows the heat; toon.ts top "apron"; bfx.ts fine-print sheet, magnifier with water drop + check, blue down arrow,
  pasta plate, sensor badge, flat glass rings, wobble ticks, confetti.
- Opus round 1: hook 8, readability 7, composition 6, characters 8, look 8 -> fixed: low pot close-up couldn't see into the pot (raised to ~35 deg down),
  foam balls on the pot side read as sores, yellow lumpy soup foam read as brain/cauliflower (smooth orange cap + drips), cook cut at the frame edge in
  shots 6-7 (pulled back), heat-down beat too small (push-in + bigger arrow), plate too small (pushed in), flat "-- --" blink eyes read bored (closed arcs).
- Audio: ElevenLabs George 33.29 s (87 words, SPEED 1.1), whisper clean; music_v1 plan (8 sections); mix_boil.py (boil_bed bubbles, pot rattle, beeps);
  soup boil SFX masked "Soup is" in the mix -> lowered and delayed.
