# KIKI SAFARI: Design Decisions

Addendum to `big-plush-character-treatment.md` and the KIKI SAFARI build prompt. Updated 2026-11-18.
Items marked **(owner)** were decided by the owner. Everything else is Claude's call, made because the owner said "the rest I'll leave to your judgment". Change anything here.

## 1. Changes from the build prompt (owner)
- The yellow Big Plush character **is Kikiwawa** ("Kiki").
- **Live Safari is worldwide and not tied to Big Dub for now.** Kikis spawn anywhere in the world, around players, the way location-based creature games work. Only the mechanic is shared. Following the originality rule in section 6 of the treatment, no names, art or terms are copied from any existing game.
- **What this replaces:** the festival-specific parts of the prompt, meaning the Four Quarters Farm map and staff-drawn zones and routes for one site.
- **What stays:**
  - The festival look and feel. Kiki is still the Big Dub mascot.
  - Event zones, as a general feature, so a festival can come back later as a special event.
- **Unchanged:**
  - Demo Safari and the AR encounter
  - server validation and offline pending throws
- **Changed:** the first milestone is now a complete Demo Safari AR catch on the owner's **iPhone** (see section 11).
- **Changed again, 2026-11-18 (owner):** the real world is the whole point. **Live Safari through the phone camera** is the main game. The live camera is the main screen, with Kikis, supply stops and Rune Circles pinned at their real GPS spots and a radar for what's around. The fictional campground is now only a practice mode: for when there's no location, and for players under the digital age of consent (section 6).
- **Gyms become Rune Circles (owner: "something mystical instead of gym").** See section 12.
- **Testing (owner):** one Rune Circle for now, at the owner's home. It's pinned on the phone at the first good GPS fix (or with "Move test Rune Circle here" in the tuning panel). The address is never looked up online or written into the project.

## 2. Character
- In KIKI SAFARI he is always called Kikiwawa or Kiki.
- Every variant must follow section 3 of the treatment:
  - egg-shaped body with a leaf crown
  - mirrored spiral eyes on cream discs
  - a big open grin
  - a matte plush finish (roughness about 0.4, metalness 0)
  - **no nose, never shiny, no clothing**
- Placeholder model: ported from the claw game's own `makeMascot()` (egg body, arms, feet, leaf fan, painted face and plush normal map), then tuned toward the official mascot art: a chubbier pear body, a bigger grin and bolder spirals, and a brighter leaf fan. It gets swapped for the official GLB when one is available.

## 3. The six variants
All six keep the yellow body (`#ffc928`) and the canon silhouette. Only the leaf crown, embroidery and glow change. Each variant is a data asset, so names, rarity, habitat and spawn weights can change without code. Demo Safari uses the same six on its fictional map.

| Variant | Rarity | What makes it different | Where and when it appears |
|---|---|---|---|
| Meadow Kiki | Common | the canon look | grass, parks and fields, in daytime |
| Pine Kiki | Common | darker, needle-like leaf crown | woods and forests |
| Sprout Kiki | Common | smaller, with a 3-leaf seedling crown | anywhere, most often in towns |
| Rainbow Kiki | Rare | rainbow-striped leaf tips | near water: rivers, lakes, coast |
| Moonbeam Kiki | Epic | UV-purple screen-blend glow, star-stitched seams | anywhere, at night (local sunset to sunrise) |
| Golden Spiral Kiki | Legendary | gold-thread spiral embroidered on the belly, gold leaf tips (matte thread, not metal) | anywhere, very rare, and more likely in Crew Hunts |

Rarity colors come from section 4 of the treatment.

## 4. Worldwide spawning (Live Safari)
- **The server makes the spawns.** It generates Kikis for each small map cell, about 70 m across, in time windows. Everyone nearby sees the same Kikis in the same places. Each spawn lasts 15–30 minutes.
- **Habitats:** each neighborhood-sized cell, about 1 km across, has a habitat that sets which variants are likely.
  - Version 1 rotates habitats every two weeks, which is the prompt's "rotating habitats". This works anywhere with no extra map data.
  - Later versions also use real land cover from the map: parks and fields favor Meadow, woods favor Pine, and water favors Rainbow.
- **Ranges:**
  - Within about 200 m, Kikis show in a Nearby list.
  - Within about 70 m, they appear on the map.
  - Within 40 m, the player can tap one to open the AR encounter. The player catches from where they stand, so they never have to step onto the exact spot.
- **Playable everywhere:** a minimum spawn density keeps rural and quiet areas playable, and a cap in busy areas keeps crowds from bunching up.
- **Supply stops:** placed at public landmarks from OpenStreetMap, such as public art, fountains, historic markers, libraries and park entrances. Where there are none, the server adds stops in public spaces. Each stop has a cooldown for each player.
- **Speed lock:** above about 30 km/h, no encounters or supply stops, with a "Looks like you're moving fast" notice.
- **GPS checks:** the server rejects a position that is less accurate than about 50 m, older than about 30 seconds, or an impossible jump from the last one.
- **Spawn safety:** spawns and supply stops avoid:
  - roads, railways, water and buildings, where map data shows them
  - schools and kindergartens, hospitals, cemeteries, places of worship, memorials, military sites, prisons and airports
  - every place on the opt-out list. Property owners and venues can ask to have a location removed, and staff can add exclusion zones anywhere.
- **Events:** staff can set up event zones and scheduled spawns anywhere in the world.
- **Crew Hunts:** scheduled at supply stops worldwide. Players in range join a shared timer kept by the server, and each one gets their own AR catch attempt. Golden Spiral is more likely here.
- **Field tasks and routes:** supply stops give out field tasks. Checkpoint routes are picked by staff at first; routes made by players come later.

## 5. Map
- **Live map:** OpenStreetMap-based vector map tiles, drawn by the game's own lightweight renderer and saved on the phone so the map keeps working with no signal. The map shows "© OpenStreetMap contributors", as the map data's license requires. GeoJSON is still used for the demo map and for event zones.
- **Map data (updated 2026-11-18):** the game downloads OpenStreetMap data itself, one 800 m area at a time, and draws streets, parks, water and buildings in its own sticker style. The same data places stops and Rune Circles, enforces the safety rules and sets habitats. It's cached on the phone for 14 days.
  - Development uses the free public Overpass API, with no key needed.
  - Launch uses a self-hosted extract on low-cost storage, so map costs don't grow with the number of players and the public service isn't overloaded.
- **Map view:** Camera is the main view (owner). A Map button flips to the street map, and the camera switches off there to save battery.
- **Map mood:** "sunny meadow" by day and "cosmic set" at night, by local time.
- **Demo map:** Demo Safari keeps its bundled fictional campground with invented names: Spiral Maze, Creek Footbridge, Sunny Meadow, Pine Hollow and Supply Tent. Kiki's home spawn is by the Spiral Maze.

## 6. Privacy, safety and age
- Location is used only while the game is open. There is no background tracking.
- The server uses an exact position only to check that one request, then keeps at most a coarse map cell. Players never see where other players are.
- Live Safari asks for age at name entry. Players under 13, or under the local age of digital consent (up to 16 in parts of the EU), get Demo Safari only until there is a parental-consent flow.
- At launch, a short reminder to watch your surroundings. With the speed lock, there are no encounters while driving.

## 7. Rune Stone and catch sequence
- **Rune Stone (owner):** the thrown item is a rune stone, not an orb. It's a smooth slate-indigo river stone with Kiki's spiral carved into both faces. The carving glows UV purple, with a UV-purple halo. It's deliberately nothing like a two-tone split ball.
- **Portal (owner):** when the stone hits Kiki, a UV-purple energy portal opens and sucks him in. In order:
  1. Hit sparkles.
  2. A swirling spiral portal opens behind Kiki, a dark void with UV-purple arms.
  3. Kiki stretches and spins as he's pulled in, with purple energy streaming inward.
  4. The portal seals into the stone.
  5. The stone drops to the ground.
- **Catch:** then follows the reveal in section 5 of the treatment.
  1. The stone wobbles, its spiral flaring at each knock: 1 time (Common), 2 (Rare), 3 (Epic and Legendary). Each wobble has a haptic knock.
  2. It bursts in purple energy, and the rarity label stamps in.
  3. Kiki drops in on a cosmic spiral background and does a random dance.
  4. The reward counts up.
  5. The player taps **Keep playing**. The screen never closes by itself.
- **Glow in daylight:** glows stay UV purple with a screen blend. A light purple tint goes under the screen blend so the halo doesn't wash out to lavender over a bright camera feed.
- **Breakout:** the portal blasts back open from the stone and Kiki hops back out, with "SO CLOSE!", a screen shake, the warning haptic and an occasional quiet "awww".
- **Miss:** the stone bounces off the ground and fizzles. No text.
- **Kiki never runs away mid-encounter.** The treatment says it's never punishing, always "almost!". A Live encounter ends only when its spawn window closes or the player walks out of range.
- **No spoilers:**
  - The timing ring shows only the target size.
  - A hit gets sparkles and a medium haptic, with no words.
  - Throw-quality words (Nice, Great, Excellent) and the spin bonus appear only in the count-up after a confirmed catch.
- **Live, offline:** a queued throw leaves the stone sealed, with "Pending: reveal when you're back in signal". The reveal plays when the server confirms. If the throw expires, the player sees "That one slipped away" and gets the stone back, because the server applies the stone use and the catch together or not at all.

## 8. Accounts and leaderboard
- **Demo:** no account. Everything is stored on the phone.
- **Live:** name entry works like the claw game: type a name, and rude names become "Plush Fan". Behind it is Supabase anonymous sign-in, so the server can still check rune stones and catches. No email or password.
- **Leaderboard:** not in version 1. When it's added, a Safari Log completion board gets its own board, following section 7 of the treatment: same name entry, rude-name filter, offline queue, and Today and All time tabs. Its data comes from the server-checked catches in Supabase.
- **Cross-game rewards ("Plush Pass"):** later, not version 1.

## 9. Look, sound and feel
- **UI:** sticker style, using the treatment's palette tokens. Lilita One and Baloo 2 fonts ship with the app (both are open-licensed). Glows are always UV purple with a screen blend.
- **Kiki in AR:** uses the treatment's idles and five celebration dances, picked at random.
- **Audio:** short chiptune blips. The "yay" and "awww" clips are quiet and play about half the time.
- **Haptics:** the treatment's seven-pattern vocabulary, native on Android and iPhone. Every haptic has a matching visual.
- **Accessibility:**
  - Reduced motion: no screen shake, no spins, shorter wobbles.
  - Sound can be turned off.
  - Aim assist and tap-to-throw are always available.
- **One-handed portrait play:** the player flicks from the bottom center of the screen.
- **Tone:** everyone-friendly, no drug references, no real-money purchases.

## 10. Logo and assets
- **Logo (owner):** KIKI SAFARI gets a logo in the same style as the BIG PLUSH logo:
  - puffy bubble letters, with "KiKi" in yellow and "SAFARI" in sky blue
  - a thin white rim inside one thick navy sticker outline
  - leaves tucked behind the letters, the yellow spiral sun with sparkle ticks
  - Kiki waving on the left
  - spiral dots on both i's, mirrored like his eyes

  The source is `tools/logo/` and the output is `docs/brand/kiki-safari-logo.png`. The font is Fredoka, which is open-licensed.
- **From the live claw game** (big-plush.netlify.app): `mascot.webp`, `meadow.webp`, `win.mp3` ("yay") and `slip.mp3` ("awww") are in the project. The app icon is made from the mascot art.
- **Still wanted:** a GLB export of `makeMascot()`, and `icon-only.png` / `splash.png` if they differ from what's here.

## 11. Test devices and builds (owner)
- The owner tests on an **iPhone** and develops on **Windows**, with no Mac. The first milestone is a complete Demo Safari AR catch on that iPhone. Android stays a supported target. It's built and tested whenever an ARCore phone is available.
- **iPhone builds without a Mac.** Apple's final build and signing step needs Xcode, which runs only on a Mac, so iPhone builds run on a Mac in the cloud.
  - The project lives in a private Git repository. Unity Build Automation, Unity's own cloud build service, builds it on a Mac and charges per build minute. The app then installs on the iPhone through TestFlight.
  - This needs the Apple Developer Program ($99 a year), which an App Store release needs anyway. Enrolling can take a day or two, so it's worth starting early.
  - Signing can all be set up from Windows: OpenSSL makes the certificate request and the .p12 file, and everything else happens on Apple's developer website.
  - Getting a code change onto the iPhone takes about an hour: the cloud build, then TestFlight processing.
