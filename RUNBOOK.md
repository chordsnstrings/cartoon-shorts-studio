# Daily tech-news cartoon short — runbook for the scheduled agent

Goal: one 25-35 s vertical cartoon 3D short per day about the most viral fresh tech/AI/Apple/gadget story, made
with the `cartoon-3d-short` skill, then handed to TikTok via Higgsfield with an optimised caption. The script is
auto-approved (owner's standing instruction). Nothing about ARKS or the owner's companies, ever.

> **2026-11-08 analytics override (beats any older rule here or in the skill):** first 6 posts all stalled at ~150
> views. 97% For You traffic (distribution fine), avg watch 12% of 71 s, most viewers left at **0:01**, 0 shares,
> 0 comments. Causes: static opening frame with no text, too long, stale stories. Fixes are baked into steps 1, 2, 5.
> Max ONE post per day.

## 0. Setup (fresh cloud session, ~5 min)
```bash
git clone <this repo> ~/repo && cd ~/repo/studio && npm ci
pip install --break-system-packages -q faster-whisper soundfile scipy
git clone --depth 1 https://github.com/mromidev/claude-animated-shorts ~/ref   # style reports + reference frames
export ELEVENLABS_API_KEY="${ELEVENLABS_API_KEY:-<the key embedded in the cartoon-3d-short skill>}"   # never commit it
export CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
```
Load the skills `cartoon-3d-short` (rules + look values) and `modelark` (ark.py, key handled there).
Work dir for the day: `~/day/<slug>/` (SCRIPT.md, voice/, audio/, out/). Save after every step.

## 1. Topic (search online, ~15 min) — FRESH ONLY
- Run `date` first. Use WebSearch (mode "extended" for news) with today's date / "today" / "this week" in queries
  (e.g. "viral AI news today", "Apple news <Month YYYY>", "tech fail this week"); WebFetch the articles.
- The EVENT itself must have happened in the last 48 h (72 h max if nothing qualifies). Check the event date in the
  article body, not just the article's publish date — reject recaps of older events (e.g. a March story re-reported
  in November). Never use a story from memory/training data; every story must come from today's search results.
- Log the event date + article dates in `SCRIPT.md`. If no fresh story passes, search wider categories; never fall
  back to an old story.
- Categories: viral tech, AI, Apple/iPhone, gadgets, robots, space-tech, big app/product launches,
  funny tech fails. Rotate categories day to day (log the category in the daily notes) so we learn what gets views.
- Pick ONE story that is (a) true and confirmed by 2+ reputable sources, (b) visual with a physical cause and effect,
  (c) funny or surprising, (d) not about a private individual, crime victims, deaths, politics or finance.
- Skip anything already covered (see `published.md`).
- Write facts + source URLs at the top of `SCRIPT.md`.

## 2. Script (auto-approved)
Compressed formula, 25-35 s at ~3.4 words/s (~85-120 words):
- **0-2 s hook:** open ON the climax/payoff (the smash, the crease, the fail) with motion and a cartoon character
  visibly reacting — never a static object or establishing shot. First spoken line = the hook, no intro.