- **Keeping iPhone round trips rare:**
  - Day-to-day work runs in the Unity editor with AR Foundation's XR Simulation.
  - A hidden tuning panel on the phone changes throw strength, timing-ring speed, aim assist and catch odds live, without a rebuild.
  - Optional: a used ARCore Android phone, around $100, installs over USB from Windows in a few minutes. That makes tuning the feel of the throw much faster.
- **Occlusion:** iPhones with LiDAR (Pro models from the 12 Pro on) get full depth occlusion, so real objects can hide Kiki. Other ARKit iPhones get people occlusion (A12 chip and newer) or none. The game checks this at runtime and falls back gracefully.
- **Automated tests** run in the Unity editor on Windows with XR Simulation, so no phone is needed for them.

## 12. Rune Circles (owner: mystical, instead of gyms)
- **What they are:** rings of seven carved standing stones with Kiki's spiral glowing UV purple on each, a low dais, a swirling portal above, a ring of UV light on the ground, and a column of light rising from the portal so you can spot one from down the street. Each has a **Keeper Kiki** standing on the dais.
- **Spiral Rite (Claude's call):** the challenge. The circle's spiral rune pulses to a slow beat (84 BPM, 16 beats). A ring of light closes on it each beat, and the player taps as it lands.
  - Scoring: Perfect is within 75 ms and Good within 160 ms. Attunement runs from 0 to 100, with a small bonus for streaks.
  - Out-attune the Keeper and your Kiki takes the circle. It gathers 20 Sprouts every half hour, up to 12 hours, to collect on your next visit.
  - Wild Keepers' attunement: 55 (Common), 65 (Rare), 75 (Epic), 85 (Legendary). No fighting and no teams.
- **Portal Surges (Claude's call):** every 2 hours, for 15 minutes, a circle's portal opens wide and rarer Kikis pour out around it for everyone nearby. This is the Crew Hunts idea from section 4, held at Rune Circles; Golden Spiral is likelier.
- **A wanderer:** one Kiki always hangs around each circle (a new one every 15-minute spawn window).
- **Placement (Claude's call):** at real landmarks from OpenStreetMap.
  - Priority: historic sites and parks over 5,000 m² first; then public art and fountains; then museums, galleries, theatres, arts centres, town halls, libraries, viewpoints and attractions.
  - Up to three circles per 800 m area, at least 250 m apart. Other landmarks become supply stops, at least 70 m apart.
  - Every 250 m square gets a stop, and every area gets a circle (in green space when there is some), so it works everywhere.
  - Everything follows the safety rules in section 4.
  - The home test circle stays until it's switched off in the tuning panel.
  - Until a server holds Keepers, a captured circle is remembered on the player's phone.

## 13. Phase 1: the Pokémon GO play loop (owner: "lets tackle phase 1")

The owner asked for the game to play more like Pokémon GO; `docs/ROADMAP.md` lists the objectives. Same loop and
depth, with KIKI SAFARI's own creatures, names and look. Built in the web version first, since that's the test build.

- **The map is home.** This reverses the camera-first call in section 12: you walk around the street map as your
  explorer, and Kikis pop up on it. The camera is used for AR catches, with an AR on/off switch (off shows a meadow
  stand-in). The camera view for looking around is still one tap away.
- **Your explorer:** four starter outfits and five skin tones, made at the start. Ranger Rue (placeholder) is the guide.
- **Every Kiki is one of a kind:** level, three hidden stats (Cuddle, Bounce, Zest, 0 to 15), size (XS and XL are rare)
  and Plush Power. Wild Kikis are up to your explorer level (max 30), and the same spawn always has the same stats.
- **Items:** Rune Stone, Moon Stone (level 5), Star Stone (level 10), Honey Leaf (level 2: easier catch), Sun Seed (level 6:
  double Fluff). Bag of 250, collection of 200.
- **Catching:** the ring's colour shows the odds (green, yellow, orange, red). Higher-level Kikis are harder. A Kiki
  that breaks out can run away (10 to 15%); starters can't.
- **Growth:** Sprouts plus that family's Fluff power a Kiki up (up to your level + 2). 25 Fluff evolves a common:
  Meadow → Grand Meadow, Pine → Elder Pine, Sprout → Bloom (new art: fuller crowns, embroidered tummy spirals, a flower).
  Sending a Kiki home gives 1 Fluff; favourites can't be sent.
- **Explorer level:** 1,000 XP for level 2, 3,000 for 3, 6,000 for 4, 10,000 for 5 and so on, up to 40. Level-ups give
  items. Daily first catch and first stop give bonus XP, with a big bonus on day 7 in a row.
- **Spawns you catch or scare off stay gone** for you (they used to come back after reloading).
- **Saves from before Phase 1 carry over:** each earlier catch becomes its own Kiki, stones and Sprouts are kept, and
  the player just makes an explorer (no starter).

## 14. Phase 2: a world worth exploring (owner: "move onto phase 2")

- **Roster:** 48 Kikis, all Kikis (same body, face and spiral eyes) with their own body colour, crown and tummy
  embroidery. Families of two or three stages; evolving a stage 2 into stage 3 costs 50 Fluff. Data in
  `web/js/species.js`; names are placeholders.
- **Elements:** Leaf, Water, Ember, Spark, Stone, Moon. A balanced wheel: each is strong against two (×1.6 in battle)
  and weak to two. Leaf beats Water and Stone, Water beats Ember and Spark, Ember beats Leaf and Moon, Spark beats Moon
  and Leaf, Stone beats Spark and Ember, Moon beats Stone and Water.
- **Weather** from Open-Meteo (free, no key). Only a rough position (rounded to about 10 km) is sent, every 10 minutes
  while playing. Each weather boosts two elements: boosted Kikis spawn 2.5× as often, are 3 levels higher and give
  25% more Sprouts. Rain and snow fall on the map.
- **Eggs:** 30% of stop spins give an egg (bag of 9). 2 km eggs are common, 5 km sometimes, 10 km rarely. The Warm Nest
  never wears out; a Cozy Nest (3 eggs) comes every 3 levels. Walking only counts while the game is open (web limit).
- **Buddy:** walks behind your explorer on the map and finds a Fluff every 1 km (common), 3 km (rare) or 5 km.
- **Sparkle Kikis:** 1 in 450, decided by the spawn so it's the same each time. Alternate colours and twinkles.
- **Tasks:** a stop gives a task (up to 3 at a time, one per stop per day). Finishing a task on 7 different days fills
  the stamp card for a rare Kiki. The story "The Spiral Mystery" has 5 chapters, ending with the Golden Spiral Kiki.
- **Medals:** bronze, silver and gold for catches, walking, stops, the Safari Log, Excellent throws, evolving,
  hatching, Sparkles, buddy walks, tasks, and each element.
- **Events** follow a calendar every phone works out the same way: element weekends (2× Sprouts), a Kiki Parade on
  Wednesdays 6 to 8 pm (2× XP), Kiki Day on the first Saturday of the month 2 to 5 pm (3× XP, Sparkles 25× as likely),
  and Full Moon nights. Portal Surge Kikis follow the event.

## 15. Phase 3: battles (owner: "when complete phase 3")

- **Battles** are real time: tap for your quick move (it builds energy), tap the round button for the charged move
  when it's full, swipe sideways to dodge. The other side attacks on a timer and shows a red "!" before its charged
  move; dodging cuts that hit to a quarter. Each element has a quick and a charged move (Leaf Flick / Petal Storm,
  Splash / Bubble Burst, Ember Puff / Flare Spin, Zap / Thunder Hug, Pebble Pop / Rock Roll, Moon Glimmer / Dream
  Spiral). Stats come from the species plus the hidden stats: Zest is attack, Bounce defence, Cuddle HP.
- **Damage stays** after a battle. Herb Salves, Super Salves and Revival Dew (all placeholders) heal; they
  come from supply stops and level-ups from level 5.
- **Rune Circles:** today's wild Keepers (1 to 3, around your level, the same on every phone). Beat them with up to
  3 Kikis and one of yours keeps the circle in your faction's colour, gathering Sprouts until you call it home. A
  keeping Kiki can't battle or be sent home. The Spiral Rite is now a daily attunement: attunement × 3 Sprouts, once
  per circle per day.
- **Factions** at level 5 (placeholders): Dusk Weavers (purple), Tide Keepers (teal), Bloom Wardens (coral). Cosmetic
  for now; they matter more once circles are shared online (Phase 4).
- **Raids:** during a Portal Surge every circle has a boss (40% one-star rare, 40% three-star epic, 20% five-star
  legendary). Up to 6 Kikis, 3 minutes. One free raid a day, then a Portal Key (one per level-up from level 5, and from
  tasks). Win for items and XP, then catch the boss with 6 to 8 Raid Stones (2 more if your Kiki keeps that circle).
  Difficulty was tuned by simulation: one-star takes three level-20 Kikis about 40 seconds; five-star needs six and
  good dodging.
- Raids are solo in the web version. Co-op raids, shared circles and other players need the Phase 4 server.

## 16. Kikis are creatures, not plushies (owner)

"Lets strip out this idea that they are plushies, they are little creatures not stuffed animals." Kikis keep Kiki's
look (round body, spiral eyes, crowns) but have smooth skin: no seams, stitches or fabric texture. Tummy patterns and
Moonbeam's stars are natural markings, not embroidery. The healing items are now Herb Salve, Super Salve and Revival Dew
(they were Stitch Kits and Revive Pillows; saves carry over). "Plush Power" is just "Power". Kiki's origin as the Big
Plush mascot is unchanged; this is about how the game presents them.

## 17. Phase 4: online (owner: "lets move to 4 & 5", "supa base is fine i have an account")

- **Server:** the owner's Supabase project. Players sign in anonymously (no email, password or real name). The tables
  can't be read or written directly (row-level security with no policies); every action is a server function in
  `supabase/schema.sql` that checks who's asking. The game's publishable key is in `web/js/online.js`, which is fine:
  it's meant to be public. Secret keys are never in the game.
- **Anti-cheat:** each player is rate-limited (150 calls a minute). Positions sent for trades, raids and circles are
  checked for impossible speed (over 300 km/h). Kikis sent to the server are checked against the real species list,
  level and stat limits. Coins are paid only by the server when you're online.
- **Moving phones:** a one-time 8-letter moving code (Settings ▸ Online account), stored only as a hash, valid for 15
  minutes.
- **Shared circles:** up to 6 keepers of one faction. Another faction battles all of them (played by the game) to clear
  the circle. Keepers earn coins: 1 per 10 minutes, up to 50 a day, paid when they come home or are beaten.
- **Co-op raids:** same circle, same Surge. Boss HP × (1 + 0.6 for each extra player); damage adds up live every 2 s.
- **Friends:** codes, one gift a day per friend (gifts come from supply stops, 1 in 4 spins), friendship levels from
  days as friends: Friends (1), Good (7), Great (30), Best (90).
- **Trading:** both players within 100 m, a 4-digit code, both confirm. 100 Sprouts each.
- **Leagues:** Sprout (Power ≤ 500), Bloom (≤ 1500) and Open; you battle other players' saved teams, not live players,
  so nobody has to be online at once.
- **Push:** Netlify Functions with Netlify Blobs, so there's nothing to set up (the keys are made on first use). It asks
  Supabase who the player is with their own sign-in, so it needs no Supabase secrets. On iPhone, notifications only
  work from the Home Screen app (iOS 16.4+).

## 18. Phase 5: polish

- **Music:** original chiptune, generated in the browser from short composed patterns (no audio files, nothing
  licensed). Title (dreamy), map (bouncy), catch (playful), battle and raid (driving). Settings ▸ Music turns it off
  separately from sound effects. It goes quiet when the app is in the background.
- **Coins:** earned only by playing (keeping circles, medals: 10 / 25 / 50 for bronze / silver / gold). No real money.
  Bag and Kiki room go up to 500 each.
- **Battery saver:** 1× pixels and 30 frames a second on the map; catches and battles stay smooth.
- **Units:** km or miles for distances on screen. Egg names stay "2 km / 5 km / 10 km" (they're names).
- **Privacy page** (Settings ▸ Privacy) lists what stays on the phone, what goes online and to which service.
- **Street map reliability:** map data comes from public Overpass servers, which get busy. The game tries
  overpass-api.de, then overpass.private.coffee, then overpass.kumi.systems, gives each 40 seconds, and remembers the one
  that answered. Error replies ("query timed out") are never saved on the phone. Settings ▸ Testing tools shows the
  last map problem and has "Try the map again now". For a big launch, the game should use its own map server.

## 19. Rare Kikis use names from the Big Plush game (owner)

"I have all the dumb names for the kikiwas from the big plush game ... just use some of those for the rare ones."
Sixteen of the 19 rare Kikis take a name from Big Plush's roster, matched to how they look. Their ids don't change, so
saves, trades and the server are unaffected. Lil Plush, Big Plush and Golden Ticket weren't used (the first two are
plush names; Golden Spiral is already the golden one).

| Kiki (id) | Name | Why |
|---|---|---|
| grand-meadow | High Meadow Mae | meadow |
| elder-pine | Hemlock Holly | a frosty conifer |
| oak | Hilltop Hank | big woodland Kiki |
| bloom | Sanctuary Sadie | pink, like Sadie |
| rainbow | Rainbow Bridget | rainbow |
| brook | Swimmin' Hole Sid | water, blue like Sid |
| campfire | Fire Circle Fred | campfire |
| glowcap | Fungi Phil | mushroom cap |
| boulder | Stone Circle Steve | stone |
| geode | Fairy Cairn Fern | stones, purple like Fern |
| starry | Portal Wookie | starry, like Wookie's galaxy pattern |
| nightwing | Lucid Wizard | the wise night owl |
| lantern | Disco Den Dottie | lights |
| frizz | Clown Town Coco | the big hairdo |
| volt | Ridge Road Rider | runs laps |
| sandcastle | Labyrinth Lou | castle builder |

Lotus, Frosty and Blaze Kiki keep their names (no name left that fit). Rainbow and Geode Fluff keep their short names.
The Unity project still has the old names.

## 20. No aiming circle; Kikis stand on the floor (owner)

- "The big circle for aiming covers the Kiki ... I just want it gone." The shrinking timing circle over Kiki is gone.
  Nice / Great / Excellent now come from accuracy: how close to Kiki's middle the flicked stone was heading (dead
  centre is Excellent). "Tap to throw" always lands but earns no bonus. How hard the catch is shows as a coloured dot
  on the name card.
- "Make sure Kikis are on surfaces and not floating around in a room." iPhone's browser can't detect real floors or
  tables (Safari has no WebXR), so the game assumes the floor is about phone-height below you. Kiki now appears closer
  (1 to 2.2 m, so it fits in a room), with a darker shadow, and you can tap the floor or a table top to make Kiki hop
  there: its feet land exactly where you tapped. Real surface detection would need the native (Unity, ARKit) app.

## 21. Explorers are festival-goers (owner)

"The avatars look stupid ... allow them to customize their colors", then "they have to look like wooks and festival
goers, for EDM festivals." The explorer is rebuilt as a chibi festival-goer: big head and shiny eyes, brows, ears, and
a full look the player picks in Change look (or when making their explorer), with a live 3D preview to spin:

- Skin (8 tones), eyes (6 colours).
- Hair: Short, Bob, Long, Ponytail, Space buns, Curly, Spiky, Buzz, Dreads, Mohawk, Braids, in 12 colours.
- Hat: none, bucket hat, trucker cap, beanie, cowboy hat, flower crown, bandana, ranger hat, in any colour.
- Shades: none, round, hearts, shutter shades, LED shades (colour-cycling).
- Top and bottoms: plain, tie-dye, rainbow, galaxy, checker, stripes, spots or daisies, in any colour; shorts or flowy
  pants. Shoes in any colour.
- Bag: backpack, hydration pack, fanny pack or none. Extras: kandi bracelets, LED gloves, a totem with a Kiki on top.
- Festival looks to start from: Wook, Raver, Bass Head, Flower Child. Old saves' outfits become these four.

The whole look is saved with the explorer, shown on the map and in menus, and sent with the online profile so friends
see it (the server stores the avatar as-is; older versions of the game still read its outfit and skin).

## 22. Street map data from OpenFreeMap tiles

The public Overpass servers stopped answering reliably (the main one refused connections; the mirrors timed out even on
tiny requests), so the map was stuck on "Loading the map…" / "Map servers are busy". The map now comes from
**OpenFreeMap** (tiles.openfreemap.org): free OpenStreetMap vector tiles on a CDN, no key or account, made for apps.

- `web/js/tiles.js` reads zoom-14 tiles (about 2 km square) with a small built-in vector-tile decoder and turns the
  OpenMapTiles layers into the same OpenStreetMap-style tags the game already understood (roads, paths, railways,
  water, rivers, woods, grass, parks, buildings, no-go places such as schools and hospitals, and landmarks: artwork,
  museums, galleries, theatres, libraries, fountains, monuments). Parks get their names from park labels.
- Tiles are kept on the phone for 30 days. Overpass is still tried if the tiles can't be had.
- Buildings arrive with real heights, but the map keeps them low (up to about the explorer's height) so towers never
  hide the streets; merged building blocks keep their courtyards, lakes keep their islands.
- The map credit reads "OpenFreeMap © OpenMapTiles © OpenStreetMap", as OpenFreeMap asks.
- Landmark ids changed with the new source, so Rune Circles and stops sit in new spots (and anything kept at an old
  circle is effectively retired).

## 23. Kikis on streets, more of them, and visitors (owner)

"Make sure Kikis are placed on streets. I can't wander into someone's back yard. Also make them more densely packed …
more random encounters."

- **On streets:** every wild Kiki moves to the nearest footpath, or the pavement beside the nearest street (within
  50 m), unless it's already in a public park. Driveways and car parks (service roads) don't count, so Kikis aren't
  put on someone's drive. The usual safety rules still apply after the move (not in the road itself, not by schools,
  hospitals, water…). Where nothing's mapped yet, spots stay as they were.
- **Denser:** the spawn grid is 55 m (was 70 m) with a 60% chance (was 45%): about 2 to 2.5 times as many Kikis.
  On a real Denver street that's about 40 within 200 m.
- **Visitors:** every 5 minutes a new Kiki turns up within reach (on the street if there's one close enough, otherwise
  right by you, which at home is your own garden), so there's always something to catch without walking anywhere.

## 24. Title screen: one Settings button, portal light, a fuller foreground (owner)

- Sound, Music and Motion became one **⚙ Settings** button on the title screen; it opens the same Settings as in
  the game (name, sound, music, motion, AR, battery saver, units, account, privacy). Panels, pop-ups and messages now
  sit above every screen, so they work on the title screen too.
- The portal lights the scene from behind: a purple rim light, a slowly turning glow with light rays (painted into one
  image so it stays light on phones), a pool of light on the forest floor (purple near the portal, dark green towards
  you), low drifting mist and rising magic dust.
- The clearing is carpeted with grass (one instanced mesh of simple blades), with wildflowers and glowing mushrooms
  down both sides and big leaves in the bottom corners; Kiki's spot stays clear.

## 25. Premium 3D, part 1: real foliage and film lighting (owner)

"The trees look dumb and fake … add leaves, make it look a bit more real … elevate all elements of the game that
exist in 3D … premium … that extra layer of care and dialing in."

- `web/js/foliage.js`: tapered, knobbly trunks with a painted bark texture (also its bump map), root flares, forked
  branches and twigs, and thousands of individual leaves (a folded leaf shape, one instanced mesh per tree, each leaf
  its own green, lighter on top and outside where the light reaches). Ferns have real fronds (paired leaflets along a
  curving stem); bushes are clusters of leaves with flowers. The title screen's trees, canopy, bushes and ferns use it,
  with the foliage kept off the portal and Kiki. Leaves and grass use matte shading to stay light on phones.
- `web/js/lux.js`: every renderer uses film-style tone mapping (Khronos PBR Neutral: highlights roll off, brand
  colours stay true) and a soft light environment (a sky gradient and studio softboxes, made in code) for gentle
  reflections and sheen on Kikis, stones, circles and props: day light for the map, catches, menus and stages, purple
  "cosmic" light on the title screen. Kiki skin is a touch more satin.

## 26. Premium 3D, part 2: meadow, arena, map (owner)

- `web/js/meadow.js`: a meadow to stand in, used for battles and for catches without the camera: a sky dome with
  soft clouds and a sun (a moon and stars at night), a lit ground with painted grass, a carpet of real grass blades and
  wildflowers (instanced) that leaves the Kikis' spots clear, a ring of real trees and leafy bushes in the distance,
  and fireflies at night. Moods: day, night, and a purple portal clearing for raids.
- Battles stand each side on a carved stone dais (bevelled stone with a bump map, a glowing inlaid ring that breathes)
  instead of flat discs.
- Map: building walls are darker at the foot (a soft contact shadow) and lit by direction, each building a slightly
  different shade, with a lighter rim along the roof edge. Parks and woods get stylised, faceted board-game trees
  (round trees in parks, pines mixed into woods; all instanced), kept clear of roads, buildings, water, and 16 m around
  Rune Circles and supply stops so they never hide them.

## 27. Portal, Kiki arms, beards, bald, house flicker (owner)

- **Portal** (owner: "I hate the hard black edge … a high end swirling portal animation that distorts the Kiki like
  when people get sucked into Jumanji"): the portal is one swirling vortex shader: spiral arms winding inwards and
  turning, pink streaks, a cyan sheen, a deep violet eye with a bright pinpoint, edges fading to nothing (no dark disc,
  no rim). When a stone hits, the Kiki is twisted into it on the graphics card (`vortexify` in art.js): round the line
  from the camera through the portal it swirls like water down a drain (inner parts faster), its edges smear into
  spiral arms, and it shrinks into the eye.
- **Kiki arms** (owner: "when the Kiki waves their arm comes off at the seam"): arms have a rounded shoulder buried in
  the body, set a little further in, so they never open up at the seam.
- **Explorers:** the Wook's totem lost its flag (owner); the totem is the pole with a little Kiki on top. New Beard
  choice (stubble, beard, big beard, mustache, in the hair colour); the Wook has a big beard. New Bald hairstyle.
- **Map houses flickering** (owner: "the houses have a trembling element"): overlapping faces fought on phones. Walls
  are now two non-overlapping bands (wall, then a lighter top edge); building outlines hidden behind their parts and
  floating upper parts are skipped; each footprint is pulled in 15 cm so neighbours never share a wall plane; each
  roof sits at its own height.

## 28. Pro anime 3D explorers

Owner: "the avatars have to look slightly anime … the whole look of them anatomically is crude and cheesy"; chose
"Pro anime 3D characters"; "make them believable", "don't overdo stereotypes", "one size fits all but accurate rave
references", "modern EDM festivals", "customize hair, facial hair, clothes colour, a few clothing options, hats and
sunglasses, anime adventure-hero style".

- **Made with Magnific** (project "KIKI SAFARI explorer"): one anime concept (short neat black hair, white chunky
  trainers, a black hydration pack), three outfits on it: oversized tee and cargo shorts, open windbreaker over a
  white tee with joggers, tank top and wide cargos. Each: a 2x2 view sheet, image-to-3D (Meshy 7.1), auto-rig
  (Meshy), and the Casual Walk clip from Meshy's library. The catalog idles stretched, dabbed or held an arm out, so
  standing still is posed in code (arms relaxed, breathing, a look around now and then) and cross-fades with the walk.
- **Recolouring:** the outfits were generated with key colours (bright green tops, royal blue bottoms). A shader on the
  cel-shaded material repaints those hues, the skin and the short base hair to the chosen colours, keeping every
  painted fold and shadow. The head is found from the skin weights, so the eyes stay as painted.
- **Hairstyles:** six more were generated as hair on a red mannequin head (spiky, long layered, space buns, curly,
  locs, undercut); the build script cuts the red away, greys the texture so the game can tint it, and records the
  mannequin's face so each piece is fitted onto the head bone. Bald hides the base hair and puts a smooth scalp on.
- **Beards** are painted onto the face along the jaw (stubble, beard, mustache); a big beard adds a soft shape under
  the chin. **Hats** (bucket, trucker, beanie, cowboy, flower crown, bandana, ranger) and **shades** (round, hearts,
  shutter, LED) are built in code and sized to the head and hair where they sit; hair inside a hat's crown is hidden.
- Everything gets ink outlines of a fixed screen width (smoothed normals, so they never crack at seams).
- **Files:** web/assets/explorers/ (three bodies ~850 KB each, hair ~160 KB each, meshopt-compressed, 1024 px
  textures). Your own outfit and hairstyle load first; the rest load in the background. They are not pre-cached by
  the service worker (too big for the install); each is kept in its own cache ("kiki-models-1") once loaded. Until
  they load (or if they cannot), the older chibi explorer is drawn. tools/build-explorers.mjs rebuilds them.
- The look picker now offers: festival looks, outfit, top and bottoms colours, skin, hairstyle and colour, facial
  hair, hat and colour, shades and colour. Saved looks from before keep their colours and get the nearest outfit and
  hairstyle; friends on older versions still decode.

## 29. A more mystical supply stop (owner)

Owner: "make the circle supply stop screen look cooler and more mystical". The stop screen is now a night sky (a
slowly turning nebula, twinkling motes) with the stop as a rune medallion: an engraved stone ring of glowing runes
and an inner ring turning the other way, runes shimmering one after another, a gold eight-point star, motes of light
orbiting the floating rune stone, and a soft violet aura. Spinning it rolls a flash of light outwards; it glows a
moment, then rests (dim and slow) while it restocks. All CSS and inline SVG, no images; still for reduced motion.

## 30. Explorers, round 2: basic wear, male and female, real bald, everyday shades (owner)

Owner: "the avatars aren't customizable enough. The bald option looks especially bad. Let's do some basic wear like
short sleeve and long sleeve t-shirt, jeans, shorts, skirt. Male and female, basic sunglass options, nothing too wild."

- **Ten bodies** (Magnific: concept, 4-view sheet, image-to-3D with Tripo 3.1, Meshy auto-rig, Casual Walk): male
  and female, each in a short- or long-sleeve tee with jeans or shorts, plus a skirt for the female body; all with
  white trainers. Tees are generated bright green and bottoms royal blue, so any colour can be painted on (denim
  shades first in the bottoms palette). The festival outfits of round 1 are retired; old saves get the nearest body.
- **Bald is the real head now:** the bodies were generated bald, so every hairstyle is a separate piece and "Bald"
  is simply the head as made. Hairstyles: Bald, Buzz cut (painted over the scalp to a hairline), Short, Spiky,
  Undercut, Bob, Long, Ponytail, Space buns, Curly, Locs. Eyebrows take the hair colour.
- **Sunglasses** are everyday shapes built in code: aviators (thin metal, double bridge), classic (thick
  wayfarer-style), round, a sport wrap, cat-eye; any frame colour (black, tortoise, gold, silver, white, red, navy)
  and lens tint (smoke, brown, green, blue mirror, rose, amber).
- Some auto-rigs give the head bone a turned rest pose; hair, hats and shades sit in an upright frame at the head,
  so they line up on every body.
- Files are ~450 KB per body and ~150 KB per hairstyle. Your own body and hairstyle load first; the look picker loads
  your body's outfits and the hairstyles in the background, and shows "Loading…" if you pick one that is not in yet.
  A friend's look loads when their picture is first drawn.

## 31. Real beards; hair that always covers (owner)

Owner: "the beards suck. Make sure hair and beards cover correctly."

- **3D beards grown from the face:** a beard is now a shell built from the head's own surface (every face triangle
  in the beard's area, pushed out along its normal, thickest in the middle and tapering to nothing at the edge),
  skinned to the same bones, so it sits flush on the jaw of every body and moves with the head. Its outline is cut
  per pixel from a smooth shape (not along the mesh's triangles), it has fine downward strands, and the same shape is
  painted on the skin beneath so the edges blend. Styles: stubble (painted only), short beard, full beard (hangs a
  little below the chin), mustache, goatee. Beards run up the sideburns in front of the ears to meet the hair.
- **Hair covers:** under every hairstyle the scalp is painted in the hair colour, down to the hairline at the ears and
  nape (a little higher at the forehead, which the hair covers itself), so no bald patch shows through gaps between
  locks. Undercut sides read as shaved hair. Locs have no outline (it showed through their gaps).

## 32. Beards, take 3: generated anime beards fitted to each face (owner)

Owner: "you have done a very very shitty and lazy job. This looks ridiculous" (the shell beards of section 31 were
flat shapes that did not match the hand-detailed anime hair). Beards are now made the same way as the hairstyles:
generated anime 3D pieces (short beard, full beard, mustache, goatee) on the red mannequin head. The packer measures,
for every vertex of a beard, how far it stands off the mannequin's skin along a line from a point inside the head at
mouth height (stored as the _OFFSET attribute). In the game the beard is placed like the hair, then each vertex is
moved to that same distance off our own head's skin along its line (a map of the head and neck seen from that point),
so it hugs every jaw (male and female, every body) without sinking into the face or floating off it. Per-style size
is set about the mouth point. Stubble stays painted on.

## 33. The opening plays once (owner)

Owner: "figure out why the opening video sequence restarts and plays again every time I open the app. It should play
through once." Two causes: the title scene always started from the beginning (portal opening, Kiki flying out), and
the auto-update reloaded the page at the first "quiet" moment, which included the title screen, so with a new
version waiting the opening started over a second or two in. Now the opening plays the first time only (remembered
on the phone); after that the title opens with the portal open and Kiki already in the clearing. And an update never
reloads the page while the opening is playing.

## 34. No face or scalp paint; more hairstyles; a baseball cap (owner)

Owner: "no scalp or face paint, it looks dumb"; "not a buzz cut, just no hair at all"; "add a baseball cap";
"short shoulder length with bangs, long hair, long hair with bangs, a ponytail and pigtails for female options".

- Nothing is painted on the face or scalp any more (no colour under hairstyles, no painted buzz cut or stubble, no
  brow tint). Bald is the head with no hair. Stubble and the buzz cut are retired (saved looks become no beard and
  bald).
- Hair pieces are fitted to each head: any part that dips into the skull (where a head is fuller than the mannequin
  it was made on) is pushed back out over it, so the head never pokes through. Hair is two-sided, so a parting shows
  hair. Per-body seats for the styles first made on the male head. The ponytail and space buns were regenerated to
  cover the whole back of the head.
- Each body has its own hair list. Female: shoulder-length with bangs, bob, long, long with bangs, ponytail,
  pigtails, space buns, curly, locs, bald. Male: bald, short, spiky, undercut, long, ponytail, curly, locs.
- Baseball cap: a generated six-panel cap (any colour), seated on the head; hair above its rim is pressed in under
  it, so hair shows below the rim like a real cap, and a ponytail comes out the back.

## 35. AR objects stay put (owner)

Owner: "the AR objects won't stay in place when I turn my camera on, they keep drifting off to the left or right."
Two causes. iPhone: the alignment with north was pulled towards the live compass on every sensor event (60 a
second); the compass wanders (more so with the camera running), so everything placed in the world slid sideways with
it. Android: once the compass-based orientation event was seen, the view ran on it alone, and that one swings with
magnetic noise. Now the view always follows the gyroscope-only orientation (steady), and the compass is used just to
line its zero up with north: an average over about half a second with the phone upright, at start and when the
camera turns on, then held still. A phone with no gyroscope-only orientation falls back to the compass one. A
simulated test (phone held still, compass wandering ±25°) moved objects ~25° (iPhone) and ~32° (Android) before;
now 0°, and still within ~1° of north.

## 36. AR: locked to the camera picture (owner)

Owner: "no drifting at all". A phone's gyroscope always wanders slowly, and the 3D camera's field of view never
exactly matches the lens (it was a fixed 62°; phone lenses in portrait are nearer 69°), so objects crept and slid
against the real scene. vtrack.js now pins the view to the camera picture, the way real AR does: it keeps a small map
of textured patches of the room (anchors, each with the view it was first seen from), finds the ones in view in each
frame around where the gyroscope says they should be (normalised cross-correlation on a small grey copy of the
picture), and turns the view by the median gap, cancelling the gyroscope's drift. It measures the lens from how far
the picture moves per degree of turn and sets the 3D camera's field of view to match (remembered on the phone).
Anchors that leave the screen are kept and found again when they come back. The view also has no smoothing lag any
more (that made objects trail while turning). With nothing to lock to (a blank wall, darkness) the gyroscope alone
carries on. Simulated test (a textured room filmed by a 69° camera; a gyroscope drifting 0.5°/s; the 3D camera
starting at 62°; the phone sweeping ±25° for 30 s): gyroscope only, a placed object ends up 55→194 px off and
growing; with the lock it settles to 2–5 px and stays there. With a realistic gyroscope: 1–4 px.

## 37. Shoes; full-screen AR on iOS 26 (owner)

Owner: "allow people to change between shoes, sneakers, boots, and the colour of them"; "my friend's iPhone's AR mode
isn't full screen. iPhone 17".
- Shoes: sneakers or boots, in any of twelve colours. Sneakers are the bodies' own, repainted (the white upper takes
  the colour; the chunky sole stays white). Boots are a generated lace-up ankle boot: each one is sized to that
  foot's sneaker (which is hidden, outline too), mirrored for the right foot, and carried by the foot bone so it walks
  with the foot; jeans tuck in. Switching to boots from white shoes picks brown.
- Full screen: the camera picture, sky and 3D layers are fixed to the whole physical screen (100lvh), and the 3D
  canvas, touch mapping, labels and the AR lock all use the size measured from the canvas. Before, they used the
  window's inner height, which on iOS 26 Safari stops short of the screen under the floating toolbar, leaving a band.

## 38. Kikis find a real surface and stay on it (owner)

Owner: "the Kikis don't search for a surface in a room well enough. I hate when they float. They need to find the
nearest surface and remain there during the capture process." Phone browsers have no AR depth or plane finding (iOS
Safari has no WebXR), and motion sensors only know turning, so a Kiki placed on an assumed floor slid and floated as
soon as you leaned, stepped or crouched. Now the camera picture itself decides:
- Find a surface first. In live AR (camera and motion sensors), a catch starts with a ring on the floor where you're
  aiming, low in the view. Kiki only pops out where the picture has enough findable little spots (specks, corners,
  pattern: a rug, tiles, wood, a table top; not a blank wall or empty air) and the phone is held steady, shown by the
  ring filling up. Tapping a spot puts Kiki there straight away. After 7 s any floor spot is accepted, after 14 s Kiki
  appears anyway (never stuck). AR off or no sensors: as before.
- Stay glued to it. When Kiki appears, the most findable spots around its feet are remembered (vtrack.js). Every new
  camera frame they're found again; a match only counts if it's clearly the one place that patch could be (no
  look-alike nearby: stripes, repeats) and it agrees with the others. From where they are against where turning alone
  would have put them, a small local fit gives the feet's spot, measured afresh from the first sighting each frame,
  so small errors never add up. Kiki's feet are put there. During the capture (stone, portal, wobbles on the ground)
  the whole scene moves with the surface. Patches that leave the screen are found again when they come back, across
  most of the picture if you walked meanwhile; if the spot is lost for 2 s while in view, Kiki's current spot is
  remembered afresh. Tap-to-move remembers the new spot.
- The picture is shrunk smoothly (high-quality filtering) so fine detail like wood grain doesn't shimmer, and only new
  camera frames are looked at (the camera gives ~30 a second, the screen 60).
Simulated test (a textured room; the phone held at a floor spot ~2 m away, swaying ±12°, leaning ±10 cm, crouching
12 cm and stepping 15 cm closer): gyroscope only, Kiki's feet were 18–21 px off the spot on average (worst 47 px);
with the surface lock 1 px on average (worst 2 px on a rug, 3 px carpet, 5 px wood), shake under 0.5 px per frame. A
blank floor gets no lock and behaves as before. Walking half a metre while Kiki is out of view and coming back:
found again on a rug; on harder floors Kiki is glued to the spot its feet are on when it comes back.

## 39. Speed and polish pass (owner)

Owner: "any optimisations possible? … any suggestions or things you can find in deep audits to improve overall
experiences, especially visually … any overall improvements welcomed". A measured audit of every screen (draw calls,
triangles, script time, memory, downloads) and a screenshot tour at phone size found:
- The map kept drawing at full cost behind every full-screen page (Kikis, a Kiki, the bag, shop, eggs, tasks, the
  look picker, the caught screen) and behind battles' own 3D stage. Now the game checks whether an opaque page covers
  the whole screen and draws nothing underneath. Kikis list: ~110 draws / 470k triangles a frame → 0; battle 171 /
  513k → 70 / 73k; look picker 135 / 533k → 29 / 82k; caught screen 22 / 101k → 6 / 13k.
- Every start downloaded and unpacked every outfit and hairstyle (several MB) two seconds in, for the look picker most
  visits never open. Now only your own explorer loads at start (Ranger Rue a few seconds later for returning
  explorers); the rest loads when Change look opens (it already showed a loading badge). First download 3.25 MB →
  2.4 MB (3D models 1.55 MB → 0.7 MB), and no background unpacking while you play.
- Each catch left its shapes on the graphics chip; they're freed when the catch ends.
- The title screen drew ~540 separate pieces a frame (each fern, flower, mushroom and grass tuft). The frame never
  moves, so it's baked into one mesh per material after it's placed: 540 → 203 draws, looking the same.
- Map: buildings now cast soft shadows, which makes the map read as 3D (it looked flat, especially by day). Like a
  board game's drop shadows they always fall towards the lower right of the screen, so they're seen whichever way the
  map turns. They're kept light: one convex shape per building slid on the graphics chip, never longer than the
  building is wide, darkened once where they overlap (stencil): ~30k triangles on a dense map (a first version with
  extruded sides cost 214k and was cut).
- The map credits were a three-line white box over the top-right corner, often on top of a Kiki: now one slim line.
- Full-screen pages get a softer background (a glow at the top, a faint dot pattern, a hint of purple at the bottom).

## 40. Lighter Kikis on the map (owner)

Owner picked "Kikis on the map: simpler versions in the distance". The distant Kikis are the rustling leaves (any Kiki
over 70 m away), often thirty or more at once, and they were the map's biggest cost: eight separate draws each (seven
leaves and a shadow), with new shapes and materials made for every one (and never freed as you walked on).
- A rustle's leaves only ever move together, so they're one shape, shared with its material and shadow by every
  rustle: two draws each instead of eight (a busy Denver street: 280 → 70 draws).