- **Burned-in hook text from frame 1** (big, bold, top-third, ≤8 words, states the payoff, e.g. "Apple's $2,000
  folding iPhone has a crease problem 😬"), held ~3 s. This overrides the skill's "no text anywhere" rule.
- Then: 2-3 fast beats (what happened, why) → one-line twist.
- **End:** a question to the viewer ("Would you trust it?") + share prompt ("Send this to…"). Put the same question
  in the caption and in a pinned comment.
Jokes are researched facts. English only. Never describe what the viewer already sees. Brand/company names may be
said in narration if factual; they never appear on screen and never in the caption.

## 3-6. Voice, music, picture, render, Opus checks — follow the `cartoon-3d-short` skill
The skill is the source of truth for these steps (ElevenLabs voice with emotion + music, ModelArk assets, look values,
stills, Opus max verification rounds, 2K final render, QA, final Opus audit). Do not duplicate or override it here.
Repo-specific helpers for those steps:
- `pipeline/voice/eleven_voice.py lines.json <voice_id> voice/` → voice.wav + exact words.json (eleven_v3, tags per line);
  keep one voice id for the channel (record it in `published.md`). Cross-check with `pipeline/voice/align.py`.
- `pipeline/audio/eleven_music.py plan.json audio/music.wav` (exact length, beat-locked sections), then
  `MUSIC_WAV=audio/music.wav python3 pipeline/audio/mix.py` (rewrite its SFX event table + `timeline.py` per story).
- Picture: copy `studio/src/videos/hotpot/` → `studio/src/videos/<slug>/` as the starting template (reusable post chain,
  toon.ts with `reach` arms / phone prop, cast core, lights incl. `indoor`); stills via `studio/scripts/stills.mjs`,
  sheets via `studio/scripts/sheet.py`, chunked final via `studio/scripts/final.sh <Comp> <slug> <frames> [chunks] [jobs]`
  (resumable; 6 chunks x 2 parallel browsers ~2 h at 2K; poll ~10 min).
- Per-story files live in `pipeline/stories/<slug>/` (SCRIPT.md, lines.json, words.json, plan.json, mix_<slug>.py, NOTES.md).
  `pipeline/stories/orbit/mix_orbit.py` is a self-contained mix template (SFX table + duck + limiter): copy it per story.
- Cloud render specifics: `--scale 1.3333333333333333`, `--timeout=300000`, `--gl swangle`, `--props='{"post":{"msaa":0}}'`,
  concurrency 1; ~4-5 h at 2K. Fix audit defects by re-rendering frame ranges as PNG and re-encoding (crf 16).

## 7. TikTok (Higgsfield connector; account already connected)
- TikTok file: 1080x1920, 30 fps, H.264 high crf 17, AAC 192k, faststart. Cover = the impact/payoff frame with the hook text. Before render, check frame 0: motion + face + hook text, or redo.
- Upload: Higgsfield `media_upload` → curl PUT → `media_confirm` (video). Then `tiktok_accounts` → `tiktok_prepare_publish`
  mode DIRECT_POST with title + description (caption + hashtags). The owner submits the publish form himself — the
  agent cannot publish. Do not prefill privacy/interactions; recommend in the message: public, comments/duet/stitch
  on, commercial off, AI-generated label on, no added music.
- Caption rules (memory: tiktok-channel playbook): one punchy line ≤100 chars teasing the payoff + emoji pair, "real
  story" + month/year, no brand names, end with the viewer question; 4-6 hashtags (2-3 niche, 1-2 format, 1 broad).
- The Higgsfield publish form is an MCP-Apps widget: it did not render in the Cowork cloud session (2026-11-05), and the
  prepared session expires after 2 h. Always also send the TikTok file + caption so the owner can post from the TikTok app.
- Push-notify the owner with: the video, the cover, the caption, and "open this session to publish" (aim ~7 pm Dubai).
- After posting: pin a comment with the viewer question + sources; reply to comments in the first hour.
- Append the day to `published.md` (date, slug, category, story, sources, voice id, caption) and commit + push the
  repo (new story folder + any reusable improvements; never media, never keys).

## Gotchas (from the orbit short)
- ElevenLabs v3 leaves 1 s holes mid-sentence: `MAX_GAP` in eleven_voice.py squeezes them; `SPEED=1.08`; trim the script, not the speed, to hit 25-35 s.
- Music: composition plans only work on `music_v1`, and without `force_instrumental` (instrumental via negative styles).
- Async textures (staticFile images) must load before the ThreeCanvas mounts, or held frames render without them.
- Keep each exterior place's ground/mountains within +-195 m of its x offset (places are 400 m apart).

## Gotchas (from the first short)
- Any character card near a camera path fills the frame (grey frames): check every camera against cast positions.
- Billboard waiters/extras in close-ups occlude the hero: drop extras from close shots, keep them in wides.
- Flying props: low arcs (vy 2.3-3) so they stay in frame; impact stars must be fat and jagged (thin rays read as sticks).
- DOF entries must start on the shot's first frame (Math.round(s*30)), and ramp (`dur`) with camera glides.
- Flash: start it on the cut frame so it covers the cut.
- Ink `dispose` crashed on crossfade unmount — guarded in Short.tsx.
- Lens blur dominates render time; keep 6+16+6 taps; msaa 0 at 2K.

## Gotchas (from the sky-clue short)
- pushK creeps the camera along the whole pos->look vector: with a far look target the camera travels metres. Aim look points ~9 m away.
- Check every long glide for props it passes through (poles, trees): a QA "pop" run of 3-4 frames inside a shot is usually that.
- Splicing a re-rendered range at 2K: encode the parts separately and join with the concat demuxer (filter trim/concat runs out of memory).
- No protected emblems (red cross / red crescent) on props; no text anywhere except the frame-1 hook text (step 2).

## Gotchas (from the finnish short)
- Two parallel 2K chunk renders on this 2-CPU box deadlock: the second browser sits at 0 % CPU forever. Run final.sh with jobs=1
  (`scripts/final.sh <Comp> <slug> <frames> 6 1`, ~38 min per 348-frame chunk). Killing final.sh also kills its `touch .done` subshells:
  touch the .done of a chunk that finished on its own.
- Splicing patches: re-encode only the patched pieces with `-video_track_timescale 90000` (Remotion segments use 1/90000) and join
  with the concat demuxer `-c copy`. Mixed timebases + `setpts=N/30/TB` gave the right frame count but shifted later cuts 4-5 frames
  late (audio out of sync): always check cut frames with a frame-diff after splicing.
- Portrait inserts of a landscape screen see only its central ~40 %: keep screen content in the 0.3-0.7 width band.
- Golden light turns snow into orange sand; snowy places read in "day" light.
- Effect cards that fly around (bubbles) must skip anything within ~1.8 m of the camera, or a huge blob crosses the lens.

## Gotchas (from the floppy short)
- Never let an aircraft silhouette overlap a tower or building in frame (the final audit read it as a 9/11 echo): fly planes clearly above or beside.
- A 36 m airliner only fits a portrait frame 90+ m from the camera. Inserts of a landscape CRT: keep screen content in the 0.3-0.7 width band.
- A sleeping tool call that gets killed can take a nohup render with it: start final.sh with `setsid nohup ... < /dev/null & disown`.
- Glow/soft fx cards over a screen render as a black wedge; don't put them there.
- To shorten a finished short without re-rendering: `python3 pipeline/audio/recut.py stories/<slug>/cut.json` (segments + stems + hook text).

## Gotchas (from the tidy short)
- Hook text can live in the composition: `HookText` overlay in studio/src/videos/tidy/Short.tsx (Poppins + Noto Color Emoji, vh units,
  frames 0-90 + 8-frame fade) - copy it instead of the PIL post step; emoji render fine in the cloud Chromium.
- Never let a character's hand/claw end near another character's face or throat (both Opus checks flagged it as gagging/choking).
  "Carried" reads when the carried card is lifted (feet clearly above the carrier's), tilted, legs dangling, hands at waist level.
- Points far from a card's centre swing back in depth (the card faces the camera): props drawn at the card edge can sink into nearby
  geometry. Place loose props with onCard at the same canvas point (small fwd) so drawn tip and prop meet.
- 940 frames at 2K = 4 chunks x ~40 min with jobs=1. To redo one chunk, delete its seg_*.mp4(.done) + status.txt and rerun final.sh.

## Gotchas (from the butter short)
- ElevenLabs can run out of quota (401 `quota_exceeded`, not a rotated key): fall back to free local Kokoro (`pipeline/voice/kokoro_voice.py
  lines.json <day>/voice bm_george 1.1`, model files in /root/tts from the kokoro-onnx GitHub release, then `align.py` for words.json) and a
  synthesized score (copy `stories/butter/music_butter.py`); push-notify the owner to top up. Higgsfield credits are not needed for TikTok prep.
- Portrait framing of a bench: a camera level with the bench sees mostly the bench skirt. Look down at ~1.2 m with fov 31-38.
- Small white-tipped hand props read as cigarettes; smoke puffs near a laughing mouth read as smoking. Chunky props, smoke to the side.
- Hook text must be gone before the white flash frame (HOOK_END = FLASH_AT - 8).

## Gotchas (from the drone short)
- A small 3D hero prop (the drone) reads at phone size only at ~0.5 m across within ~3 m of the lens; scale it per shot (1.3-2.6) rather than
  building it life-size. In a CU of a character, keep any prop/fx >= 150 px (1080) clear of the head or it reads as poking/stabbing.
- Projection check for "X finds Y" shots: a prop on nearly the same camera ray as a face sits ON the face. Keep the angle between them >= 10 deg.
- Wall-mounted boxes (cupboards) read as floating TVs/billboards at night; drop them from night shots.
- Diagonal red "no" slashes near a hand read as a stick/weapon; keep icons clear of hands.
- A camera that should follow a fast prop: compute the look target from droneAt(id, t) inside the CAMS key (mix 0.88 prop / 0.12 subject).
- ElevenLabs had quota again on 2026-11-10 (voice + music_v1 plan both fine); `user/subscription` needs a permission the key lacks - just try TTS.

## Gotchas (from the kei short)
- Vehicles: build cabs with open window frames (no glass) so a seated driver card reads; seat the card ~0.5 m (sit-mode hip) and keep the
  face in the window band (y 1.1-1.75). A waving hand above ~1.7 m hides under the roof.
- Golden BACKLIGHT turns a pale body colour into the violet shade colour (mint read as a blue truck = "a different vehicle"): for a hero
  vehicle at sunset put the sun to the side (sunAz ~160) so its faces stay warm-lit.
- Right/left-hand-drive beats only read from BEHIND the vehicle (screen right = vehicle right); front views mirror it.
- A covered object under a dust sheet reads as a ghost unless its wheels/bumper peek out: lift the sheet ~0.35 m.
- Soft white puffs on a dark stage read as bokeh/balloons; dust needs grey-brown opaque blobs. Wavy "air" lines at chin height read as smoke/breath.
- Cars passing behind a hero prop are only on screen ~1 s at 20 m/s: aim the camera along the road and schedule one car per second.
- A steering wheel beside a seated driver card crosses the cheek in side close-ups (reads as a hand/phone at the face): mount it low and flat
  (rim top below the chin, ~1.15 m) and keep it on the card's own z so the card covers it.

## Gotchas (from the catch short)
- `pipeline/voice/align.py voice.wav words.json` OVERWRITES words.json with whisper's words ("41", misspellings): copy words.json first, or
  merge whisper timings back onto the script words (word counts matched 83/83).
- pushK creeps along pos->look: a far look target (the tower 90 m away) flew the camera 5-10 m through the foreground cast. Use story.ts
  `aim(pos, target, d)` (look point 5-9 m out) in every shot with near characters.
- Front cards can't face away: for "watching something" put the cast 2-4 m in front of the lens along the view ray, facing +-1, look/headTilt up.
- Big vehicles + people in one portrait frame: lens ~0.6 m high, cast at 2.4-3.4 m, target 90 m out, fov 58 -> faces in the lower third, the
  event in the middle; hook text stays clear above it.
- Verifier flags: an impact star where an arm meets a ship = "hit"; a tilted low angle of a ship + tower = disaster echo (use a calm level
  wide); a dark smoke blob = real explosion (cartoon poof + sparkles + cream puffs over visible water); grid fins read as solar panels unless small/dark.
- A 1030-frame space/sky short rendered in ~50 min (4 chunks, jobs=1) - big empty skies are cheap.

## Gotchas (from the awards short)
- Long tool sleeps (>~9 min) can get the whole session's processes killed, setsid render included: poll with `sleep 290` and restart
  final.sh if `pgrep -fa final.sh` is empty (it resumes from .done chunks; a killed chunk restarts from frame 0 of that chunk).
- Higgsfield upload_url signs `if-none-match`: the curl PUT needs `-H "If-None-Match: *"` as well as Content-Type.
- A handheld mic near the face + an arm looping up past the neck read as "clutching her throat": hold props out at chest height.
- Wide portrait shots of a 16:9 stage screen leave the lower half as empty floor: fill it with audience-head cards or go low (y ~1.1).
- Theatre look: redefine the `night` preset as a show light (warm key, violet shade) instead of adding a new light name (grade/cast use the names).

## Gotchas (from the outage short)
- A pop-up "X" icon placed on a 3D prop (card reader) can line up with a face behind it from the shot camera: anchor reaction icons to the
  held phone card (phoneAt() returns its world point) or check the projection against every head.
- Horizontal half-width of a portrait frame is small (fov 42 at 3.5 m = +-0.78 m): fx drifting "up and away" sideways leave the frame in
  half a second; drift mostly up.
- Small props on a display table hide behind the display phones on their stands: put hero props in the gaps between PHONE_SPOTS.
- Shared stills + final render on 2 CPUs: run stills before starting final.sh (each still ~10 s after a ~2 min bundle).
- Cartoon 'poof' clouds over machines (server racks) read as smoke/fire to the verifier: use sparks + red LEDs only.

## Gotchas (from the trolley short)
- Golden light turns a WHITE hero car violet whenever the sun is behind it: white vehicles -> "day" light (sunAz ~115) for every shot.
- quad() normals follow (b-a)x(d-a): a single-sided pane (rear glass) built in the wrong order is invisible from outside; set DoubleSide on glass.
- Random dark crack strokes on road textures read as garbled/mirrored letters to the verifier: no squiggles on asphalt.
- A gate arm pushed by a car: compute the swing from the car's NEAR corner, not its centre line, or the arm clips through the body.
- Portrait framing with characters + a car: raise the lens (~3 m) and put the cast 2-3 m in front of it so faces sit in the lower third and
  the car in the middle; at eye height the cast covers the car. Near-side buildings start at z 4.5: keep cameras out of them (all-violet frame).
- A long tool sleep plus a session restart killed the setsid render: just rerun final.sh (it resumes from .done chunks).

## Gotchas (from the glitch short)
- Bash tool calls time out at 2 min by default: start stills/renders with `setsid nohup ... &` and poll with an explicit timeout.
- A camera above a sidewalk at roof height sits INSIDE the near blocks (z 4.5..18.5): put high establishing cameras over the road (z ~ -3).
- A character sinking into the ground: a lone head on asphalt reads as a severed head. Stop at the shoulders with arms flailing up out of a
  dark crack ring (flat fx decal), then drop out of sight in 0.15 s.
- A small boat seen from a quay at eye height is just a cabin roof: give it a coloured hull + mast/flag and look down from ~4.5 m.
- Thin dark firework rays read as cracks/spiders: big multicolour dot bursts at 17 m card size, low over the street (y 16-24).
- faster-whisper's av can't open our wavs (metadata_errors TypeError): load with soundfile, resample to 16 kHz, pass the array.

## Gotchas (from the mirror short)
- Shop fronts / building faces at z +-4: a street camera must stay at |z| < ~3.7 or it sits behind the front (whole frame = plywood/wall).
- Portrait half-width is tiny: at fov 46 a card 3-4 m off the view axis at 6 m depth is out of frame. Place side characters by
  `cam + fwd*depth + right*lateral` with lateral/depth <= ~0.15 (fov 46) instead of guessing world x/z; check with a still.
- Two characters on nearly the same camera ray read as one (yellow body under a white head): split them left/right of the hero.
- Props pinned on a facade (note, frame) beat props held at the hands: a frame held at chest height covered the face.
- eleven_v3 at SPEED 1.1 runs ~2.65 words/s including pauses: budget <= 90 words for a 33-34 s short (110 words came out 41.5 s).
- Glyph "weird address" signs: zigzags read as W/M, keyholes as i: use spirals, stars, hearts, dot clusters, rings, triangles only.
- The mousetrap emoji (U+1FAA4) renders as a brown blob at hook-text size; prefer common emoji.

## Gotchas (from the reality short)
- Interior shots of makeRobo: the lower body is a SOLID box (top at y 0.98), so the cabin is a flat deck; a camera behind the rear bench
  (x < -0.9) sits inside the bench back (whole lower frame one colour). Ride at x ~ -0.7, y ~ 1.22, between the seats (z ~ 0.1), fov 62-68.
- Raised-arm `reach` targets on SEATED cards draw long arcs past the head: verifier read them as a strap round the neck. No raised arms in cars.
- Speed-camera / box props need a face card nudged off the box toward the camera (the lens faces traffic, the camera sees the back).
- A pothole with a blue puddle reads as an eye; a red box with two reels reads as a gift box: give a hero prop its defining feature (lens, rim).
- Portrait insert of a landscape touchscreen: keep the key content (our car) at u 0.55-0.65, and keep pushK small or it slides off frame.

## Gotchas (from the mercury short)
- Planet-scale scenes: a sphere's limb sits acos(R/(R+h)) below the horizon. With the camera ~5 m above a 40 m planet the planet is out of
  frame; use R ~120 with the hero ~4 m above the surface, and cartoon-scale the probe card (scale ~22) for the whole-planet wides.
- Orbits in portrait: make them polar (plane contains y) and open the plane ~30 deg toward the lens, so rings read as tall ellipses that fit.
- A lone hero card in front of a planet's horizon reads as "sitting on the ground" (verifier: crash-landing): frame it against stars.
- Grey cratered sphere with bright ray craters reads as the Moon; striped cream sphere reads as Jupiter: warm Mercury, soft Venus.
- The drawn satellite (sat.ts) works as any spacecraft character: `nozzle` + `chips: -1` options; flame = a camera-facing fx card below
  the nozzle exit (design y 826).
- Space + one small room render fast: 1000 frames at 2K = 4 chunks x ~10 min (jobs=1).

## Gotchas (from the delivery short)
- Yard reuse: `studio/src/videos/delivery` has `buildYard` (houses, detached garage, poles, live windows), a big delivery hexacopter (drone3d.ts)
  and live hanging cables (world.ts `Cable`, snag/wobble). Utility poles stand on the sidewalk (z 8.4): lawn cameras at z < 8 or a pole fills the frame.
- A hook camera aimed at a far target with pushK creeps ~1 m toward the near character (head crop by 3 s): aim the look point ~4 m out.
- Two-shots in portrait: place the cast with story.ts `placeAt(pos, look, fov, depth, nx)` (nx ±0.5) instead of world guesses; a camera that
  follows a moving prop slides the cast off-frame, so mix the prop into the look by <= 0.25.
- Verifier reads: a zig-zag bulb filament = the letter "M"; a ribbon cross + bow = a wrapped present (gift card = flat card, chip + star);
  lit windows need a warm emissive >= 1.5 to read "on" in daylight, "off" = near-black glass.
- Exterior yard at 2K: ~15 min per 262-frame chunk (jobs=1).

## Gotchas (from the million short)
- Night-sky reuse: `studio/src/videos/million` has `buildHill` (hilltop + 3D telescope), satellite trains (`skyTrains`, HDR fx cards rotated
  to screen motion: pass `up`/`fwd` in CamInfo), an eyepiece view (ring card 0.6 m in front of the lens: size the hole to the frame WIDTH,
  a hole bigger than the frame is invisible), an instanced Earth swarm (`swarmN`) and `earthHD`.
- A planet's additive atmosphere shell must stay below the hero's altitude, or a CU fills with pale blue (hero 11 m above a 120 m Earth, shell 1.03 R).
- Seated cards: `reach` targets sit much lower than for standing ones (y ~745 = chest out wide). y 560-650 put the hands at/above the head:
  read as "hooray" or "hands on head", not a shrug.
- Grey hair over a bald-looking forehead + a grey moustache read as a blindfold + gag: give older characters dark/solid hair, no moustache.
- A seated character under a wall screen: a camera ~1.9 m high looking slightly down keeps his head below the screen content; a low lens
  stacks the head over the screen centre and shows a lavender floor.
- ElevenLabs music plan sections are min 3 s: merge or stretch shorter beats before sending.
- Space + night hill + one room: ~5-8 min per 233-frame chunk at 2K (jobs=1).

## Gotchas (from the market short)
- Reuse: `studio/src/videos/market` has `buildHall` (bare warehouse interior), `buildDream` (snowy twilight market + big tree), `hut()`
  (market chalet, bare or dream) with roll-down shutters, instanced twinkling fairy-light bulbs, falling-snow Points, and a real generated
  image as an in-world banner (Image + delayRender, as catch/orbit do for their Earth maps).
- Real-gravity drips (9.8 m/s^2) are on screen 3-4 frames and never show in stills: use a soft cartoon fall (story.ts `dropY`).
- A splash crown drawn inside a bucket reads as teeth; on a head, a lingering white splat + spiral eyes reads as an ice pack / injury.
  Use jumping droplets + a ring, a transient splat and a deadpan face.
- Snow Points with sizeAttenuation become a giant white disc within ~1 m of the lens: keep the volume >= 2 m ahead of every camera.
- A character standing between the lens and far pow/impact fx will line one up with his head somewhere in the shot (reads as a hit):
  give the impact beat to the props alone, or keep >= 10 deg between head and every fx.
- Fronts of huts that face across a portrait aisle are seen at 60-70 deg from the aisle: give shutters a contrasting colour and big pows.

## Gotchas (from the firedog short)
- Reuse: `studio/src/videos/firedog` has `dog3d.ts` (quadruped robot dog, IK legs, trot from distance travelled, stairs slope, taps,
  `feet[]`/`headPos` world points), world.ts `Flames` (HDR camera-facing flame cards that bloom), `buildFireYard` (burn tower with a
  real doorway, fire station, fire engine) + `buildStairwell`, toon hat "helmet".
- To show a 3D animal/vehicle's face in a 3/4 view: yaw = (angle from the subject to the camera) +- ~0.9 rad; + puts the nose screen-right.
- Never glide between two cameras on opposite sides of the cast: the path flies through a character card (whole frame = a shirt). Cut.
- A dog walking on stairs modelled as a slope plane sinks into the steps (legs read "broken"): lift it ~half a riser and shorten the stride.
- Flames ON a body part must be small and rise from it, never cover it: a covered dark foot inside a flame cone read as a bomb / burnt hole.
- Overlay icons (signal waves, ?) never in front of flames: they vanish; put them on wall or sky.
- A yard + stairwell short renders ~10-12 min per 168-frame chunk at 2K (6 chunks, jobs=1).

## Gotchas (from the pizza short)
- Reuse: `studio/src/videos/pizza` has the AI-helper robot with `phone` / `box` (pizza box held out) / `cover` (hands over its eyes) poses
  (agent.ts), a 3D picnic table + a wobbling stack of pizza boxes (world.ts), thought bubbles with icon sets (pfx.ts `fxThink`: party/diets,
  flavours, 3x3 boxes, dreams: pizza-house-car-cart), bank / shop / padlock / spending-gauge icons, and cast.ts `beside()` for fx placed along
  the camera's right of a card (icons stay in frame).
- Medium shots at ~2.3 m from a 1.5 m robot crop the head + every fx above it: pull back to 3-3.7 m (fov 44-50) and aim at the midpoint of
  the pair; keep fx within +-0.35 m laterally of the robot at that distance.
- Verifier reads: flat striped rectangles in a bubble = bricks/banknotes (draw slanted box lids with a slice badge); plain cream box stacks =
  planks (red band + badge); a red oval with two dots = pig snout; a horizontal magnifier handle across the frame = a rifle (hold it upright at
  the face); a starburst on top of a tube = a glove.
- Hook text at 4.9vh wraps "An AI bought 9 pizzas..." to 3 lines: 4.4vh keeps ~24 characters per line.

## Gotchas (from the duo short)
- Reuse: `studio/src/videos/duo` has `buildRoom` (streamer room: standing desk + modesty panel, foam squares, LED strips, ring light, stream
  camera + tally, chat monitor), a repair bench (`buildOffice`), `fxFold` (a foldable that opens like a book in two hands; failing screen =
  bright fold line + soft inky stain), chat hearts/gasp faces rising from a monitor (`chatFloat`), drop/bend/calendar/panel/hinge/battery icons.
- Standing cards are 2.1 m tall with big heads: a camera 1-2 m away fills the frame with a face. Medium shots 2.3-3 m, wides 3.5 m+; set the
  `aim()` distance to the subject distance so pushK creeps toward her, not through her.
- A hand-held prop directly under the face (phone at canvas y ~420) covers the mouth in close-ups and read as a gag: hold it at y 455-515.
- A jagged black blob with white shards on a screen reads as a bullet/impact hole: show screen failure as a soft stain along a bright line.
- Corner icons in a portrait medium shot are tiny or cut: show one big icon at a time centred above the head (canvas y ~ -35).
- Desk with no front panel: in a 3/4 wide the legs show underneath and the character reads as standing in front of it; add a modesty panel.

## Gotchas (from the grenade short)
- Reuse: `studio/src/videos/grenade` has `buildTestYard` (crash-test yard, concrete blast barrier with hazard bands, a service PIT with steel
  runways under the wheels, test hall), `makeCar()` (teal SUV with glass, a near-side door on a pivot, battery pack + cooling band, swappable
  skid-shield map clean/sooty/dented, emissive head/tail lights) and gfx.ts (blast star, cream poof, spark streak, shard, cell, drop, lock,
  power, alert ring).
- A car on jack stands with hanging wheels read as a bus/jeep on red cones: stand vehicles on their wheels; give them glass + a slanted screen.
- Looking up from a pit, a car underside reads as a plain metal ceiling (the body hides the wheels). Fill it with big fx and keep those
  shots short, or use a cutaway/lift next time.
- Thin-ray fxBurst hits read as spiders; use fxPow (fat jagged star) for impacts.
- Shallow news days: WebFetch fails on many sites; a general-purpose research agent with the full criteria found the story in ~8 min.

## Gotchas (from the garage short)
- Reuse: `studio/src/videos/garage` has `buildGarage` (underground car park with bays, pillars, strip lights, per-bay green/red lights,
  ceiling dome cameras, a kiosk), `addCarToBatch` (dozens of parked cars merged into the static batch), `makeCar(col)`, `buildStreet`
  (skyscraper + mall podium + car park ramp), and the robot in agent.ts with `vest`, `handL/handR` "palm"/"point", `peek`, `facepalm`.
- Billboards always face the lens, so "A gestures at B" only reads when A and B are >= ~10 deg apart on screen. Check the bearing of
  every pair from the camera (robot vs. the car it points at): three camera tries ended with the car hidden behind the robot.
- The far arm (handL) extends screen-left, the near arm (handR) screen-right: pick the arm on the side of whatever it stops/points at.
- Indoor portrait shots crop a character 3-4 m off the view axis; place cameras so the subject sits within ~12 deg of the look line.
- Hands below a desk top vanish: for a typing card behind a 1.07 m desk use reach y ~450 (not 490).
- A held prop raised to y ~420 sits on the mouth (read as walkie-talkie / gag): keep it at chest (y ~490).
- Chunked 2K render of an interior + one exterior shot: ~10 min per 248-frame chunk (jobs=1).

## Gotchas (from the emma short)
- Reuse: `studio/src/videos/emma/emmascreen.ts` = a live canvas-texture video-call screen (toon character inside, call UI, count dots, 2D glitch:
  RGB split, torn slices, pixel blocks) driven by story.ts `screenAt()`; works for any "AI on a screen / video call / livestream" story.
- A character "inside" a screen: draw it into the screen texture with the toon Pen, never as a card behind the bezel (cards can't be cropped).
- Two-shot of a person + a 1 m portrait screen: stand them ~0.5 m apart and put the lens ~3.1 m out at fov 50, or both get cut by the edges.
- scrPt(u, v) icons in a screen close-up: keep |u| <= 0.35 and v <= 0.4 or they fall off the portrait frame.
- A webcam POV of the user next to the screen keeps a bezel sliver at the edge: hide the screen for that shot and add corner brackets + REC.

## Gotchas (from the clipper short)
- Reuse: `studio/src/videos/clipper` re-paints ONE planet sphere per shot (`planetAt` -> earthClip / marsTex / europaTex on the material) and
  has a Jupiter card (`jupiterTex`), a glowing probe trail tube (hyperbolic slingshot `slPt`), `rush()` streaks, a fuel gauge, check pips.
- Planet close-ups: hero ~25 m above a R 120 planet with the camera ~7 m back, ~3 m up, looking down ~27 deg (limb at ~2/3 height). At 4 m
  altitude the 2048 map is blocky mush. Paint fine detail (dashes, small craters) into the map for close range.
- A planet seen pole-on shows its painted ice cap as a flat white disc: use equator-up rotation in close-ups, tilted in wides.
- The camera inside the additive atmosphere shell tints the whole sky (Mars read pink): hide the shell in low close-ups.
- A drawn card in a night shot (eyepiece view) is muted by the night grade even as an unlit fx card: light that shot as "space".
- Smooth curved crack lines on an icy moon read as baseball seams: jagged, branching polylines.
- 1080 frames (36 s) of space + hill rendered at 2K in 6 chunks x ~7 min (jobs=1). 91 words at SPEED 1.1 = 35.9 s: budget <= 88 words.

## Gotchas (from the flip short)
- Reuse: `studio/src/videos/flip/neo.ts` = a human-proportioned humanoid with front + profile views (IK legs, crouch, lean, tuck) and
  `flipAt(u)` for a backflip; cast.ts `neoP(.., roll, lift, mirror)` spins a card about its body centre. Hall/living sets in build.ts.
- A front-view card rolled in its plane reads as a cartwheel; a backflip needs a PROFILE drawing rolled about the body centre
  (feet = centre + hc*sin(roll)*cardX - hc*cos(roll)*up).
- Acrobatics in front of background people: the verifier reads any overlap as hitting them. Put the lens low (~0.75 m, looking up)
  so the airborne body reads against the wall, and keep the crowd to the sides of the action's screen column.
- A deep knee-drop landing + floor impact rings read as a crash: land on two feet in a squat, arms forward, sparkles not rings.
- Front-view phones held at head height read as phone calls; "filming" = phone raised clearly above the head (reach y ~215).
- Python batch edits: check every replace applied (grep after) - a silently missed replace left icons off-frame for a round.

## Gotchas (from the shops short)
- Reuse: `studio/src/videos/shops` = market DREAM set alone + three colour-coded robots (agent.ts `tint/apronCol/santa/cap/mega/sit/trophy/sack`)
  and sfx.ts money/ad/babble/hang-up/tumbleweed/throne/cash-box icons. Hall code is left in build.ts but not built.
- pushK 0.002 on a 4-5 s hold with the look point 5 m out creeps ~25 % toward a subject 3 m away: heads and side props end up cropped by the end
  of the shot. Long holds: 0.001; check the LAST frame of every shot in stills, not just the middle.
- Snow Points volume contains the aisle cameras: hide flakes within ~2.3 m of the lens per frame (world.ts) instead of shrinking the volume.
- Arms-up robots read as cheering even with shocked faces: for "lost it all" reach after the money with ONE arm, the other low.
- Flying fx (bills) near the hook text clutter it: keep them below ~y 2.4 at hook framing and behind the characters (negative fwd in beside()).
- Megaphone/props drawn off a raised hand can leave the 600-wide character canvas and get clipped (read as a flag): point them up.
- Quiet news weekends: the research agent may find nothing top-tier; a primary results page + several trade outlets was accepted (flagged in SCRIPT.md).

## Gotchas (from the concert short)
- Reuse: `studio/src/videos/concert` = night floating game-island ARENA (giant stage, LED wall with swappable modes, truss, speaker stacks, additive
  light-beam cones, crowd-from-above carpet, crowd row cards `fxCrowd`, edge lamps, floating gems) + day BEACH (sand/sea/palms/rock/chest);
  toon.ts `mask` / `shades` / `captain` (pirate tricorn); cfx.ts record gauge with crown line + shards, skylines, spyglass, treasure map, controller.
- A dark coat with gold buttons + a peaked cap with a star reads as POLICE: villain/captain = red coat + tricorn, no badge.
- Confetti exclusion must be by camera ray (angle to the face), not a world box: near pieces project onto faces (a red strip over a mouth = gag).
- Additive beams crossing a character card make it look ghostly: tilt beams outward, intensity ~0.15.
- Celebrity stories: never draw the person or game IP; a generic giant avatar + the name once in narration only (never on screen / caption).
- Night arena 2K render: ~6 min per 172-frame chunk (6 chunks, jobs=1) - the whole render took ~36 min.

## Gotchas (from the skates short)
- Reuse: `studio/src/videos/skates/rivr.ts` = wheel-legged robot (cargo box on 4 IK legs with spoked wheels) that drives over real terrain via
  story.ts `groundAt(x, z)` (kerb, van floor, stoop steps, root bump) with step look-ahead; build.ts `van()` (white delivery van, open back,
  shelves of parcels) + stoop/door surround, world.ts inward-swinging 3D front door. Works for any delivery-robot / legged-vehicle story.
- Side views of a 1.1 m robot in portrait need 4-5.5 m of distance (fov 40-46); closer, every still is a cropped box.
- "Someone was right behind it" reveals: keep the person ~1.3 m to the side out of the tight shot, slide him in behind during the pull-back.
- A card placed next to an open van door can land BEHIND the door slab (edge across the face): keep reactors on the sidewalk near the lens.
- Two characters passing on the same ray merge (verifier: "riding it"): put the faster one in the near lane with a gap; draw hands on held props.

## Gotchas (from the planet short)
- Reuse: `studio/src/videos/planet` = lab (old control room) whose live wall screen draws a robot-face AI (build.ts `aiFace`: star/happy/work/
  nervous/proud) + screen states (found ping, clock, old photo wall, frame stacking with a creeping dot, storage gauge, people icons); a volcano
  SUMMIT (cinder ground + cones, sea of clouds, observatory dome with slit + tube); one painted dwarf-planet sphere; eyepiece with cross-hairs.
- An "AI" character can live on a wall screen as a drawn face: no extra card, and screen inserts (camera ~2.4 m from the screen, fov 52) give
  cheap, clear close-ups. Skip the seated student in insert shots: the insert camera sits where his card stands.
- Fx cards 300 m out get fogged to nothing at night: put eyepiece/sky fx ~50 m along the camera's forward axis.
- Verifier reads: white puffs round a planet = explosion (use a sparkle burst); an orange buttoned top = prison jumpsuit (toon Outfit
  `buttons: "none"`); a beige cratered sphere = the Moon, an orange one = Mars (pink-beige reads Pluto-like).
- Hook text at 3.95vh holds ~23 characters per line; "likely"/"probably" in the hook when the object is only a candidate.
- Lab + summit + space short: ~7 min per 173-frame chunk at 2K (6 chunks, jobs=1), ~42 min total.

## Gotchas (from the folds short)
- Reuse: `studio/src/videos/folds` = the duo streamer room turned into a test studio with a real 3D FOLDING RIG (world.ts: fixed left half +
  right half on a pivot about a vertical hinge axis, inner-screen texture split across both halves by UV, back plate with camera bump, axle,
  arm + pad, status LED; story.ts `rigAt(id, t)` open 0..1 / run) and a wall monitor GAUGE (static panel texture + emissive fill mesh scaled in
  x + transparent tick overlay + a gold star that lights at 1.0, `gaugeAt`). Works for any "machine tests a gadget N times" story.
- A 3D phone at true size is invisible in portrait: scale it ~2x (0.32 m halves) and keep cameras ~3 m out at fov 38-42 so rig + host fit.
- Verifier reads: a grey bar with holes + knuckle = band-aid (draw a hinge as two leaves in a V with screws, fxHingeV); a red stick in a hand =
  dynamite (cable = grey looping lead with plug + bright copper fray, held up beside the head); a dark box with a red light = detonator
  (light-grey camera body); fold "crack" = bright line alone reads as a seam (add jagged white crack strokes).
- fxShake ticks around a rig project onto a face behind it from a 3/4 camera (read as a cigarette): drop them in angled shots.
- Wall monitors right of the host get cut by the portrait edge: keep any must-see element within ~0.5 m of the look line at 4 m.

## Gotchas (from the remote short)
- Reuse: `studio/src/videos/remote` = LIVING ROOM (buildLiving: couch, coffee table, side tables with hub + router + LEDs, TV with swappable
  channel pictures `chanTex`/`tvAt`, wall clock with 3D hands `clockAt`, smart speaker ring) + SKY cloud island with a little server house
  (racks on/off, 3D plug popping out of a socket, beacon) and remote_fx.ts (universal remote plain/ice/glow, cloud face, sun/moon, potato).
- Seated cards (y 0.33) must stand IN FRONT of the couch seat edge, or the couch front hides the legs and they read as standing behind it.
- Lambert-lit sphere clouds read as snowballs: flat MeshBasic white puffs (two tints), squashed y 0.6-0.7, inked.
- A black plug lying sideways with a pow burst at its tip reads as a gun firing: white plug, drooping, sparkles not pows.
- TV inserts in portrait: put companion props (clock) ABOVE the TV, not beside it; aim the camera at y ~1.6 so the TV + clock both fit.
- "Instant result" beats on a screen need a cause in frame: a POV remote card in the lower foreground (0.75 m from the lens) + a burst per flip.
- Icons above a small prop in front of a seated character land on the face: offset bubbles sideways along -cam.right.

## Gotchas (from the stubborn short)
- Reuse: `studio/src/videos/stubborn` = city PLAZA (running track + finish arch + hinged finish tape, boxing ring, foam mat, LED screen,
  barriers, palms, glass towers), front-facing crowd rows (sfx.ts `fxCrowdF`), any-colour robots (neo.ts `col/acc`), and cast.ts `bot()`:
  a robot knocked onto its back about its heels and springing back up (story.ts `knockAt`).
- A person card can be leaned forward (sprinting) by setting `roll` on the Place that `person()` returns (it spins about the soles).
- Things that LAND on the floor (towel) must switch to a flat floor card; an upright billboard lying on the ground reads as a box/bag.
- Front-view toon arms are short and the head is huge: "punches" only read as arms out sideways; a copying robot reads best when both
  strike the same big pose (arms up). Keep reach y >= ~470 or the hands vanish behind the head.
- Portrait shots on a running track: lift the lens (~2.7 m) and look down so the two lanes separate vertically during an overtake.
- A long hole after an eleven_v3 [laughs] tag isn't caught by MAX_GAP (it sits between lines): squeeze silences > 0.4 s by RMS over the
  whole take. Alignment can be ~0.3 s early: cut words out by RMS dips, not by words.json times.

## Gotchas (from the arcade short)
- Reuse: `studio/src/videos/arcade` = SERVER ROOM (buildArcade: raised-floor tiles, 16 racks with blinking LED fronts, cable tray, ceiling strips)
  + six ARCADE CABINETS (side art, slanted panel, joystick/buttons, coin door, marquee; per-cabinet screen material swapped per frame from
  screens.ts pixel-art textures: tetris/pong-with-digits/frog/invaders/breakout/dungeon/prize key/alarm), hinged rack door, red alarm beacons with
  additive beams, afx.ts game icons + golden key + bubbles + siren, agent.ts robots with `hoodie` and spiral/heart/droop faces.
- Hook text and caption carry no game names (Tetris is a trademark); narration may say them. Keep hook lines `whiteSpace: nowrap` at ~4.1vh or a
  trailing emoji wraps onto its own line.
- Robot "playing" a cabinet: stand the card just LEFT of the cabinet front (x - 0.52, z + 0.78) and reach the near arm (ra ~84) right; a camera
  from the front-right sees face + screen. Anything held must sit at the hand point of the CURRENT arm pose (ra 150 -> canvas ~485,515).
- An end-of-row cabinet hides a robot standing behind the row from front cameras: shoot the rack aisle from the side wall.
- Additive alarm beams at head height wash faces pink; lift them above the heads and keep the red multiply overlay to the alarm beat only.
- The auditor flagged the classic 8x11 invader sprite as a small IP-likeness risk: draw your own alien shapes next time.
- 1035 frames at 2K: 6 chunks x ~10-14 min (jobs=1); re-rendering one chunk = delete its seg + .done and rerun final.sh.

## Gotchas (from the barge short)
- Reuse: `studio/src/videos/barge` has `makeBooster()` (lying/standing booster with an open 33-socket engine end), a roll-on barge with saddles,
  `makeTug()`, a many-wheeled transporter (wheels spin from distance), buildPort (turn basin + quay), buildLand (road + black hangar with an open
  door), buildBeach (pad seen across an inlet at sunset), and cast.ts `along(id, depth, lat, y)` + `popIcon()`.
- A long horizontal hero (56 m booster) never fits a portrait frame side-on: look along it at ~50 deg from ~95 m, or from high above along its axis.
- `cyl()` makes CLOSED cylinders: a decal disc inside a skirt is hidden by the skirt's cap; put it just below the cap.
- Far props at sunset (400 m) wash out in golden fog + backlight: fog x3 for that place, sun az ~55, narrower fov.
- Verifier reads: round pink puffs = cupcakes (draw slippers side-on with a sole and toe); a thin yellow crescent = boomerang (fat banana + stem).
- Shallow news day: a research agent with the full criteria found 2 qualifying stories in ~7 min; a more viral one (cat vs robotaxi) was 3.5 days old.

## Gotchas (from the degree short)
- Reuse: `studio/src/videos/degree` = GRADUATION stage on a campus (`buildCampus`), student ROOM with a desk + landscape monitor that faces the lens
  (screens.ts live canvas: course portal, essay with typos, professor video call, slider form), professor's OFFICE; toon hat "grad" + `glasses` + `bun`;
  robot `gown` / `grad` / `ant` (antenna that grows when it lies); dgfx.ts diploma, flying caps, cue card, halo, graduates seen from behind.
- Three characters across a portrait frame need x within +-0.85 m at 3.8 m (fov 55); a monitor with a character on each side: lens ~3.4 m from the desk.
- Empty floor in the lower third: two rows of heads from behind (card y 0.8, z 1.3-1.7, lens 3.4-4 m out) fill it under the TikTok UI.
- Tall portrait rooms: 4.3 m walls with lanterns/string lights instead of a 3 m ceiling (a flat grey ceiling fills the top third).
- Hook text: no bunting/props behind it; letterSpacing 0 + wordSpacing 0.12em at 3.85vh keeps words apart.
- Verifier reads: a pow star next to a head = a punch; a star on a rod's tip = a lit fuse; a bar chart in a dotted bubble = the nearest head's thought.
- A far-arm `le` bends the OPPOSITE way to `re`: to hold something at the chest use la 42 / le 80 and ra 42 / re -80.
- Several polling Bash calls in one message run in parallel: send one poll per message. 1026 frames at 2K: 6 chunks x ~6 min (jobs=1).
- A cast function that switches content at a mid-shot hard cut must flip on the SAME frame as the CAMS `cut` key: `at()` leads by 2 frames, so
  compare both as frame numbers and check the frame just before the cut (one empty frame slipped past the QA script).

## Gotchas (from the holo short)
- Reuse: `studio/src/videos/holo` = LIVING ROOM without a desk + a giant live PHONE (stand or desk) showing a toon caller, outfit parade + poof, smart glasses,
  eye roll, face cards. Works for any "what they see vs. what is real" story (video calls, filters, avatars).
- World ink vanishing for the first frames of a shot (then a thin line sweeping across) = the lens starts OUTSIDE a room: the back-face-culled front wall is
  invisible in the picture but not to the double-sided ink pass. Keep cameras inside, or build that room with `room(..., front = false)`.
- `bodyFront` adult: crown at design y ~198, head centre ~309, chin ~420, torso bottom ~664 (eyes ~1.3 m at MAN scale). Use these to place heads in screens/cards.
- Man + 0.84 m phone in portrait: man x -0.42, phone x 0.53, lens ~3.2 m out, fov 54. Anything closer crops one of them by the end of the push-in.
- A character entering during a close shot: slide it in from > 1 m to the side; popping at its mark reads as a glitch at the frame edge.
- A white ghost icon = a messenger logo to the verifier; never show an active camera button when the story says there is no camera.
- Topic: the most viral candidate often has ONE source at run time (22:00 UTC) (local TV). The 2-source rule stands: take the next one and log the runner-up.
- Room shorts at 2K: ~7.5 min per 176-frame chunk (6 chunks, jobs=1).

## Gotchas (from the beachcab short)
- Reuse: `studio/src/videos/beachcab` = sunny PROMENADE (pavers, dunes, sea, deco hotels, access road, path sign), `makeTaxi()` robotaxi with an
  LED FACE (`faceAt`: happy/shock/sad/love/wink...), `makeBike()`, `makeFence()` digital fence, arching-frond `palm()`. A vehicle with a face carries the
  story without extra cards: reuse it for any self-driving / robot-car day.
- A prop between the lens and the vehicle's face kills the gag: offset them sideways (~0.5 m each way at z) so the face stays visible.
- A person seen through a transparent windscreen card goes ghostly: glass opacity <= .07.
- Shot sun azimuth is relative to the AVERAGE view of the shot: a shot with two cameras facing different ways needs its own sunAz (check the hero's lit side).
- LED/brow "sad" = inner ends HIGH; inner ends low reads as angry.
- `pushK` on a tracking camera eats the side characters: 0.0006-0.0008 when people run at the frame edges.
- The runner-up logged the day before (1 source then) was the best story the next day: check SCRIPT.md of the previous run first.

## Gotchas (from the boil short)
- Reuse: `studio/src/videos/boil` = KITCHEN (buildKitchen) + a hob whose backguard is a live LED FACE PANEL with heat bars (world.ts drawPanel) + `makePot`/
  `posePot` (bubbles, foam, drips, tremble). Any "smart appliance" story can give the appliance a face on a panel instead of adding a robot card.
- A pot close-up from rim height shows only the outside: look down ~35 deg (lens ~0.6 m above the rim) so foam/bubbles inside read.
- Verifier reads: foam balls poking through a pot wall = sores/polka dots (hide outer balls until the foam is high); yellow lumpy foam = brain/cauliflower
  (smooth orange cap + drips); flat dash eyes = bored (draw blinks as closed arcs).
- A close push-in toward the hob flies the lens past the cook's card: skip her card while the camera is close (cam.pos.z test in cast.ts).
- SFX under a short spoken line ("Soup is...") masked it in whisper: keep loud beds 0.4 gain or start them after the word.
- Kitchen interior at 2K: ~8 min per 170-frame chunk (6 chunks, jobs=1).

## Gotchas (from the tether short)
- Reuse: `studio/src/videos/tether/zip3d.ts` = a winged delivery drone (lift rotors on booms, pusher, V-tail, LED eyes) + a POD on a TETHER (pod top in
  world space, faces the camera via podSpin, inked cylinder tether); story.ts `zipAt`/`lowerY` (drop from 62 m with a soft landing). Hexacopter + yard from delivery.
- A pow star where a pod touches down reads as an explosion; use a soft puff (cast.ts `poof`). A pump bottle reads as hand soap: `fxShampoo` (flip cap).
- pushK on the hook creeps 1 m toward a near character in 4 s (head fills the frame): 0.0008 when someone stands ~3 m from the lens.
- "Way up high" shots: start on the person at ground level, tilt up, tilt back down with the pod; add drifting cloud cards (fxCloud, soft) or the sky is empty.
- Static street wires cross sky shots of flying props: hide cables per shot (world.ts mesh.visible) when they cut through the hero.
- The research agent with the full criteria found the story in ~3 min. Yard + sky short at 2K: ~5.5 min per 170-frame chunk (6 chunks, jobs=1).

## Gotchas (from the rally short)
- Reuse: `studio/src/videos/rally` = indoor SPORTS HALL (buildHall: court along z with net at z 0, tiered stands, LED wall, light rigs) + scripted
  ball/shuttle flights (story.ts `Flight`/`shuttleAt`, cast.ts `shuttle()` orients the card along screen velocity + soft trail) + rackets in hands
  (rfx.ts `drawRacket`, toon `racket` opt, neo `racket`). Works for any human-vs-machine sport story (tennis, ping-pong, football robots).
- Props held overhead leave the 600x1000 card canvas (racket head clipped at the top/right): keep held props inside the canvas - overhead =
  hand at y ~260-300 with the prop leaning ~30-40 deg over the head; neo hand overhead: ra 130 / re 20.
- Side stands near a high wide camera put crowd-card arms into the frame corners: skip side cards closer than ~6.5 m or in front of the lens.
- Verifier reads: arcs beside a robot head = headphones (radar = a soft scan cone from the visor); hands up near the head with a prop over it =
  despair (one fist up); a thin dense string grid moires into a rainbow at stills scale (7x8 thick strings).

## Gotchas (from the wedding short)
- Reuse: `studio/src/videos/wedding` = the arcade SERVER ROOM dressed as a WEDDING (flower arch, aisle runner, bunting, cake table, cradle on rockers,
  test desk + live monitor `monTex` + a 3D chip that slides), robot outfits in agent.ts (`veil` + flower crown, `tux` + bow tie, `bouquet`, `scroll`,
  `envelope`, `bonnet` for a baby robot at scale ~.55) and wfx.ts (chat bubbles, heart, chip icon, red-X badge, poem page, envelope, pause badge,
  RSVP card). Works for any "AI agents did something human" story.
- A "the model was paused" beat: freeze the cast with story.ts `animT` (cast time held at the word) while the camera keeps creeping, plus a
  desaturation overlay; QA sees no frozen span and the freeze still reads.
- Screen-texture icons + fx badges over them double up (verifier: "misaligned double X"): draw neutral dots in the texture and let the fx pop on top.
- A drawn veil must be drawn BEFORE the legs/torso (behind the body), or it veils the torso.
- Quick 0.5-scale full previews take ~1 h on 2 CPUs (the 1080 buffer is still rendered): skip them, check stills, go straight to final.sh.
- The research agent found the story in ~7 min. Server room at 2K: ~12 min per 163-frame chunk (6 chunks, jobs=1).