- Rustles over 150 m from you use a simpler tuft (a quarter of the triangles); up close they're as before.
- A Rune Circle's seven standing stones are one shape (17 → 11 draws per circle).
- Shapes every map thing of a kind uses (the rarity ring, the tap target) are made once; a thing's own shapes are
  freed from the graphics chip when it's left behind (shared ones stay).
Settled busy map, measured: 155 draws / 534k triangles a frame before today's passes, 107 / 528k now (including the
new building shadows); graphics buffers in use 2,580 → 1,260. Kikis within 70 m stay full 3D: they're the stars.

## 41. Kiki looks refined (owner)

Owner: "Fairy Cairn Fern looks like shit, so do the mushrooms, make them better … no stickers on their stomachs … the
owl Kiki looks dumb too, switch it to something else … Fuzz Kiki, find something else … you can be witchy and
celestial … Puddle Kiki can be Wooder Kiki … do a massive refinement to the Kiki variants, dial in their looks so they
don't appear dumb or half-assed". Every Kiki was rendered and reviewed; crowns that looked crude were rebuilt:
- No tummy markings on any Kiki (they read as stickers). The data stays (look.belly) but isn't drawn.
- Crowns can now have glowing parts (drawn unlit, so they shine): fairy lights, glowing mushroom spots, star bells,
  the wizard's stars, aurora ribbons, the stone circle's rune.
- Fairy Cairn Fern: a cairn of four smooth river stones (moss on the lower ones), a fern unfurling behind, open fronds
  either side, and a tiny fairy (a glowing light with wings) above. Its Fluff is Fairy Cairn Fluff.
- Shroom Kiki and Fungi Phil: proper toadstools: a domed cap with a curled rim, fine gills under it, raised spots, a
  stem that swells at the foot with a skirt, and little ones beside it. Fungi Phil's cap glows at the rim, its spots
  glow, and it has two little ones.
- The owl family is now witchy and celestial: Hoot Kiki is Hex Kiki (a floppy witch's hat, crinkled, with a band, a
  gold crescent charm and a star at the drooping tip); Lucid Wizard has a tall midnight wizard's hat with a gold band,
  gold stars and a crescent on it, and a ring of little stars circling it.
- The Fuzz family is celestial: Fuzz Kiki is Comet Kiki (a plump cushion star with three tails streaming back, gold to
  pink to lilac); Clown Town Coco wears a celestial jester's hat (midnight and violet halves, two floppy points with
  gold star bells, a gold band with Comet Kiki's star at the front).
- Puddle Kiki is Wooder Kiki (owner's spelling). The water family's waves are rebuilt as real curling waves seen
  side-on (deep blue to turquoise, white foam on the crest, spray): one for Wooder Kiki, two back to back for Swimmin'
  Hole Sid, three for Tide Kiki and Tidecaller (whose spray glows).
- Also rebuilt: Acorn Kiki (a scaly acorn cap like a beret, curly stem, oak leaves); Hilltop Hank (a little oak with
  a soft, lumpy canopy, branches and hanging acorns); Lily and Lotus Kiki (a veined lily pad worn like a beret and a
  cupped, layered flower; the lotus round a seed pod); Marshmallow Kiki (a big toasted marshmallow with a drip,
  skewered on a twig); Pebble Kiki (smooth pebbles); Stone Circle Steve (a little stone circle with a lintel on a
  grassy mound, a rune glowing in the middle); Dusk Kiki and Portal Wookie (the moon now sits on the head instead of
  floating; Portal Wookie's has a swirling portal behind it and orbiting stars); Sunburst Kiki (a sun medallion with
  wavy flame rays); Aurora Kiki (glowing ribbons of northern lights); Summit Kiki (craggy peaks with ridges, a jagged
  snowline and a flag); Hemlock Holly's frosted tips are a soft frost green instead of metallic white.
- Stars everywhere are soft cushion shapes. The heaviest Kiki is now ~33k triangles (was ~24k), still light enough
  for the map and catches.

## 42. Kikis grow when they evolve; a Common is never bigger (owner)

Owner: "make sure when they evolve they get larger … a common Kiki should never be larger". Each species had its own
size (look.scale, 0.78–1.2), so three Commons (Meadow, Pine, Lily) were as big as most Rares, and Sanctuary Sadie (a
Rare evolution) was smaller than them. Now size comes from one rule (core.kikiSize): by rarity, Common 0.8, Rare 1.0,
Epic 1.22, Legendary 1.4 (each step about 25%), and every evolution at least 15% bigger than what it evolved from
(always true here, since every evolution is a step up in rarity). One Kiki to the next of the same kind varies by at
most ±5% (it was up to about ±15%), so even the biggest Common is smaller than the smallest Rare. Tests check both
rules for every Kiki. Everywhere a Kiki is drawn in 3D uses it: the map, catches, battles, raids, hatching, your
buddy. A Kiki's page is framed for the biggest Kiki of its family, so you see a Kiki is smaller than what it becomes,
and when it evolves it grows in front of you. The caught screen frames each Kiki by its own height, crown and all, so
a big Legendary is never cut off, and raid bosses are drawn a little smaller to make room for Legendaries' new size.
The list's little pictures still fill their cards.

## 43. The supply stop's climax; more Kiki refinement (owner)

Owner: "make the circle supply stop animation happen longer, cause the phone to vibe and do a magical shader animation
to make it climax … not purple and gold, purple ultraviolet"; "keep refining the Kikis".
- Supply stop (stopfx.js): a swipe now sets the rune stone spinning for about 3.6 s (a hard start, then a long
  slow-down), ticking (a click and a buzz) each time a rune passes, slower and slower, while an ultraviolet vortex winds
  up round it: a WebGL shader over the screen, screen-blended so it only adds light, with spiral arms of violet mist
  turning with the stone, a UV rim that brightens, sparkles drifting out and a haze filling the screen as the sky dims.
  The last moments rumble harder and harder (Android); then the climax: a flash, an ultraviolet shockwave racing out,
  rays, a heavy buzz, a chime, a shake, and the loot bursts out (its card appears once the flash has passed). The
  afterglow fades and the shader is freed. Colours are deep blue-violet with little red, so screen-blending over the
  purple sky never turns pink. The reward is saved at the swipe, so closing mid-spin loses nothing. Reduced motion: a
  shorter spin, no shake. iPhones: Safari has no vibration API; the hidden-switch trick gives a tap only during the
  player's own touch, so iPhones feel the swipe; Android feels every tick, the rumble and the climax.
- Kikis: crowns can glow in more places: flame hearts and sparks (Ember, Blaze, Bonfire, Fire Circle Fred), electric
  sparks round the bolts (Zap, Ridge Road Rider), Firefly Kiki's lights, Disco Den Dottie's lantern. Rebuilt: Flurry
  Kiki's snowflake (a crystal flake with bevelled, branching arms and two little flakes beside it) and Evergreen Kiki
  (a fir with four drooping, snow-dusted tiers, glowing lights spiralling round it and a shining star).

## 44. Kikis: clean silhouettes, real light and shadow (owner)

Owner: "the Kikis are slightly better but not exactly what I meant … there's some weird stuff happening across the
board. Let's refine these to clean silhouettes the way Pokémon are, and they always look super overexposed. I need some
semblance of contrast and lighting and shadows here for the close-ups." The close-ups stacked a bright white sky fill
(1.2), a key light, environment reflections (0.55) and a glowing rim on a satin material, so nothing ever fell into
shadow; and floating bits (orbiting stars, sparks, spray, sparkle trails) and fiddly thin parts broke the outlines.
- Shading: Kikis are cel shaded like Pokémon models (kikiToon: a soft but definite terminator between a lit side and a
  shadow side, a faint rim; no reflections or sheen), with an ink outline (the explorers' screen-space outline, so it
  stays the same weight near or far). The skin's mottling is gone: clean surfaces.
- Light for close-ups (kikiLights): the Kiki page, the caught screen, battles and hatching replace the soft default
  with one strong warm key from up front-left that casts real shadows (a crown on the head, the Kiki on its stand or
  dais), a dim cool fill so the shadow side stays dark but coloured, and a back light that edges the silhouette.
  Catches: a dimmer, cooler fill and a stronger sun, plus a back light; while a catch is open the sun casts a crisp
  shadow from Kiki (its box follows Kiki). The title screen keeps its portal mood with its own lights only (the general
  fill and the strong portal light had turned the mascot orange-pink under the new shading).
- Silhouettes: no floating stars, sparks, orbit rings, spray or sparkle trails round any Kiki; one bold toadstool for
  the mushroom Kikis (no little ones, no ring on the stem); no twig through the marshmallow; the fairy perches on top
  of the cairn and its fronds have fewer, bigger leaflets; the moons sit on the head; the lily and lotus flowers tip
  towards you; Aurora's ribbons are solid. Soft auras (look.glow) are dimmer so they don't fog the outline.

## 45. No outline, Kikis keep their species, round arm tips, a livelier spin (owner)

Owner: "I don't like the black stroke around them. And I'm noticing when I go to capture a Kiki it switches to
another." "Make sure all the geometry is correctly sitting, I'm noting weird hair and some weird stuff in the arms
still." "I meant the Kikis' hair or head tops mainly. But the people hair did need work too." "The rune spin has to
be a little more energetic."
- Outline: the ink outline round Kikis (from 44) is gone. They keep the cel shading, real shadows and back light, so
  the silhouette still reads against the ground and sky.
- Species stay put: which Kiki stands at a spawn depended on the weather, the time and the active event, so one could
  change between seeing it on the map and opening the catch. A spawn now keeps the species it first showed for the
  rest of the session (the map and the catch scene share the memory), and a marker whose species did change is
  rebuilt rather than left showing the old one.
- Body shape: Kikis are egg shaped (section 2; owner: "they are egg shaped"). A rounder, domed top was tried and
  undone the same day: the body is the egg from the official art again, narrower at the top and broad at the bottom,
  and the crowns are seated for it. Arms end in a proper round tip (a half ball as wide as the arm) instead of a
  flattened cone, so they read as soft mitts, not stumps.
- People's hair: the undercut's shaved back and sides showed blotchy leftovers; the hair now stops at a clean shaved
  line a little higher on the head (for men and women), so the scalp shows clean below it. Arms hang just clear of
  the body when standing, so the hands never sink into the hips.
- Rune spin: a snappier launch (a flash, a jolt, a buzz and a whoosh), a faster top speed with a flutter, the stone
  shuddering and pulsing while it's going fast, a second surge as it peaks, more ticks (one each 30°), a harder
  rumble at the end and a bigger climax (a heavier buzz, a bigger shake).

## 46. AR lock that holds when you move the phone; no seam in the swirl; no flash of another Kiki; bigger Kikis (owner)

Owner: "Once Kiki's circle finds a surface they don't stay locked there when I move my phone. There's a weird break
line in the swirl on the title screen, and when I catch a Kiki I see a weird flash transition where I see another Kiki
for a split second. Also make the Kikis appear a little larger overall in the AR world, not super huge but a little
bigger."
- The camera picture is late. A phone's camera picture reaches the screen roughly a tenth of a second after it was
  taken; the gyroscope is almost instant. Kiki was drawn for where the phone points now, over a picture of where it
  pointed a moment ago, so whenever the phone moved Kiki slid across the floor and back. Worse, the tracking compared
  the late picture with the latest reading, took the gap for the phone moving, and pushed Kiki off its spot. Now, with
  the camera on, the 3D view is drawn as the phone was held when the picture on screen was taken (a short history of
  gyroscope readings; world.js Orientation), and all the tracking works on that same moment.
- The delay and the lens are measured on the phone from the picture itself and remembered (vtrack.js measureLens):
  a spot seen now and a third of a second ago has moved by how far the phone turned between those two moments; the lens
  is how far it moved for that turn, the delay is which moments fit. Learned only when turning alone explains the
  movement (walking, which shifts near things more than far ones, can't fit) and more slowly while you're moving. The old
  lens estimate only worked with the phone held level: looking down at the floor, as you do in a catch, it came out
  about twenty degrees too wide (69° read as 88–90°), which also made Kiki slide when you panned.
- Drift correction may only move slowly (0.6° a second; a gyroscope wanders about a degree a minute): when you walk or
  lean, the room shifts in the picture, and followed at full speed it turned the whole view by several degrees.
- When Kiki's own patch of floor can't be followed (at the edge of the picture, or as you walk up to it), the rest of
  the floor in view shows how the phone moved over it, and Kiki keeps its spot by that.
- Tested with a simulated room filmed by a camera running 40–170 ms late at 30 frames a second (scratch harness):
  brisk pans averaged 2–4 px from the true spot (was 13.5–26 px, worst over 100 px); walking 5–13 px on rugs and carpet
  (was 16–99 px); wood floors while walking are still the hardest case (83 px, was 123 px); held still, under 1 px.
- The swirl's seam: its noise was looked up by angle, and the angle jumps from half a turn to minus half a turn on the
  left, so the pattern broke along a straight line there. The noise now wraps round the circle (the same in the supply
  stop's spin, which had the same seam and a half-turn colour wave).
- The flash: every 3D panel (the caught screen, a Kiki's page, battles, hatching) shares one canvas, and it still held
  its last picture, another Kiki, until the new scene had drawn, which waits for the new Kiki to be built. It's wiped and
  hidden until then.
- Size: Kikis in a catch are about a quarter bigger (0.42 m to 0.52 m for a Rare; Commons smaller, Legendaries bigger,
  as before), and the target you hit and the portal that swallows Kiki grow with them; Kikis seen in the AR world view
  too (0.6 m to 0.72 m).

## 47. Looking less cheap next to Pokémon GO, one change at a time (owner)

Owner: "I just watched my friend play the new Pokémon GO and it makes our game look a little cheap." Then: "you need
to tell me what you're gonna do before you do it" and "go one by one and show me what it looks like first, then I'll
approve". Each change below was shown to the owner as a before/after picture and approved before it went in. (A curved
world with sky at the top of the map was tried first without asking; the owner didn't want it, and it was never
pushed.)
- Map Kiki markers (approved: "yea looks cool"): wild Kikis no longer sit on solid coloured rings. Each stands on a soft
  shadow inside a faint glow of its rarity's colour (white for Commons) that gently breathes.
- Map trees and ground (approved: "push it"): round trees are full, soft canopies of a few overlapping lobes, darker
  underneath and sunlit on top (not faceted low-poly balls); firs are smooth tiered cones; every tree has a soft shadow
  on the ground. Grass, parks and woods have a subtle mottled texture (world space, a large soft mottling and a fine
  speckle), water a lighter one and the open land a very light one; streets and paths stay clean. The map stays flat.
- Map range circle (approved: "do it"): the hard, solid white band round you is a thinner line that fades out softly
  at both edges; the reach is the same 40 m.
- Catch screen with AR off (approved: "push", after "looks good but I hate the white streaks on the grass texture …
  bring the rune stone down to the bottom like they do the Poké Balls, and enlarge it", "the stone reads flat", "make
  the stone almost all the way at the bottom of the screen and a little bigger", "no three quarter view"): the view is
  crouched (eye 0.85 m up instead of 1.4 m) and looks out across the meadow, so Kiki stands mid-screen with a forest
  edge and sky behind it (a band of soft tree crowns beyond the meadow's trees); the meadow ground has no light
  streaks (plain soft green with darker dapples; battles keep their ground). The stone in your hand sits almost at the
  bottom edge, larger, between the stone and treat buttons (placed from the lens, so it's in the same spot on any
  phone); same face-on angle as before, but lit (a lit side, a shadow side, darker edges, a small highlight) so it
  reads as a rounded stone; its glow is smaller and softer (it still flares when thrown); it's drawn over the grass
  while in your hand. "Tap to throw" moved up above it. AR on is unchanged apart from the stone in your hand.
- Rule from the owner: "don't take extra creative licensing ever, unless I tell you." Only what was asked is changed.

## 48. Title screen, music, AR off, the AR-off meadow, Kiki pages, Wooder and Dottie (owner)

Each shown to the owner as a picture first, then pushed together (owner: "let's push all these new updates").
- Title logo, rebuilt (owner: "just make it better, the logo needs work anyway, keep the motif"; "the white is not
  necessary, I think it makes it harder to read"; "remove the random leaves around the logo and make it all those bubble
  letters"): vector art in web/logo-src (logo.html, rendered by render.cjs to assets/logo.webp). Puffy bubble letters
  (Fredoka Bold, SIL Open Font Licence, in logo-src), golden KIKI and sky-blue SAFARI, a navy outline with a little depth
  below and a soft shine on top, Kiki's spiral eyes as the dots of the i's. No mascot, sun or leaves.
- Title screen: Kiki 25% bigger; more back light from the portal and a lilac rim on Kiki's edges (this Kiki only);
  more, bigger dust motes that twinkle and wander as they float up; dense grass through the middle and foreground, bare
  only under Kiki's feet.
- Music: none had played anywhere since "Quieter music": the line connecting it to the speakers had ended up inside a
  comment. Fixed. (Phones still stay silent until the first touch.)
- AR off follows the phone (owner: "when I turn AR off the digital world is static, I can't move the camera, and the
  Kiki isn't in the same spot as the AR place"): with AR off the view still turns and tilts with the phone, the meadow in
  place of the camera picture (only a device without motion sensors gets the fixed view, drag to look); turning AR off
  leaves Kiki exactly where it was. Turning AR back on still asks for a surface to stand on.
- The AR-off meadow (owner: "add way more of that underbrush between the trees and behind the Kiki … in the style of
  the title screen"; "add mushrooms to our world in the non-AR, from the title screen"): the title screen's ferns,
  flowering bushes, wildflowers and glowing mushrooms in a ring from 3.4 m out to past the trees, thickest at the trunks
  (the ground round you stays clear for throwing). The title's little plant builders now live in foliage.js; all the
  ferns are one instanced mesh and the rest is merged.
- Kiki pages: no cream stand under Kiki (owner: "I hate the weird little bases they are on"); an invisible floor
  catches its shadow.
- Wooder family water hair (owner: "needs some dialing in, correct any geometry that's not naturally displaying"): each
  wave grows out of the head (a root carrying on into it, flaring a little) and stays a tube all the way round the curl
  to a rounded foam tip (it thinned to an open, paper-thin sheet); Tide Kiki's side waves sit further in and lean out.
- Disco Den Dottie: no lantern dangling from the antenna (owner: "I hate the little ball dangling").

## 49. Battles on the grass, elemental auras, portal magic, Kikis that move, the evolution, softer menus (owner)

Owner: "ignore 5 [the spin sounds], and yes to removing the battle bases, do the rest, go"; each shown as a picture or
clip, then "push it all".
- Battles and raids: no stone daises; both Kikis stand on the grass.
- Battle card fix (owner: "why is the bottom UI an oval during the battle?"): your Kiki's card shared the class name of
  the map's round explorer button (.me) and was squashed into its circle; the battle cards are .b-me / .b-them now.
- Elemental auras, catches only (aura.js; owner: "an orange glow to the fire Kiki etc., just in the capture scenes"): a
  glow behind Kiki in its element's colour, a rim of that light on its outline, and its own particles round its sides
  and back (never across its face): Ember rising embers, Water bubbles, Leaf drifting leaves, Spark crackles, Stone
  grit, Moon circling motes. It goes with Kiki into the portal.
- Portal magic (owner: "the capture portal needs some magic shaders, like the supply rune thing sort of; when the Kiki
  goes in the rune it needs to glow and pulse"): when the portal opens Kiki fills with ultraviolet light from inside
  and pulses (vortexify glow); the supply stop's shader (stopfx.js makeFx) is drawn round the portal as it opens and
  swallows Kiki, then flashes and sends out a shockwave as the stone seals.
- Kikis keep moving while you try to catch them (owner: "the Kikis have to emote while they wait … I mean like
  movement, instead of just standing there"): sidesteps, lunges at you, big jumps, bouncing, spin jumps, wiggles and
  twirls, one after another with short pauses; a startled hop back after a missed throw. (Speech bubbles were tried
  first and dropped: not what was meant.)
- Evolution (owner: "the evolution sequence is super weak"): full screen in the supply stop's ultraviolet light; Kiki
  fills with light into a glowing silhouette as light is pulled into it, pulsing; it flickers between its old and new
  shape faster and faster with ticks and a rumble; a flash, a shockwave, sparkles, a chime and a big buzz, and the new
  Kiki stands there in full colour, bigger, dancing; "Congratulations!" and Continue, back to its page.
- Menus and pop-ups: thin outlines and soft shadows (--line, --lift, --lift-sm) in place of thick navy outlines on hard
  navy slabs; slightly rounder cards; a gentler press on buttons. Same layout and colours.
- Fix: a comment in the supply stop shader had swallowed the rest of its line, so it didn't compile and the spin's light
  show never appeared (the same kind of slip as the music's). Recent changes were checked for any more of these.

## 50. Battles look like the catches (owner)

Owner: "let's focus on the last bullet point only" (battles and raids getting the catch scene's underbrush, mushrooms
and elemental auras); shown as a picture, then "yes".
- The battle and raid arena uses the AR-off meadow's underbrush (ferns, flowering bushes, wildflowers, glowing
  mushrooms), kept clear of both Kikis and of the view between the camera and them.
- Both battling Kikis, and a raid boss, wear their element's aura (aura.js), as in catches; a Kiki sent in after one
  faints gets its own.

## 51. Fixed Rune Circles (owner)

Owner asked for a Rune Circle at a set place for a group to test together. Circles have come from the map data
(landmarks) and the phone-only home circle; now there's also FIXED_CIRCLES in core.js: circles placed by hand that
every player within range sees, with keepers, battles and raids like any other (the server takes any circle id). A
map-data circle within 60 m of a fixed one gives way to it. The first: "Oregon Avenue Rune Circle", placed on the
owner's map pin (matched against the building outline in the map data). Test added.
- Reach (owner, on site: "the stone circle and supply stop are too far from my current location"): a fixed circle comes
  with its own "Circle Supply Stop" 14 m away, and both can be used from 110 m (FIXED_REACH) rather than the usual 40 m,
  so they work from anywhere in a big building and through the drift of a phone's location indoors. Everything else
  keeps 40 m.
- Moved (owner: "I just want it closer", "I can barely see it", then "that's perfect where you put the stone circle"):
  just outside the building's west wall by the docks, 8 m out, with its supply stop 14 m south along the lane. Inside the
  building, the 3D building had hidden it on the map. Each fixed circle can now say where its supply stop goes (stop:
  metres east and north).

## 52. The Rune Stone glows after the portal; Kikis are really defeated in battles (owner)

Owner: "when I catch Kikis, after the portal animation the rune stone on the ground needs to glow and do a cool shader
animation. I also need a better animation for when the enemy Kiki is defeated, it's kind of doofy right now." Plan
agreed ("sounds great"), shown as pictures, then "push it".
- Rune Stone (art.js makeRuneGlow, encounter.js): when it lands, its carved spiral lights up (a lasting glow, hold) and a
  ring of runes opens on the ground under it, spiral arms of ultraviolet light winding in and a bright heart beneath it;
  each wobble's knock sends a ripple of light racing out across the ground and makes it brighter; a catch flares it and
  the stone bursts in a shower of light; a breakout puts the light out. Back in your hand, the stone's softer glow again.
- Defeat (battle.js): the beaten Kiki flinches back from the last hit, flashes white (vortexify's glow), spins up off the
  ground shrinking away, and bursts into sparkles, a flash of light and its element's colour, with a sound, a buzz and a
  shake; your own Kiki fainting is gentler (it sinks and fades in a white shimmer). The next Kiki and the result wait
  until it has finished, however fast or slow the phone draws (they used to go on a timer, and on a slow phone the
  result covered it).
- Aura edge (owner: "the glow of the Kikis in non-AR has a hard cut off facing the player"): the glow behind Kiki was a
  camera-facing sprite, and the ground in front of Kiki sliced it off in a straight line at its feet. It's now a sheet
  turned to the camera each frame that fades out as it nears the ground (by its height in the world), so there's no
  edge from any angle, in catches and battles.

## 53. Catch to caught screen, map spacing, catch distance, first-catch tip (owner)

- Caught screen (owner: "make the transition from the capture to the captured Kiki display with stats not so jarring",
  "make it a purple light"): it used to cut straight from the scene to a flat purple frame. Now a purple light (a hot
  lavender heart, deep purple out to the edge) swells out of the bursting stone until it fills the screen; the caught
  screen is put in behind it, the light fades away and the cosmic spiral settles back into place (encounter.js
  bloomFrom, drawn by the page so it stays smooth on a busy phone). Owner: "the name of the Kiki should be the size of
  COMMON and vice versa", "COMMON should be below the name", "get rid of the angle on RARE or COMMON": the name is the
  big line on top, the rarity under it (level, not tilted) at the name's old size, then Power; they come in in that
  order (the rarity's stamp sound plays as it lands).
- Map (owner: "Kikis are overlapping far too often on the map"): every Kiki is moved onto the nearest street or path,
  so Kikis from the same block piled up on one stretch of street, often on the very same spot. Now (core.js
  spaceKikis), oldest first, a Kiki too close (under 18 m: a map Kiki is about 10 m tall with a 15 m glow, seen at a
  slant) to one already placed slides along its street to the nearest free spot within 40 m, or isn't shown until
  there's room. A Kiki keeps its spot for the session (it never hops), and a caught one still counts, so catching never
  moves its neighbours. The visitor (always within reach) tries other spots just as close, and if all are taken stays
  as far from the others as it can. Measured over 12 hours at four places: close pairs went from 3–5 at any moment to
  almost none, with the same number of Kikis.
- Catch distance (owner: "the Kikis are a little too close to the camera now that they are a bit bigger"): with AR off
  Kiki stands 1.8 m away (was 1.6; 1.2–2.4 m when put where you look, was 1.0–2.2), the same size. With the camera on,
  the ring Kiki appears on comes no closer than 0.9 m (was 0.55); too close, and the hint asks you to point (or tap)
  further out.
- First-catch tip (owner: "remove the prompt 'flick the stone at the Kiki', have it flash the first time a person plays
  then fade it out"): "Flick the stone at Kiki!" shows only while you've never thrown a stone: once Kiki is there to
  throw at, it pops in, flashes twice, holds and fades out by itself (or goes at once when you throw). The direction
  hints ("Kiki is to your left") and "Out of stones" are unchanged.

## 54. Music off, a twinkle before the caught screen, a magical Spiral Rite (owner)

- Music off (owner: "in Settings, music off doesn't stop the music"): the off switch cleared the track's name and then
  asked the player to stop, and the player skipped the stop because the (cleared) name matched. Stopping now always
  stops (music.js playMusic).
- Owner: "I need one extra whimsical sfx between the capture and the Kiki reveal": a music-box run up the scale, each
  note ringing on under the next, with a shimmer at the top (services.js 'whimsy'; a note can now start before the last
  one ends), as the purple light washes over the screen.
- Spiral Rite (owner: "the Spiral Rite needs all the cool new shader FX in purple we've added, it's very bland right
  now"): the flat 2D spiral is now the glowing rune from under the Rune Stone (makeRuneGlow), seen from straight above,
  pulsing on every beat; round it the supply stop's ultraviolet mist (makeFx), its arms winding and its rim brightening
  as your attunement builds. A Perfect sends a ripple of light across the rune and a flash and shockwave through the
  mist, a Good a ripple, a miss dims the light a moment. The closing rings are rings of light. A good attunement ends
  with the purple light swelling to fill the screen before the result; a weak one lets the light die down. Both lights
  are drawn see-through where they're dark (a new option of each), so the map still shows faintly behind, as before.
  The rules, the countdown, the words and the beat dots are unchanged.

## 55. Glows that only add light, a refined spiral, mountains, a magical hatch, new sounds, stone-coloured bursts (owner)

- Black block in battles (owner: "I just did a battle against my friend and there's this weird black geometry rising
  behind the foliage and ground"): the glow behind each Kiki (aura.js) and the glowing rune (art.js makeRuneGlow) were
  drawn with plain additive blending, which also wrote their whole sheet as solid; in battles the sky behind is
  see-through (the battle's camera sees 30 m, the sky dome is 70 m out), so the sheet showed as a black block, and the
  same could happen over the camera picture in AR. Now they only add light (art.js lightOnly: the glow's light is also
  its see-through-ness, and both add). Measured on a raid: near-black pixels in the sky went from 24% to 0.1%.
- Spiral Rite (owner: "it still needs the classic spiral glowing in the middle", then "the spiral reads crudely, refine
  it"): the Rite's old spiral is back in the middle of the rune as a fine ribbon of light that starts as a thread and
  widens as it winds out, both ends fading softly (a wide glow, a softer one, the violet line and a thin bright core),
  swelling with the beat. Its taps (owner: "the tap sucks", picked C of three): a glint and a ring for a Perfect, a softer
  glint for a Good. The knock on each beat stays (and is now also the battle attack sound: "they can share it").
- Mountains (owner: "in the non-AR 3D environment can we put a mountain in the skyline? and some lower mountain hills",
  then "don't make the big mountain pointy and don't make them too dark", "no snow", "it's an Appalachian mountain"):
  AR-off catches only (not battles). A broad rounded mountain with a few soft summits, about 80 degrees wide, a little to
  the right of where Kiki appears (the phone's view is narrow), and two rings of lower ridges all round, in flat hazy
  blue-greens mottled like a forest canopy, paler and bluer further away, hazier at their feet (meadow.js mountains).
  They show when the phone is held about level; looking down at Kiki the trees fill the top of the screen.
- Hatching (owner: "let's also use those shaders to enhance the hatching sequences"; plan agreed: "yes I like all of
  that, do it"): the glowing rune lies under the egg and lights up as it shakes, each wobble sending a ripple across it;
  the egg glows purple from inside, pulsing faster; the violet mist winds up round it; then the mist flashes out, the
  purple light swells to fill the screen, the egg becomes the Kiki behind it (the light stays up until the Kiki has been
  drawn), and as it fades the Kiki dances on the glowing rune.
- Sounds (owner's picks from rendered options): a bonk when the stone hits Kiki (a soft low thump and a rubbery boink
  together; the sound player can now low-pass its noise, for thumps and crunches); the twinkle before the caught screen
  is quieter, four soft fairy tings rising ("too loud, and it kind of sucks", picked A, "but invert it, make it go up");
  battle attacks use the Spiral Rite's knock (charged moves keep their burst); winning a battle plays a tiny chiptune
  fanfare of our own with a bonus sparkle ("a tiny little victory sound, like after he gets the flag").
- Stone colours (owner: "make the color burst of the catch correspond to the Moon, Star, Rune Stone colors, so the
  purple is the Rune Stone's, blue and yellowish for the other two"): the light that swells out of the stone and the
  burst's sparkles are purple for a Rune Stone, sky blue for a Moon Stone and gold for a Star Stone.

## 56. Reach, walking, eggs, tips, Nico Sass, your buddy beside you, coins (owner)

- Reach (owner: "the ring is not extending quite far enough, I need more chances to capture more Kikis, let's increase
  the circumference by 30%"): ACTION 40 → 52 m: the ring on the map and the reach for Kikis, supply stops and circles.
  Measured with real map data at three places: about 2.3–2.7 Kikis in reach on average before, 2.9–3.7 now.
- Supply stop (owner: "the spin of the shop rune causes the edges to show a screen beneath when it vibrates", then "I
  liked the animation"): the shake is unchanged; a copy of the stop's purple sits behind the screen while it spins.
- Walking (owner: "make the walking challenges easier by half", "halve the eggs' walking distances"): the walking task
  is 0.5 km (was 1), the story chapter's 1 km (was 2), buddy Fluff every 0.5 / 1.5 / 2.5 km (were 1 / 3 / 5), the
  Wanderer and Best Buddies medals 5 / 50 / 500 km (were 10 / 100 / 1000). Eggs keep their three types (colours, what
  hatches, rewards) but hatch after half the distance, 1 / 2.5 / 5 km, and are called that (rules.js eggWalk).
- A tip of the day on the title screen (owner: "a daily tip that rotates, with the watch your surroundings warning as
  just one of the tips"): 15 tips, one a day, the same for everyone that day.
- Nico Sass (owner: "rename Ranger Rue to Nico Sass, pale skinned with black hair and a black punky outfit", "black
  ponytail please"; red lipstick was tried and removed): the guide is now Nico Sass everywhere, pale, with a black
  ponytail, a black tee, a black skirt and black boots.
- Your buddy beside you (owner: "when you have a buddy Kiki, show them next to you when you click on your guy in the
  menu, like Pokemon GO does"): the explorer screen is a live scene of you with your buddy at your side, bobbing and
  fidgeting; drag to turn you both. No buddy, no change.
- Coins (owner: "I can't seem to earn any money in the game to buy stuff from the shop"; plan agreed: "push this with
  the coins plan"): besides keeping circles and medals, coins now come from everyday play (rules.js COINS): 2 a catch
  (+10 for the first catch of the day), 1 a supply stop, 10 a hatch, 5 a task (+50 for a full stamp card), 15 a battle
  won, 40 a raid won: about 80 on an ordinary day. Each shows where you earn it (the caught screen, the stop's loot, the
  hatch, a message after a task or a battle).

## 57. Battle attacks: subtle quick attacks, grandiose charged ones (owner)

Owner: "the Kiki battles of them throwing these little balls at each other is very underwhelming", "every Kiki needs
its own attack power with shaders", "the regular attack can be a subtle one and the charged one needs to be grandiose
and have big impact visually and haptically". Step 1 (approved: "these look great, we can always improve on them later,
so push so I can test"), in attacks.js:
- A quick attack: a few little pieces of the Kiki's element (leaves, droplets, embers, sparks, pebbles, moon glimmers)
  arc over to the foe and land with a soft puff and a light buzz.
- A charged attack: the battle pauses (timer, foe and taps wait), the camera pushes in, the screen darkens round the
  edges, the attacker charges up in a ring of light with motes spiralling up and a rising rumble; then its element's
  signature move, drawn with shaders: Flare Spin (a wheel of fire, a fireball, an explosion), Bubble Burst (a great
  shimmering bubble swallows the foe and bursts), Petal Storm (a flower blooms under the foe and erupts into a storm of
  petals), Thunder Hug (three bolts of lightning crash down), Rock Roll (a boulder bursts from the ground, rolls in and
  shatters), Dream Spiral (a galaxy opens under the foe and collapses). It lands with a flash in its colour, a heavy
  shake and a long strong buzz; the damage, the HP bar and anything after it (a faint) wait for the moment it lands.
- All the glows only add light (lightOnly), and the explosion and bubble draw over the ground (a sheet standing in the
  ground was sliced off flat).
- Next (step 2): each of the 26 families its own named pair of moves and its own look.
Also: the buzz when an attack lands and the sound when you lose a battle had been lost (swallowed by a comment when the
attack sound changed); they're back.

## 58. Your buddy beside you: pictures, not a live scene (owner)

Owner: "explorer page not showing me and my guy", "I'm not even seeing my guy": the live 3D scene of you and your buddy
(section 56) showed nothing on the owner's phone, though it worked in testing. The explorer page now shows your
explorer's picture (as it always did) with your buddy's picture at your side, gently bobbing.

## 59. Quick attacks you can see; a bigger buddy beside you (owner)

- Quick attacks (owner: "the big attack is great, but the small one sucks": a few specks too small to see on a phone):
  the attacker lunges, and a real little shot in its element flies over with a glowing comet trail (a fire dart, a water
  bubble, three razor leaves, a zigzag of lightning, a tumbling pebble with dust, a star glint), landing with a white
  flash, sparkles, a ring racing out over the ground and the foe knocked back a little. Still about a third of a second.
- The page of you and your buddy (owner: "buddy Kikis have to appear 50% larger next to their players", "stagger them a
  little behind the player avatar", "only when I view him on the page that shows us beside each other", "they are fine
  smaller on the map"): the buddy's picture half as big again, set a little behind you. The map buddy is unchanged.

## 60. Magic in the air; the Portal Surge reminder 5 minutes before (owner)

- Owner: "can we upgrade all the shader animations without overtaxing the game system?", "particle embers, star dust",
  "these things mostly", "maybe bigger mushrooms", "more like magic and mysterious". Step 1:
  - Particles batched (art.js pointLayer, Sparkles): every sparkle used to be its own sprite, drawn on its own, the
    heaviest part of a big moment; now each kind of particle is one cloud of points drawn in one go. Sparkles can now
    also make embers (rising, swaying, flickering, cooling from gold to red) and star dust (twinkling motes).
  - A detail level (services.js fxTier): from how smoothly the phone has been drawing (the render loops note every
    frame), less with Battery saver; particle counts follow it.
  - The meadow (AR-off catches and battles): star dust drifting all round (twinkling stars and soft orbs, lavender,
    cyan, pink and gold, strongest at night), embers rising slowly through it, and the glowing mushrooms about 1.7×
    bigger with spores floating up from their caps in their own colours (meadow.js magicAir).
- The Portal Surge reminder (owner: "change notifications from 10 mins to 5"): sent 5 minutes before each surge, and
  it says so (netlify/functions/surge-reminder.mjs, server/push.mjs).

## 61. Each element its own shapes; floating leaves, rising stones, living crowns (owner)

Owner: "be elegant, whimsical and accurate", "they can't be all the same shape: sparks, embers and bubbles look
different", "make sure these animations carry over into attacks", "floating leaves", "rising gravel and stone",
"Kikis' head flames moving", "give these animations some weight", "mushrooms pulse, leaves on Kikis' heads sway in the
wind: this is what's making it feel real".
- Each element's aura particles have their own shape (art.js elementShape, ELEMENT_FX): Ember little flames cooling
  from gold to red with tiny hot sparks; Water clear bubbles that swell and pop into a glint; Spark jagged zigzag
  crackles and white flashes; Leaf golden pollen; Stone glints; Moon crescents and twinkling star dust.
- Leaf Kikis: real 3D leaves (instanced) drifting to and fro by their sides, rocking like falling leaves and flipping
  over now and then. Stone Kikis: real 3D stones and gravel lifting slowly off the ground, turning, hovering, then
  dropping back with a thud, a little bounce and a puff of dust (aura.js leafSwarm, rockLift).
- The same shapes fly out of attacks (Sparkles.shapes): the quick attacks' trails and hits, the charged moves (their
  charge-up motes, trails and impacts) and the defeat burst.
- Living crowns (art.js crownMotion), moved in the shader, no extra objects: leaves on Kikis' heads sway in the wind,
  more towards their tips, with gusts and a flutter; head flames lick and flicker, their tips leaping; little trees and
  flowers sway from their base. They have weight: when a Kiki hops or moves its leaves and flames lag behind, swing
  back past and settle (a spring). A glowing mushroom Kiki's cap pulses.
- The meadow's glowing mushrooms pulse, each clump at its own pace, caps and halo together (foliage.js).

## 62. Every family its own moves; the catch, charged attacks and title with more magic and weight (owner)

Owner: "do it all now": the catch portal and burst, charged attacks, the title screen, and each family's own moves.
- Each of the 26 families has its own quick and charged move (moves.js), named (Flare Spin, Toasted Blaze, Solar Flare,
  Bubble Burst, Blizzard Burst, Lily Splash, Rainbow Splash, Tidal Crash, Petal Storm, Acorn Barrage, Evergreen Gale,
  Wildflower Whirl, Pinecone Pelt, Thunder Hug, Aurora Veil, Firefly Swarm, Static Cuddle, Rock Roll, Crystal Crash,
  Sand Slam, Avalanche Roll, Dream Spiral, Moonlit Hex, Moonbeam Ray, Spore Spiral, Golden Spiral; and a quick move
  each), with its own look on its element's moves: its own colours, and its own little shapes in the shot, the trail,
  the charge-up and the impact (acorns and nuts, snow and stars, fireflies, crystal chips, sand puffs, spores…). The
  charged move's name pops up when it is used (yours or the foe's) and is on the charge button; both are on the Kiki's
  page.
- Charged attacks with weight: a split-second freeze as it lands (hit-stop; a shorter one for quick attacks), and for a
  second after, the move lingers on the foe in its shapes (it smoulders with embers, bubbles float off, sparks crackle,
  leaves flutter down, pebbles drop, stars drift).
- The catch: as the Kiki is pulled into the stone, its aura's shapes and the stone's star dust spiral in with it; the
  stone lands with a thud, a puff of dust and a ring of star dust; caught, it bursts with embers and star dust in the
  stone's colours (purple, blue, gold), then star dust drifts down and settles.
- The title screen: embers rising slowly and star dust twinkling in the air, as in the meadow (fewer on a slow phone);
  its glowing mushrooms pulse (section 61).

## 63. Save this area for offline (owner)

Owner: "what's the skinny on how this works on say a mountain with little internet", then "yes add the save this area
for offline button". The game already opens, spawns Kikis, catches, battles and counts walking with no signal; what it
needs signal for is the map (and the supply stops and Rune Circles, which come from the same map data), the weather and
the online features. Settings now has its own Offline maps page (owner: "make it a thing in settings"): what works with
no signal, "Save this area", and the areas you've saved (how far from you, when, a Remove each, Remove all). Saving: the map for about 3 km each way round where you
stand is downloaded (a few pieces at a time, "Saving… 5 of 16") and marked so the game uses it straight from the phone
for four months, even on a weak signal (tiles.js saveArea); the phone is asked to keep it (storage.persist). The Settings button
says how many are saved. Removing an area takes its map pieces off the phone, except those another saved area needs. Tested: saved, then with no connection at all the map,
stops and circles loaded.
## 64. Live league battles, with invites (owner)

Owner: "send notifications for league battles so players can play PvP". League battles were against other explorers'
saved teams, played by the game, so there was nobody to notify. Now each league with a team has **⚔️ Live battle**:
- It battles an explorer already waiting in that league, or waits up to 2 minutes while other players get a
  notification: "⚔️ Tess wants a live battle! Sprout League: tap to join them now." Tapping it opens the game into that
  battle (./?pvp=<id>&league=<league>; from the title screen the tip line says a battle's waiting, then Play; with
  the game open, the service worker passes the link on). No team for that league yet: pick one, then you're in.
- A 3-2-1 countdown so both start together; then both tap and swipe as usual. The other player's charged move shows
  its "!" first so you can dodge it. Each phone judges its own Kikis' HP (with its own dodges); the other phone shows
  that. Someone who leaves or goes quiet for 20 s loses. A win: coins and XP like a league win, and "Live battles
  won" on the Leagues screen. The ladder rating stays with the battles against saved teams (changing it would need a
  database change).
- No spam: someone waiting calls for players at most every 5 minutes; each player is invited at most every 20
  minutes; an invite lasts 2 minutes. Settings ▸ Online account ▸ "Live battle invites" turns them off (on by default).
- Server: server/pvp.mjs as a Netlify Function next to the push server (Netlify Blobs; the player's own Supabase
  sign-in says who they are), so it deploys with the site. It holds moves to the game's pace (a quick move at most
  every 0.4 s; a charged one only with the energy for it; nothing before the countdown ends). Tests: web/test/pvp.test.mjs;
  two pretend players battled live in two browsers, both phones showing the same HP.

## 65. A Share button on the title screen (owner)

Owner: "add a share button that links the game so you can share with your friends", "make it like a small button on
the main page". Next to ⚙ Settings under Play: **↗ Share** opens the phone's share sheet (Messages, WhatsApp…) with
the game's link and "Come catch Kikis with me in KIKI SAFARI!" (plus your friend code when you're signed in online);
with no share sheet, the link is copied. A shared link shows a card in chats: the title, a line about the game and a
picture (assets/share.jpg: the meadow and Kiki with the logo).

## 66. A magical sound while you spin the stone; music for the Spiral Rite; quieter voices (owner)

- Owner: "if the player is spinning a rune stone before throwing, play a magical sound that endures the spin". Once a
  spin counts (the stone sparkles), a soft glowing hum (a chord with a gentle shimmer and a breath of air) with little
  chimes twinkling over it plays for as long as you keep spinning: brighter and a little higher the faster you spin,
  fading if you stop, and ending in a rising sparkle when you throw (services.js spinSound). Sound off: silent.
- Owner: "add game music to the attunement sequence", "low". The Spiral Rite has its own calm track (no drums) at its
  tempo, 84, started in step with its rings, quietly (about 7 dB under the map's music); the map's music comes back
  after (music.js 'rite'). Owner: "keep the music consistent across the game, the attunement music can be there for the
  spin also": the same music, as quietly, plays while a supply stop spins and its loot comes out; then the map's again.
- Owner: "whatever sound plays during spinning the rune stone during a catch sequence sucks": the hum and chimes are
  gone. (The attunement music in its place was "not the right move, it needs to be a magical sound".) Seven magical
  spin sounds made with the sound-effect generator; the owner picked E, a magical spinning-top whir with sparkles. It
  loops while you spin the stone (assets/spin.wav, its near-silent middle cut so it never drops out), starting on its
  rising whir, a little louder and higher as you spin faster, fading out when you throw or let go (services.js spinLoop).
- Owner: "turn the yay and awww down": the voice clips at 40% of before.

## 67. Every Kiki's aura fits it (owner)

Owner: "make sure Kikis have the correct elemental animation. A Flurry Kiki should have snowflakes not bubbles. Audit
the Kikis to make sure their animations make sense." Auras were by element; now a Kiki whose element's particles don't
fit it has its own (aura.js THEMES, by species), and the same shapes are pulled into the portal when it's caught and
burst out when it's beaten (auraShapes):
- Flurry, Frosty: snowflakes drifting down, ice glints (and Blizzard Burst throws snowflakes). Lily, Lotus: petals on
  the air, a few bubbles. Rainbow Bridget: rainbow bubbles. Pine, Hemlock Holly: pine needles. Evergreen: needles and
  snow. Sanctuary Sadie, Orchard: blossom petals and leaves. Acorn, Hilltop Hank: oak leaves in autumn colours.
- Marshmallow: toasty wisps of smoke, a few embers (a marshmallow, not a fire). Fire Circle Fred: campfire smoke and
  embers. Sunburst: motes of sunlight and glints. Thunderhead: crackles and rain. Firefly, Disco Den Dottie: blinking
  fireflies (disco colours for Dottie). Comet: shooting-star sparkles. Clown Town Coco: confetti. Aurora: aurora light
  rising and falling in waves.
- Crystal: crystal shards. Sandy, Labyrinth Lou: sand swirling round. Summit: stones and snow. Shroom, Fungi Phil:
  glowing spores. Hex, Lucid Wizard: witchy green and purple stars and crescents. Golden Spiral: gold star dust.
- Unchanged (they fit): Ember, Blaze, Bonfire; Wooder, Sid, Tide, Tidecaller; Meadow, Mae, Sprout; Zap, Ridge Road
  Rider; Pebble, Stone Circle Steve, Fairy Cairn Fern; Moonbeam, Dusk, Portal Wookie.
- Owner: "make those animations extend into the post catch sequence too": on the reveal after a catch, the Kiki dances
  with its own aura (its glow and particles: Flurry's snowflakes, Shroom's spores…).
- Owner: "certain text is overlapping at the top during catch sequences, make those little pop ups occur lower": the
  pop-up words (Excellent!, Spin!, SO CLOSE!, It ran away!, Sparkle!) are a third of the way down the screen, under the
  name card and the toasts, not on top of them.
