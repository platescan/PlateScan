# PlateScan patch notes

The same notes are in the app under Settings → Help → Patch notes.

## v25.23: Sizes that fit the food (Dec 25, 2026)
- `servUnits(i)` works out each food's units from its serving text and name: count words (egg, slice, taco), containers (can, bottle, bag), volume for drinks, and weight. "1 bar (60 g)" gives bars and grams. Some foods listed by weight also get an everyday unit (Salmon: 1 fillet, Almonds: 23, Ham: slices); those are typical sizes.
- Every item in a meal now has an amount box, not just oz and cup foods. Changing the unit converts the amount instead of changing how much food it is. Servings are kept to 4 decimals.
- Custom foods: serving size and unit (17 choices), guessed from the name until you change it. Before, they were always saved as "1 serving".
- `amtText` shows real amounts in the meal, the meal log, Say your meal and what the coach sees.

## v25.22: Food & health (Dec 24, 2026)
- **Foods I avoid** (`S.hh.avoid`, `S.hh.words`): 11 presets plus your own words. `avoidHits` checks label allergens, ingredients, the food's name and dishes that usually contain it ("Has" or "May have"). Shown in search, online results, menus, barcode scans, food details and the current meal. Left out of Fill your bars, swaps and meal ideas.
- **Food & health card** (`renderHH`): fiber (goal 14 g per 1,000 kcal), sodium (2,300 mg) and sugar from label data or typical values for about 150 common foods (`MIC`), with a count of how many foods had data. Fruit and veggies (automatic, tap to adjust, 5 lifts your pet's mood). Caffeine from logged drinks plus quick add.
- **Energy check-in:** 1 to 5 hours after a meal, saved on the meal as `en`. Patterns show after 5 check-ins.
- **What can I make?** 26 built-in meals matched to your ingredients, plus AI ideas when Smart answers is on.
- **Say your meal** (`sayParse`): speech where the browser supports it, otherwise the keyboard microphone. Matching happens on the phone.
- **Swap ideas** in the meal you're building.
- **Smarter calorie target** (off by default, adults 18+): average intake minus weight trend over 28 days. Needs 18 full days, 4 weigh-ins and 14 days between the first and last. Changes are 150 kcal at most, two weeks apart, 400 kcal in total, never below 1,200 kcal or resting needs. Saved as `profile.tadj`, with Reset.
- **Rest reminder** in the app after 3 days in a row with 60+ good reps.
- New saved fields: `hh`, `fv`, `caf`, `cafL`. No rules changes.

## v25.21: Cleaner food names (Dec 24, 2026)
- Open Food Facts tags brands with a language code ("xx:kirkland", "xx:butcher-s-speciality"). `snBrand` strips the tag and turns the slug into a readable brand.
- `simpleName`: removes tags, colons and trademark signs, repeated brands, repeated words after a comma, and label words that don't change the food (boneless & skinless, no antibiotics ever, family size...). Text after a dash is kept, so "Low Fat" isn't lost. Long names with commas keep the food word at the end.
- Results with the same name, brand, serving and calories show once. Names with no Latin letters are skipped. Barcode scans use the same clean names.
- **Fixed:** adding an online food threw an error after saving (it cleared `#offRes`, which was already gone), so the confirmation never showed.
- `fixSavedNames` cleans "xx:" out of saved foods, favorites and logged meals when the app loads.

## v25.20: Bug fixes (Dec 23, 2026)
- **Account deletion:** the password is required and checked before anything is erased (before, a blank password could erase the data and then fail to delete the account). It now also deletes `users/<uid>/backups`, `private/ai`, friend requests, party invites, blocks, live cheers/viewers and your weekly group totals, leaves your boss party, and deletes groups where you're the only member. Waiting saves are stopped first so they can't put data back. If private data can't be deleted, it stops, says so and keeps the account. The screen lists what may stay: group messages, duel results, reports and suggestions.
- **Boss parties:** an offline copy no longer counts as being removed. Leaving a replay party no longer counts reps from before the replay (`mb.rb`). Joining another party (by invite or link) leaves the old one (`partyDrop`).
- **AI:** a cut-off menu keeps every complete item (`aiJSON`), menu answers can be longer (8000 tokens, also in `ai-proxy/worker.js`), and a busy or used-up model (429/500/503) moves on to the next.
- **Tests:** a robot tapped through the app signed in (with a stand-in database) and as a guest, in light and dark, 1,168 taps with no page errors. Separate tests cover each fix above.

## v25.19: AI key saved to your account (Dec 23, 2026)
- **Key sync:** the Gemini key is saved to `users/<uid>/private/ai` and copied to each device at sign-in. The existing owner-only rule covers it, so there's no rules change. It isn't part of backups, the public profile or the data download.
- **Older keys** saved on one device aren't uploaded on their own; coach settings shows **Save to my account**.
- Signing out clears the copy on that device. **Remove key** deletes it from the account, and other devices drop it the next time they open the app. Deleting the account deletes the key.
- A key that fails the test no longer replaces a working one.
- **Removed v25.18:** the daily limits (`PER_DAY`, `TOTAL_DAY`, the `LIMITS` KV binding, 40 a day on your own key). `ai-proxy/worker.js` is back to the v25.17 version, with the hourly limit.

## v25.18: Daily smart answer limit (Dec 23, 2026)
- **ai-proxy/worker.js (redeploy it):**
  - `PER_DAY` (default 20 per person) and `TOTAL_DAY` (default 200 for everyone), next to the existing `PER_HOUR`. The day changes at midnight Pacific.
  - Counts are saved in a KV namespace bound as `LIMITS`. If KV can't be read or the person's count can't be saved, the request is refused. Without the binding, counts are only in memory.
  - Each limit has its own message, `X-PS-Left` returns how many are left, and opening the Worker link shows `dailyLimit: on` when the binding works.
- **App:** separate messages for the personal, app-wide and hourly limits and for Google's own limit. Coach settings show how many are left. Your own key stops at 40 requests a day per phone (coach, photo portions and restaurant lookups together).

## v25.17: 20-mile restaurant search (Dec 23, 2026)
- `restSearchMap`:
  - The Photon search now sends a `bbox` of ±20 miles around you, so the 15 results it returns are all local.
  - Results are then filtered to ≤ 20 miles by exact distance (before: < 30 miles, with no box).
  - The section is titled "Within 20 miles".
- **Without a location:** the map search doesn't run (it can't keep to 20 miles). It shows "Tap 📍 Find restaurants near me once…". If location permission is already granted, it gets the location silently.
- The nearby list is unchanged (about 2 miles). Chains, recents and "Use “name”" still show as before.
- **Google's rules for web-search answers:**
  - **Search Suggestions:** web-search answers must be shown with Google's Search Suggestions, only to the person who asked, and can't be cached or shared. `aiCall` now returns `groundingMetadata.searchEntryPoint.renderedContent`, shown in a sandboxed iframe (`suggHTML`) under the web menu and the describe-it estimate.
  - **No shared menus:** the shared Firestore `menus` cache from v25.16 is removed (no reads or writes). A lookup is kept only as the user's own history on their phone, shown again with its suggestions. "Look again" fetches it fresh.
  - **Rules:** the `menus` block from step 4 is no longer used. It's harmless to leave in, or you can delete it.

## v25.16: Restaurant menus with macros (Dec 23, 2026)
- **Web menu lookup:**
  - The new `aiCall(sys, text, {search, long})` uses Gemini's Google Search tool (`tools: [{google_search: {}}]`) and returns the text, the web sources (`groundingMetadata.groundingChunks`) and whether search was used.
  - **Your own key:** if search is refused (400/403/429), it retries without search.
  - **Built-in AI:** the worker does that fallback and reports it with an `X-PS-Search: on/off` header.
- **`menuLookup(R)`:** asks for up to 30 real menu items for this restaurant and city, as JSON with kcal/protein/fat/carbs and `src` published/estimate.
  - Items only count as "published" when search was really used.
  - **Cache:** on the phone for 30 days (`platescan.menu.<key>`), then the shared Firestore `menus/<name_city>` (60 days, written only when search was used), then the AI.
  - "Look again" skips the cache.
- **Menu view (`#rWeb`):**
  - For places without a built-in menu, the lookup runs as soon as you open them (cached menus open instantly). Chains get a "Look up the menu online" button instead.
  - Each row shows Published or Estimate, the footer says how many items are published and links up to 4 sources, and there's a filter box for long menus.
  - The city is now kept with places (Photon `city`/`town`, OSM `addr:city`) and passed to the lookup.
- **`aiMenu` (describe it):** now uses `aiCall` with search, so it can use the restaurant's real numbers.
- **ai-proxy/worker.js:** accepts `search` and `long` (4000 tokens, temperature .2), falls back to no search when Google refuses it, and exposes `X-PS-Search`. **Redeploy the worker.**
- **Rules (step 4):** a new `menus` block. Signed-in users can read; writes are limited to known fields, at most 40 items, and `by == me`.
- **Tests (stand-in Gemini):** the menu loads automatically with 2 Published and 1 Estimate and source links. Add works. A second visit makes no AI call. Chains show the button without calling the AI. With search blocked, the app retries without search, marks everything Estimate and explains why.

## v25.15: Find any restaurant (Dec 23, 2026)
- **Diagnosis (live site, built-in browser):**
  - overpass-api.de answered "502, at capacity", and overpass.private.coffee and overpass.kumi.systems failed (CORS/blocked).
  - Photon answered in about 0.5 s, and the v25.14 Near me button worked on the live site.
  - Photon returns at most 50 places per lookup, though. In Old Town Scottsdale that's only 0.33 mi of restaurants, so nearby places were missing.
- **Nearby:** 9 parallel Photon lookups: restaurants at your spot and 4 spots ~0.55 mi away, plus fast food, cafes, bars and pubs at your spot. Overpass-api.de stays as an extra.
  - The first answer shows, and the rest merge in (debounced 250 ms, `onMore`).
  - The list is up to 120 places within 2 miles. overpass.private.coffee is dropped.
- **Name search:** the new `restSearchMap(q)` uses Photon `/api` search with location bias and amenity filters (restaurant, fast_food, cafe, bar, pub, food_court, ice_cream). Results within 30 mi are sorted by distance, with the city shown, under "On the map" (300 ms after typing; cached).
  - If location was already allowed, the search uses it even before tapping Near me.
  - The "Use “name”" row is marked `data-use` so it no longer hides a real match.
- **Footer:** "Places from © OpenStreetMap contributors · PlateScan vX" (the attribution OSM data requires, plus the version so you can check for updates).
- **Tests:** 120 nearby rows from 9 lookups, with Overpass down. "postino" lists Scottsdale 0.9 mi first and Phoenix 8.8 mi, and drops San Diego. Tapping opens it, and "Use “postino”" is still there. There were no page errors.

## v25.14: Faster search, nearby fixed (Dec 23, 2026)
- **Nearby restaurants:**
  - The single Overpass POST (often overloaded, which showed "map service is busy") is replaced by three requests at once: Photon reverse search (`photon.komoot.io/reverse`, amenity restaurant/fast_food/cafe, 3 km), plus a lighter Overpass GET (node+way, `qt`, 8 s timeout) to overpass-api.de and overpass.private.coffee.
  - `Promise.any` shows the first non-empty answer, and the others merge in when they arrive (`onMore`).
  - Results are cached in localStorage for 12 hours per ~100 m (`platescan.near.lat,lon`).
  - The error only shows if every service fails ("Couldn't reach the map services").
- **Food search:** `offFind0` runs Open Food Facts (new search, then the old search as a fallback) and USDA in parallel, instead of one after another (up to ~20 s before). `offSearch` paints the first source's results right away with a "Finding more…" line, then the merged list (up to 9 OFF + 6 USDA). The typing delay is 700 → 450 ms, and the OFF page size is 30 → 20. The restaurant online search gets the same speed-up.
- **Tests (stand-in services):** with Overpass down, Photon still lists restaurants. With Overpass fast and Photon slow, the list shows at once, then grows. With all services down, a clear message shows. Reopening uses the saved list in 0.03 s. Food results appear in 0.5 s while USDA takes 3 s, then fill in. The restaurant suite passes again.

## v25.13: Choose your notifications + party leader (Dec 23, 2026)
- **Notification choices** (Settings → Reminders, `#remMore`):
  - The master switch is now "Notifications" (the same `remOn`). Below it, one list with a switch for every type: streak reminder (with its time), meals, water, weigh-in, smart reminders (streak saves / logging / pet), monthly boss, party invites, boss rewards are back, friend requests, nudges, duels, friends working out live and friend streaks.
  - Saved as `reminder.more.off = {key: true}`, so it applies on every device.
  - Older settings carry over: if the "Boss battles" smart chip was off, the monthly boss and boss-rewards switches start off. Turning the monthly boss on or off also keeps `smart.cats.battle` in step.
- **reminders/send.mjs:** a new `offOf(r)` check skips each type that's turned off. The monthly boss warning works even with smart reminders off, and smart reminders work with the boss turned off. Tested with a stand-in database: all on, boss off, boss only, older settings and friends off each got exactly the right pushes.
- **Party leader** (`mparty.owner`, 👑 in the party list):
  - The leader sees × next to each member. `mbPartyLeave(uid)` runs a transaction that removes them, takes 80% of base off `hp`/`max` (`hp` stays ≥ 1), deletes their name and adds them to `kicked`.
  - **Leave party** (any member) does the same for yourself. If the leader leaves, `owner` passes to the next member.
  - `mbGoSolo()` turns your boss back into a solo boss: base HP minus your own reps × damage per rep.
  - The party watcher calls `mbGoSolo('removed')` when you're no longer a member (or the read is blocked) and shows a "Removed from the party" message.
  - Someone who was removed can only rejoin with the leader's invite (the app explains this). The invite link no longer works for them.
- **Rules (step 4):** only the leader can remove other people or change the leader. Members can fight, invite and leave (members after = members before, or minus themselves), and can't change `kicked`. The invite and link joins block removed people (except an invite from the leader).
- **Tests:** leader sees × on others, kick (members, HP, `kicked`, names), the list updates, leader leaving hands over the leader role, solo HP keeps your reps, non-leaders get no ×, a removed member goes solo (on update and on a blocked read), and the notification switches save correctly, including older settings.

## v25.12: Eating out (Dec 23, 2026)
- **New: Eating out:** New meal → 🍽️ Eating out (`#restSheet`).
  - **Near me:** asks for location (`navigator.geolocation`), then finds restaurants, fast food and cafes within about 1.5 miles using OpenStreetMap's free Overpass API (overpass-api.de, falling back to overpass.kumi.systems). No key needed. Results are sorted by distance, and duplicate locations of the same chain are merged.
  - **Search:** search any restaurant by name. Restaurants that aren't on the map can still be used ("Use “…”").
  - **Chain menus:** `RMENU` has 15 chains with their published US nutrition. Items are added as "Item (Restaurant)", and Chipotle is built part by part.
  - **Other restaurants:** search that restaurant online (Open Food Facts + USDA, sorted to match the restaurant name), use an AI estimate (`aiMenu`: your Gemini key or the built-in AI, returning JSON items), or enter the numbers yourself. Online, AI and manual items are saved to My foods.
  - Recent restaurants are remembered on the device (`platescan.rest.recent`).
- **Simple names in online search:** the new `simpleName()` reorders USDA comma names ("Chicken, broilers or fryers, breast, meat only, cooked, roasted" → "Chicken breast (roasted)", "Beef, ground, 80% lean meat / 20% fat, raw" → "Ground beef 80/20 (raw)", "McDONALD'S, BIG MAC" → "Big Mac", brand McDonald's). Open Food Facts names drop a repeated brand, trailing sizes and ALL CAPS. The brand now shows on the line under the name (`f[8]`).
- `fetchT` now accepts request options (needed for the Overpass POST).
- **Tests:** nearby list (sorting, merging duplicates, menu tags), menu filter and add, AI estimate, manual entry, any-name restaurant, the added counter, 4 items reaching the meal, and simple names for OFF and USDA results. There were no page errors.

## v25.11: Body scan fix (Dec 10, 2026)
- **Bug:** on + Add scan, if lean mass was filled in, `cSave` always recomputed body fat as `1 - lean/weight` and overwrote the typed %. InBody shows several "lean" figures (lean body mass, skeletal muscle mass, fat-free mass), so the result rarely matched, and it was saved to the scan and `S.profile.bf`.
- **Fix:** a typed body fat % always wins (rounded to 0.1). Lean mass is only used when body fat is blank, and is stored on the scan as `lean`.
- Editing body fat or weight in Settings (`pBf`/`pW`) now also updates the latest scan when it's dated today, so the Body tab tiles match the profile.
- `setBf` in Set up keeps one decimal instead of rounding to a whole number.
- **Tests (t2511):** 190 lb + 18.4% + lean 86.2 saves 18.4% (before: 54.6%). Blank % + lean 155 gives 18.4%. A Settings edit to 17.2 updates today's scan and the Body tab, and survives a reload.

## v25.10: Knee-lift exploit fixed, steady monthly boss pace (Dec 5, 2026)
- **Squats:**
  - The counter only looked at one knee's angle, so lifting a knee looked like a 70–90° squat and even scored crits.
  - Now the hips must drop at least 0.2 leg-lengths below the standing baseline (`SQ.y0`) and both ankles must stay level when both are visible (`SQ.lift`).
  - A crit needs a knee angle under 85° **and** a 0.3 hip drop.
- **Lunges:** the same hip-drop check (≥ 0.14), and a crit needs a 0.22 drop. Both feet must stay roughly down, with a lenient threshold because the back heel lifts in a real lunge.
- **Wall sit:** the hips must be low (floor-to-hip under 0.72 of leg length) and both feet down. Standing on one leg with the other thigh level no longer counts.
- **Tests:** the knee-lift cheat (normal and fast) now gives 0 reps for squats, lunges and wall sit (before: 5 reps/5 crits, 8/8, 5/5, 5/5). Real squats, fast squats, deep squats (still crit), real lunges and all the other exercise suites still pass.
- **Monthly boss pace:** `ahead` used to be (damage dealt − expected damage) ÷ base damage per rep. Exercise multipliers, crits, gloves and cheers made it jump unevenly. It's now your reps on this boss minus a fixed monthly rep target (`tgt = max / base dmg / members`), prorated by days elapsed. The midnight heart check uses the same rep measure. Tested: 10 reps with mixed damage (0.2× to crit push-ups) move the pace +1 each, and the value survives a reload.

 Fast push-ups count, no more freeze after each rep (Dec 3, 2026)
- **Push-up counter:**
  - After a rep, the anti-cheat baseline (`PS.w0`) was set to null and only refilled on the next frame with the elbow above 150°. A quick next rep started without a baseline and was rejected ("Start at the top"). Now the baseline is set from the top-of-rep frame.
  - The bottom and top checks use the raw elbow angle as well as the smoothed one (`eLo` = min, `eHi` = max), so smoothing can't blur fast reps into "half reps". Lockout is 152° (was 155°).
  - The minimum gap between push-ups is 320 ms (was 600).
  - Synthetic tests: 0.45 s/rep, 0.4 s/rep without full lockout, and back-to-back reps all count 10/10 (the old counter got 5, 1 and 5). Half reps and the two arm-only cheats still count 0. The squat, lunge, sit-up, jack, plank, wall-sit, bridge, high-knee and pull-up suites all still pass.
- **Freeze after every rep:**
  - `sayRep` called `speechSynthesis.cancel()` before every number. On iPhones that stalls the audio session and briefly freezes the camera feed. It now skips a number if the voice is still talking, and `coachSay` doesn't cancel mid-fight either.
  - Hit effects (damage number, burst, boss shake) run 16 ms after the rep instead of inside the pose frame, with smaller bursts.
  - Team-fight (raid) and boss-party (`mparty`) damage used one Firestore write per rep. They're now batched every 1.2 s (`repQ`/`repFlush`) and flushed when the camera stops, the page hides or the fight ends.
  - If the phone pauses the camera `<video>`, the fight loop restarts it.

 Burpees and mountain climbers removed, rep fairness pass (Dec 2, 2026)
- **Removed:** burpees and mountain climbers. They're marked `off` in `EX`, so they're hidden from the fight, team, duel and favorite pickers and from strength goals. A saved last-used exercise falls back to squats. Their badges only show for people who already have reps in them. The circuits were updated: Quick 7 ends with squats, Core crusher uses sit-ups, Upper body uses a plank, and Cardio burner uses squats and high knees.
- **Rep check (synthetic pose tests, 30 cases):** squats, push-ups, lunges, sit-ups, jacks, plank, wall sit and bridges count real reps at normal and fast pace (~0.8 s/rep) and reject half reps. The cheats tested were push-ups lying flat, hands-only push-ups, jacks with arms only or feet only, plank lying flat, piked or standing, wall sit barely bent, and bridge twitches. The existing high-knee, pull-up, hand-wave and glitch suites still pass.
- **Balance (damage per minute at a realistic good-form pace):** high knees ×0.3 → ×0.2 (was ~45/min, about double squats), plank and wall sit ×1 → ×0.8 (holding shouldn't out-earn squats), and jumping jacks get crits (hands meet overhead + feet > 1.7 shoulder widths). Most exercises now sit at about 22–30 damage per minute before crits.

 Boss XP counts toward the next unlock (Dec 2, 2026)
- `S.boss.gateL` is now the level **before** the boss reward is added (`BT.preL`). If the boss's XP pushes the player up a level, the next boss unlocks right away. Newer players level up faster, so this gives them more to do. Higher-level players still get roughly one new boss per level.

 One new boss per level-up (Dec 2, 2026)
- **Boss unlock gate:** beating a new stage boss stores the player's level at that moment (`S.boss.gateL`, after the boss XP is added). Unbeaten bosses show a new `wait` state until the level goes above `gateL`, so it's one new boss per level-up and boss XP can't chain into the next unlock.
- Players who haven't won a boss since updating keep everything their level already unlocked, until their next win.
- Replays of beaten bosses aren't affected. The level-up screen now says "Next boss unlocked" when the gate opens. Tapping a locked boss explains the rule.

 Monthly boss party invites fixed (Dec 1, 2026)
- **Bug:** joining from an inbox invite said "That party doesn't exist anymore" (or that it was over) even right after it was sent. The app read the party before joining, and the database rules only let members read it.
- **Fix (app):** `joinParty` joins first and reads afterwards. If the read is allowed, it checks for a beaten boss, last month's party, a full party (10) or already being a member before joining. Already a member: no extra HP, it just takes you to the fight. A denied join gives a clear message.
- **Fix (rules, SETUP.md step 4):** `mparty` read now also allows a friend who has a pending invite (`mpInv/{pid}_{uid}`) to read the party. Republish the rules. Joining also works on the old rules, but the "already beaten / full" checks happen before joining only with the new ones.
- Tested with a rule-enforcing fake database: inbox join on new and old rules, a repeat invite, a beaten party, link join, and someone with no invite being refused.

 Challenge rewards, party links, live monthly boss rewards (Dec 1, 2026)
- **Weekly challenge rewards** (Friends → Challenge, new "Challenge rewards" card):
  - Point milestones each week: 90 pts gives 60 gold + 50 XP, 180 pts gives 150 gold + 120 XP, 270 pts gives 300 gold + 250 XP.
  - Last week's top 3 on your friends board: 400 / 250 / 150 gold (+300 / 200 / 100 XP). 1st place in a group: 200 gold + 150 XP, up to 3 groups a week.
  - Placings need 3+ people with points and are claimed the following week. Claims are stored in `S.chr` (synced).
- **Monthly boss party invite link:** `#mbp=<pid>.<code>.<diff>.<yyyy-mm>`.
  - Parties now get a `code`; older parties get one the first time someone makes a link.
  - Opening the link (after signing in) joins the party at any point in the month: it adds 80% HP and moves your monthly boss to that party, the same way a regular invite does.
  - **New rule** in `mparty` (SETUP.md step 4): joining is allowed when `joinCode == code`, the boss isn't beaten, HP > 0 and the party has 10 or fewer people.
- **Monthly boss rewards (admin):**
  - New "Monthly boss rewards" box in Developer tools: exact gold and XP per difficulty, saved to `config/game.mbr`. "Back to default" clears it.
  - Everyone listens to `config/game` live. The difficulty picker, the boss card and the win screen use the new amounts right away.
  - Players in a monthly boss fight see a "🏆 Win: X gold · Y XP" tag under the health bar. It flashes and shows a pop-up when the rewards change.
  - The reward is calculated when the boss is beaten, so a mid-fight change applies to that win.

 Bosses unlock with every level (Nov 30, 2026)
- A boss is now open as soon as you reach its level (`stageState`: beaten, or `L >= stageReq(s)`, else locked by level). The "Beat stage N first" lock is gone.
- Beaten bosses are tracked from `S.boss.wins` (any stage, any order) plus the old `beat` counter. New helpers: `isBeat`, `beatCount`, `bossTop`, `nextStage`. `beat` still means "every stage up to here is beaten", so older app versions keep working.
- The Fight button, stage map focus and Quest dot use `nextStage(level)`: the lowest unlocked boss you haven't beaten. The map shows every unlocked boss.
- Replay rewards apply to any boss you've beaten before. Achievements, requirements, the share card and the profile now use `beatCount` and `bossTop`. Profiles add a `beaten` count.

 Save safety (Nov 30, 2026)
- **Stale-device guard.** Every cloud save now includes `rev` (a revision counter) and `sid` (a random per-session id). If more than 10 seconds have passed since the last server check, PlateScan reads the server copy before saving (`getDocFromServer`). If another session saved a higher `rev`, it does a three-way merge (last synced copy vs this phone vs server) instead of overwriting: number changes from both sides are added together (gold, counters), list items added on either side are kept (bonus XP, owned items, weights), and other changed fields keep this phone's latest value. It also checks when the app comes back after being hidden for 20+ seconds, and when the phone goes back online. Offline saves still queue on the phone as before.
- **Save on close.** A save waiting on the 0.6s timer is sent right away on `visibilitychange` (hidden), `pagehide`, Sign out and the Refresh/update button.
- **Phone mirror.** Each save also stores a copy in localStorage (`platescan.mirror.<uid>`). On load, if this phone's own copy is newer and no other device has saved since, it's synced automatically.
- **Recovery prompt.** On load, the Firestore offline cache copy and the mirror are compared with the server using a progress score (all bonus XP plus all reps). If either is 30+ points ahead, PlateScan offers to restore it. This can bring back progress that an old device overwrote, if this phone still has it. It's skipped after a deliberate restore (`restoredAt`).
- **Daily cloud backups** in `users/{uid}/backups/{yyyy-mm-dd}`: the progress at the start of each day, keeping the last 7. To restore one, go to Settings → Account → Backup → "Restore progress from a daily backup". Logged meals are kept. No rule changes are needed, because `users/{uid}/{document=**}` already covers this.
- Asks the browser for persistent storage (`navigator.storage.persist`) so iOS is less likely to clear guest data.

 What's new pop-up for the goals update (Nov 29, 2026)
- The "What's new" pop-up now shows once after refreshing, with the highlights of the goals update (`NEWS_POP` includes 25.1).

## v25.0: Goals, weekly quests and a boss every level (Nov 29, 2026)
- **Personal goals** (Quest → Goals). Pick one: get stronger (a rep target in a 1-minute test), work out more (3–5 days a week), eat more protein (4–6 days a week), or reach a weight. The path lasts 6 or 8 weeks, with one checkpoint a week (strength: 3 workout days, weight: one weigh-in). Each checkpoint pays 150 gold and 250 XP. The goal itself pays 1,000 gold, 1,500 XP, and the Goal Crusher banner and frame. Workout and protein goals need all but one week cleared. If the path runs out, you can add 2 weeks. Goals can be changed from the ⋯ menu.
- **Weekly tab.** 5 big quests that reset every Monday: 4 workout days, 600 reps, 3 boss wins, 2+ meals on 5 days, and protein on 4 days (or water on 4 days with no protein target). Each pays 80 gold and 120 XP. The Weekly chest (3 quests) holds 300 gold, 400 XP and a Minor XP potion. The Legendary chest (5 quests) holds 700 gold, 800 XP, a shield, power gloves and the week's rotating exclusive banner (6 in rotation), or 500 extra gold if you already own it. Shows a week streak.
- **Squad goal.** Uses your first group, or pick one. The goal is 400 reps × members (2–10), stored in `groups/{gid}/week/{monday}`. Each member writes their own weekly rep total. **This needs the new `week` rule in SETUP.md step 4.**
- **Monthly fitness test (optional).** Push-ups and squats are 1 minute each; the plank lasts until you drop out for 6 seconds (5 minutes max). It runs on the training dummy screen with a countdown. The first try of each move each month pays 60 gold and 80 XP. A new record pays 150 gold and 250 XP. There's a 6-month history.
- **Exclusive rewards.** Weekly banners: Comet Night, Sakura, Thunderstorm, Molten Core, Frostbite and Deep Jungle (hidden until earned). Goal banners: Trailblazer (3 checkpoints), Goal Crusher (1 goal), Living Legend (3 goals), Record Breaker (3 records), Squad Goals (2 squad wins) and Weekly Legend (4 legendary chests). Frames: Pathfinder, Goal Crusher, Record Breaker and Weekly Royalty (2 legendary chests).
- **Reward reveal** overlay with rotating rays, staggered items, confetti and new `fanfare` and `unlock` sounds.
- **Boss every level:** `stageReq(s)=s`. The All levels list marks every level.
- Today shows a goal and weekly strip at the top. A red dot means something is ready to claim.
- New synced keys: `goal`, `tests`, `pr`, `gstat`, `wq`, `squad`.

## v24.6: No more talking during fights (Nov 29, 2026)
- Speech removed: `voiceOn()` always returns false, so `sayRep` and `coachSay` never call `speechSynthesis`. The Voice coach toggle is gone from the fight setup, and `audioReset` no longer touches the speech engine. iOS `speechSynthesis.speak/cancel` blocked the main thread, freezing the camera and rep counter while it talked. Sounds (Web Audio) and on-screen cues are unchanged.

## v24.5: What's new pop-up for this update (Nov 29, 2026)
- The "What's new" pop-up is back for this update only. It shows once after refreshing (existing users, not brand-new accounts) with a summary of v24.3 and v24.4: freeze-free fights, self-healing tracking, smoother app, better barcodes.
- Fixed: Settings → Help → Patch notes listed old versions first (and opened v22.1). Notes are now sorted newest-first.
- Pop-ups are opt-in per version: add the version to `NEWS_POP` in index.html. Versions not listed update quietly, as before.

## v24.4: Boss fights don't freeze (Nov 29, 2026)
- Removed the mid-fight switch to the lite pose model added in v24.3. Creating a second GPU landmarker during a fight could stall or break the first on iPhone. Now: if the median detection time over 60 frames is above 32 ms, `platescan.poseLite` is set and the lite model is used from the next fight.
- Self-healing tracking: 8 detection errors in a row (e.g. WebGL context lost) pause the fight, close and rebuild the landmarker (up to 3 tries), reset the counter and resume. Timestamps sent to `detectForVideo` are always increasing.
- Main-thread stalls over 0.7 s shift the boss attack timer, charge timer and duel clock by the stall. The camera watchdog ignores stalls where the fight loop itself wasn't running, so a busy phone no longer triggers a camera restart.
- The rest of the frame loop runs in its own try/catch, so one bad frame can't stop counting.

## v24.3: Smoother, faster, fewer bugs (Nov 28, 2026)
**Speed** (measured on a 4x slowed-down CPU)
- Idle work on Today cut by about half; startup busy time 6.4 s → 2.9 s; 7 tab switches 5.3 s → 3.9 s; typing in food search 4.4 s → 2.0 s.
- Boss fights: frames over 50 ms dropped from 36 of 196 to 1 of 455 (median frame 33 ms → 17 ms).
- How: closed sheets, overlays, the tour and cards scrolled out of view pause their animations (IntersectionObserver + `animation-play-state`); eye blinks are short one-off animations every few seconds instead of endless SVG animations that re-laid out the page every frame; tab indicators are measured once per frame (no forced layouts); the theme isn't re-applied on every redraw; the water-bottle wave uses `transform` instead of `background-position`.
- Fights: the skeleton canvas is no longer re-created every frame and is drawn in 2 draw calls instead of ~25; the hint text and hearts only update when they change; the attack bar uses `transform`; no `backdrop-filter` blur over the live camera; no forced layouts per rep; the sparkle layer is capped at 2x resolution and fights use half the sparkles; rep numbers are spoken after the screen paints.
- Pose tracker: if the median detection time is over 32 ms after about 36 frames, the app loads the lite model and swaps it in during the same fight (and remembers it).
- Barcode: live frames at 720 px with the slow "try harder" pass on every 3rd frame; lookups time out after 9 s; products not in Open Food Facts are looked up in USDA FoodData Central by UPC.
- `prefers-reduced-motion` and the Effects setting stop looping animations (spinners keep spinning).

**Fixes**
- Admin "Built-in smart answers" box had the same id as the scan sheet's AI box, so it never rendered (`aiProxyBox` now).
- Fight/group invite links: membership is checked with a direct group read, so members opening the app from a link aren't denied by the rules. Closed fights count as over. Invite tokens are per person (`inv.<uid>`); a link stays valid until its sender makes a new one or the fight ends.
- Online search: stale responses can't overwrite newer results; identical searches share one request; "Search online" from food details opens the add-food sheet and runs the search.
- Coach: `roast` only triggers on "roast me / roast my / roast" (not "roast beef"); savage openers don't modify the original reply object.
- Rewards: removed the dead "Daily chest" slider (the chest button is the login reward); previews include the Normal difficulty bonus; login tiles, the claim pop-up, invite texts and race prizes use the scaled amounts.
- Level-up "New boss unlocked" only when the next unbeaten boss just became available; tapping a ⚔️ level shows its boss (tooltips don't work on iPhone).
- Duplicate `@keyframes` names: `wave` (water bottle → `bottleWave`) broke the waving hand; `flick` (gym torch → `gFlick`) broke the streak flame.
- Friends page could scroll sideways while cards slid in (`main{overflow-x:clip}`).

## v24.2: More bosses (Nov 28, 2026)
- 5 new bosses (21 unique). A boss still unlocks every 2 levels (`stageReq=1+2(s-1)`), now unique through level 41, then Ascended/Mythic variants.
- Level list marks boss levels with ⚔️; the level-up screen shows a newly unlocked boss.

## v24.1: Boss fight invite links (Nov 28, 2026)
- Lobby button makes `#fight=<gid>.<code>.<rid>.<tok>` links. The joiner joins the group with its code (existing rule), then the fight. The token is stored on the raid (`inv`); a newer link replaces it. Links work while the raid is in the lobby or live (until `endsAt`). If a link is over or replaced, a new joiner is removed from the group again.
- Team mode no longer needs a group; one is auto-created ("<name>'s boss squad"). Late joiners can enter live fights.
- No rules change.

## v24.0: Smart answers built in (Nov 28, 2026)
- New `ai-proxy/worker.js` (Cloudflare Worker, free) holds the Gemini key as a secret. It checks the Firebase ID token (RS256, against Google's public keys) and the allowed origin, limits each user per hour, trims input, and falls back to lighter models on 429, 404 or 503.
- App: if no personal key, signed-in users use the proxy link saved in `config/game.ai` (admin: Developer tools → Built-in smart answers, with Test). A personal key still takes priority. One-time privacy note on the first answer; users can turn it off in coach settings.

## v23.9: Voice coach, faster high knees (Nov 28, 2026)
- Voice coach (speech synthesis): setup guidance, start line, rep-fix callouts (max one every 2.6 s), attack warning at 5 s, speed-up, hits, win/lose. Male or female system voice per coach, with rate and pitch per style. Rep numbers are skipped while the coach is talking. Uses the existing voice toggle, now labeled Voice coach.
- High knees: each lift ≤0.5 s (was 0.7), next knee within 0.3 s (was 0.6).

## v23.8: Sarge got meaner (Nov 28, 2026)
- Savage style: light swearing (damn, hell, crap, ass; no f-words) and "lazy" roasts across fight cues, win/lose lines, chat openers and Roast me. Smart answers get the same rule. Body, weight and looks stay off-limits.

## v23.7: Coach Sarge, the savage coach (Nov 28, 2026)
- New avatar Sarge and a Savage 🔥 coaching style: roasts effort, excuses and stats, then gives one real tip.
- “🔥 Roast me” chat button (any coach) builds a roast from real stats; “📸 Share this roast” makes a 1080×1350 share card with your invite code.
- Savage mode roasts bad reps and boss hits mid-fight, plus a line on win/lose screens.
- Guardrails: never body, weight, looks, food amounts or identity; no swearing; turns kind on sad/stress words; crisis replies still come from the built-in safety check. Smart answers (Gemini) get the same rules.

## v23.6: Online search fixed, 300+ new foods (Nov 27, 2026)
- Online search now tries Open Food Facts' new search (search.openfoodfacts.org), then the old `/cgi/search.pl` (limited to 10 requests a minute, so the app caps itself at 8), then USDA FoodData Central. Results are cached per search. If all fail, a Try again button shows.
- USDA results fill in generic foods (parfaits, oats, bowls) with real portion sizes.
- 307 new built-in foods (1,105 total).

## v23.5: Replay timer and stricter high knees (Nov 26, 2026)
- Boss replay timer shows from your second replay. The 1-hour window starts at your first rewarded replay; when it ends the replay count resets (and you get a push if you'd hit the cap).
- High knees must alternate quickly: each lift up and down within 0.7 s, the other knee up within 0.6 s. Slow lifts, pauses and one-leg lifts don't count; the first lift after a pause starts the chain.

## v23.4: Admin reward sliders (Nov 26, 2026)
- Admins: Rewards sliders in Developer tools (under Boss health). XP and gold 0–300% for bosses, monthly boss, event bosses, training dummy, daily login, chest, pet gifts, monthly race and referrals, with live previews. Saved to `config/game` for everyone.
- Boss health and reward saves now merge instead of overwriting each other.

## v23.3: LIVE tags, badge equipping, fairer grades and more (Nov 26, 2026)
- Lots more brand-name foods built in (about 140 new, close to 800 total): Burger King, Domino’s, Pizza Hut, Panera, Jersey Mike’s, Jimmy John’s, Sonic, Arby’s, Whataburger, Culver’s, Shake Shack, Wingstop, Cava, Sweetgreen, Olive Garden, Costco and Kirkland, plus protein bars and shakes, yogurts, cereals, breads, chips, cookies, frozen meals, deli meats, sauces and drinks. If the built-in list has fewer than 4 matches, the app now searches the online food database on its own (popular US products first), so most packaged foods show up as you type. Scanning a barcode still fills in the exact label values.
- Admins can change boss health for everyone: Settings → Help → Developer tools → Boss health. One slider for all bosses, one per difficulty, and one for new monthly bosses (20%–300%), showing the real boss HP and reps for each difficulty (first and last boss) and the monthly boss HP. Save for everyone applies it to every player within seconds. Fights already going and this month’s boss keep their health.
- Database rules: new `config` collection (everyone can read, only admins can change). Publish the rules again.
- LIVE badge on the Friends list: a red pulsing LIVE tag shows next to a friend’s name (friends list and leaderboard) while they work out live. Tap it to watch. It goes away within about 3 minutes if their workout ends or the app closes.
- Badge equipping, now in your Locker: Locker → Badges has 3 Equipped slots at the top and an Equip button on every badge you’ve earned. Equipped badges show next to your name on the leaderboard, friends list and your profile. Tap a slot’s × to remove one. If you don’t equip any, your best 3 show automatically.
- More gold from bosses (about 1.4–1.6× more): Boss gold is now 40 + 25 per stage (was 30 + 15), times your difficulty bonus, so later bosses are worth a lot more: boss 1 pays 65 gold on Easy, boss 5 pays 165 and boss 7 pays 215. Every rewarded replay pays 50% gold (XP still drops from 40% to 15%), so a higher boss always pays more than a lower one. Monthly boss rewards: Easy 450 gold and 1,500 XP, Normal 700 and 2,300, Hard 1,000 and 3,200, Legend 1,400 and 4,200 (was 150/220/320/440 gold). Event boss: 300 gold (was 200).
- Food details: tap ⓘ next to any food (search results, online results, barcode scans and the foods in a meal) to see a full Nutrition Facts label scaled to your serving: calories, fat, saturated fat, sodium, carbs, fiber, sugars, protein and % Daily Value. Packaged foods also show the ingredients and allergen warnings. General foods show what we have, with a button to search online for the full label.
- Fixed a big sync bug: saving a custom, barcode or online food to My foods made every account save fail after that (gold, progress, settings), because the database can’t store that list format. Saved foods are now stored in a format it accepts, and all your progress syncs again.
- Happy pet gift: now every hour instead of once a day (10 to 50 gold depending on rarity, +10 when your pet is thrilled). Fixed: refreshing the app used to give the gift again. A countdown shows when the next one is ready.
- High knees: you have to alternate legs. Lifting the same knee over and over doesn’t count anymore.
- The Refresh bar now also checks a few seconds after you open the app, not only when you come back to it. There’s still no “What’s new” pop-up; patch notes stay in Settings → Help.
- Your phone now shows the Refresh bar for new updates. Every update used to share the version number 23, so installed phones could keep running an older copy without knowing. That’s why the monthly boss podium showed on a computer but not on a phone. Each upload now gets its own number (this one is 23.1).
- High knees: marching doesn’t count anymore. A rep needs your knee at least 70% of the way to hip height and a quick lift, so run in place. Crits are easier: every knee at hip height or higher is a perfect rep. Each high knee does a little less damage (fast cardio was out-damaging everything else), and mountain climbers were evened out the same way.
- Bosses get faster the longer a fight goes: every minute you get 8% less time between hits before the boss attacks, down to 55%. A message tells you when it speeds up.
- Monthly boss replays pay 50% the first time, then 30% after that.
- Balance: monthly boss rewards now match the effort: Easy 450 gold and 1,500 XP, Normal 700 and 2,300, Hard 1,000 and 3,200, Legend 1,400 and 4,200.
- Monthly boss race: the first 3 players (or parties) to beat each month’s boss win prizes. 1st: 1,000 gold, a Golden Egg and the exclusive animated Champion frame. 2nd: 500 gold and a Golden Egg. 3rd: 250 gold and a Basic Egg. The podium shows live on the monthly boss card, and a party that wins together shares its spot. Replays don’t count. Needs the updated database rules.
- Fixed: with lots of gold, the gold counter could overlap the PlateScan name at the top of the screen.
- Getting started checklist for new players on Today: log your first meal, beat your first boss, add a friend and try a home workout. Each pays gold, and finishing all four gives +100 gold and a Basic Egg. Tap any step to jump right to it.
- Automatic bug reports: if something breaks on a player’s phone, the error is saved privately for admins (Settings → Developer tools → Bug reports) with the app version and screen, so problems get fixed without anyone having to report them. Needs the updated database rules.
- Fixed: taking a photo could freeze the whole screen while the food recognizer downloaded, learned the food list or looked at your photo. It now runs in the background, so the app stays responsive and the progress bar keeps moving. In a test, the longest freeze dropped from over 6 seconds to under 0.1 seconds.
- Admin: Developer tools → Make a test account walks you through a second, real account (Safari plus your home-screen app) with your invite link and a ready-made test email, so you can invite yourself, watch yourself live, duel and party up.
- Push-ups can’t be faked anymore: a rep only counts when your hands stay planted under your shoulders and your shoulders actually sink toward the floor. Just bending or raising your arms (lying down, or holding a plank with still shoulders) shows a tip instead of counting.
- A simpler first week for new players: day 1 is just Today, Progress, Quests, boss battles and Friends. Shop and Locker, Badges, Pets, Duels, your Gym, Groups and the monthly boss unlock over the next 5 days, or sooner as you level up, each with a quick pop-up. A card on Today shows what’s next, and “Show everything now” unlocks it all. Players from before this update keep everything.
- Share cards: share a picture of a boss win, a level-up or your progress (level, rank, streak, reps, bosses) to Instagram, TikTok or Messages. Every card shows your friend code. Look for 📸 on the win screen, the level-up screen, the Quest tab and Friends. The weekly recap image shows your code too.
- Invite rewards: exclusive items you can only get by inviting friends: Recruiter banner (1 friend), VIP lounge avatar background (3), Party time pet habitat (5), and the Legendary Ambassador banner plus a Golden Egg (10). Your progress is in Friends → Invite your people.
- Referral bonus fixed to match what the app promised: 250 gold and 300 XP for both of you, plus an egg. A new player who types a friend code in their first 3 days now gets the bonus too, not just people who used the link.
- Change the monthly boss difficulty before you start: until you land your first hit (and no friend has joined your party), a “Change difficulty” button on the boss card and on the fight screen takes you back to pick another one. Replays can switch too, and the fight screen now shows the real replay reward.
- Boss party invites are easier to see: a new invite now pops up in the app (once) and stays in the bell inbox. Before, invites were hidden from anyone who had already beaten this month’s boss. Now they can join a friend’s party as a replay for 30% of the rewards. Invites also send a phone notification to friends who have notifications on.
- Fixed: the Quick workout and home workout screen still said “1 gold per 5 reps (up to 20 a day)”. It now shows the real rate (1 gold for every 2 good reps, up to 100 a day) and how much you’ve earned today.
- Faster food recognizer download: only the picture half of the recognizer downloads up front (roughly half the size). The food list now comes ready-made from the app (well under 1 MB) instead of being learned on your phone, which used to take a few minutes. It’s published from an admin’s phone the first time an admin scans after this update.
- Reopening the app no longer replays pop-ups you already saw (quests, achievements, badges, rewards, the daily reward, friend requests). The app now waits for your data to load before checking, and remembers what you’ve already seen in your account, not just on the phone.
- Fixed: ending a Quick workout with no reps counted, before your first boss fight, got stuck on the workout screen.
- Training dummy (Quick workout) pays more: 1 gold for every 2 good reps, up to 100 a day (was 1 per 5, up to 30). The results screen shows how much training gold you’ve earned today.
- Duel, nudge and boss alerts arrive much faster: the notification job now runs every 5 minutes instead of once an hour (upload the new reminders.yml).
- Happy pets help you: when your pet’s mood is 60 or higher you get +5% gold and XP from boss fights and training (+10% at 80, +15% at 90, plus a little more for rarer pets), and your pet brings you a gift of gold every hour (sometimes an XP potion when it’s thrilled). Tap the 🎁 button on the home card or in Pets.
- Live sharing switch in Settings → Account (Live workouts). Also fixed: the live switch on the fight screen wasn’t showing its on/off toggle.
- Phone calls no longer freeze the camera. If a call, FaceTime or Siri takes the camera (or the picture freezes), the fight pauses so the boss can’t hit you, the camera reconnects on its own when it’s free, and you get 5 seconds before the next attack.
- Steadier, more accurate tracking: a more accurate pose model (slow phones switch back to the lighter one automatically), smoothing on every joint so the lines stop jumping, one-frame glitches ignored, and lines no longer flicker on and off.
- Smoother live view for friends: it now sends the steadied skeleton, so what friends watch doesn’t glitch either.
- Glute bridges count properly now. The old check needed you to start lying almost flat, so most reps didn’t count. It now learns your starting position (feet close or far) and counts a clear lift of your hips.
- Leveling up is easier: each level needs about 20% less XP. Your XP stays the same, so you may jump up a level or two right away.
- Fewer pop-ups when you open the app: at most one install or notification pop-up per app open, never in the first 25 seconds, and “Later” snoozes it for 3 days (then 7, then 14). Achievement banners wait until the daily reward is closed. The old duplicate install pop-up is gone.
- Quest tab opens on Quests and the Friends tab opens on Friends each time you open the app.
- All levels and ranks: a new list under your level card on the Quest tab shows every rank and level and the XP needed for each.
- 8 new ranks up to level 100 with 3 new emblem tiers: Ruby, Obsidian and Celestial (Gainz Warlord, Mythic Overlord, Ruby Juggernaut, Crimson Colossus, Obsidian Warden, Shadow Titan, Celestial Ascendant and PlateScan Immortal).
- 6 new bosses: Fry Phantom, Snack Kraken, Scrollmancer, Midnight Muncher, Excuse Hydra and Donut Dreadnought. There are now 16 bosses before they come back Ascended, plus new Cosmic and Godlike versions.
- The monthly boss has a lot more health: Easy 4,500, Normal 6,500, Hard 8,500 and Legend 10,500 HP, the same whenever in the month you start. Bosses already in progress keep their health.
- Already beat the monthly boss? Replay it on any difficulty for 30% of the gold and XP (no extra egg or elixir, and replays don’t attack overnight).
- More customization: 6 new avatar frames (Frostbite, Sakura, Toxic, Rainbow, Obsidian, Celestial), 7 app themes, 7 profile banners, 5 hair colors, 6 outfit colors, 5 avatar backgrounds and 3 pet habitats.
- Boss reward cap resets after 1 hour: after 5 rewarded replays of a boss, it’s practice only for an hour, then rewards start over. You get a pop-up in the app, or a push notification if reminders are on and the app is closed (not between 10 pm and 7 am). The old once-a-day limit per boss is gone.
- Reward cap timer: a capped boss shows a live countdown on the boss map and in the Rewards box. Everyone’s existing caps were reset once with this update.
- Fixed: the friend workout streak gold could pay out again after visiting the boss screen. Each streak reward now saves to your account, so it only pays once. Old saved copies of the food list are also cleared from the phone to free space.
- The food recognizer only downloads and loads when you tap the camera to take or pick a photo, not when you open Scan to search.
- Harder difficulties need fewer reps. To beat a stage-1 boss: Normal 14 reps (was 19), Hard 20 (was 34), Legend 26 (was 63). Their rewards are adjusted to match (Normal ×1.4, Hard ×1.9, Legend ×2.5), and bosses still attack faster on harder levels. Monthly boss daily targets: Normal 14, Hard 18, Legend 24.
- Fairer health grades: fruit, veggies and other whole foods score well even without protein; healthy fats like nuts, salmon, avocado and olive oil aren’t marked down; meal size is judged against your own daily calories; and food words are matched properly (chocolate no longer counts as “cola”, and jelly beans and pepperoni no longer count as healthy). An apple is now an A, almonds an A (was C), jelly beans an F (was B), and sweet drinks like hot chocolate count as sugary.
- The date in the top bar is shorter (Wed, Nov 25) so it doesn’t get cut off.

## v22.9: Potion bag and more gold (Nov 25, 2026)
- Potions don’t auto-use anymore: buying one (or getting one from a login reward or monthly boss) puts it in your bag. A purple Use button sits right next to Buy and shows how many you have (Use ×2). Drink it when you want the boost; using the same potion again adds more days.
- Gold is easier to get. Daily chest: 30–70 plus up to 30 for your streak (was 15–35 plus 20). Login rewards are doubled (20 to 150 gold). Boss gold is about double. Workout reps pay 1 gold per 5 reps, up to 30 a day (was 1 per 10, up to 10). Guided circuits pay 30, a lost boss fight still pays up to 10, and each daily quest you finish now gives 10 gold.

## v22.8: Workouts count as activity (Nov 25, 2026)
- Fixed sound glitching after you leave the app and come back: the sound engine now shuts down cleanly when you leave and starts fresh when you return, and leftover voice counting is cleared.
- Working out now counts as activity on the Friends list: reps, boss fights, circuits, water and weigh-ins all update “active today”, not just food logs.
- Friends still running an older version of PlateScan show an “old app” tag. Their level catches up the next time they open the app.
- No more “What’s new” pop-up after updates. Patch notes are still in Settings → Help → Patch notes.

## v22.7: Live levels, mythic cutscene, sharper tracking (Nov 24, 2026)
- Friends’ levels finally update: after someone earned their first badge, the database rejected every profile update they sent (badges were saved in a format it doesn’t allow), so friends saw old levels forever. Fixed, and level changes now go out instantly, retry if the signal drops, and save when you leave the app.
- Mythic hatch cutscene: hatching a Mythic pet plays a cinematic. The egg glows and cracks under a rush of stars, a white flash opens a rainbow portal, your pet rises as a silhouette, MYTHIC slams in, and the pet is revealed. It has sound and vibration, and you can tap to skip.
- Smarter motion tracking for every workout: a quick body check before counting ignores hands waved at the camera, tracking glitches and skeletons that jump around, and only uses joints that are actually inside the picture.
- Real reps count more reliably: squats, push-ups, lunges, sit-ups, glute bridges, mountain climbers and jumping jacks accept slightly less perfect camera angles. Half reps still don’t count.
- Changing the difficulty, exercise or camera before a fight no longer scrolls you back to the top.
- .5× now also works on the front camera on phones with a wide selfie lens.
- Fixed a crash when previewing a hatch before you own any pets.

## v22.6: Fair levels and boss rewards (Nov 24, 2026)
- Friends’ levels are accurate and live: your level no longer changes when you edit your goal or weight (finished days keep the XP they earned), old boss and bonus XP is never thrown away anymore, and you get a pop-up when a friend levels up.
- Boss replay cap: each boss pays rewards for 5 replays (40%, 30%, 25%, 20%, then 15%). After that it’s practice only, so beat the next boss for full rewards. Practice wins no longer count toward boss totals, eggs or unlocks.
- Boss XP is about 20% lower across regular, event and monthly bosses.
- Monthly boss: you can’t join a party that already beat the boss, an invite from last month, or a party when you already beat this month’s boss. Those invites are cleared automatically, and you can’t send invites after your boss is defeated.
- Safety fix: if your data fails to load (bad signal), the app now retries and won’t save anything until it loads, so it can never overwrite your progress or show friends a blank profile.
- Database rules: parties that beat the boss can’t take new members or invites. Publish the rules again.

## v22.5: Easy weight-loss goals (Nov 24, 2026)
- Setting a weight-loss goal is easy now: Settings → Goal has Lose weight, Maintain and Gain weight buttons, so you just type how many pounds. No minus sign needed (the iPhone keypad doesn’t have one).
- Weight changes show a plus or minus sign, like “▼ −5.0 lb” on your weight chart.

## v22.4: Cheat-proof pull-ups (Nov 24, 2026)
- Pull-ups can’t be cheated: lowering your hands to your shoulders, pushing up with your legs while your feet are on the floor, or jumping to the bar doesn’t count. It plays the miss sound and tells you why.
- More real reps count: it no longer needs a perfect dead hang between reps, handles fast and explosive reps, works close to or far from the camera, and doesn’t play a false “pull higher” right after a good rep.

## v22.3: Pull-ups that actually count (Nov 24, 2026)
- Pull-ups rebuilt: the counter now watches how far your shoulders rise toward your hands on the bar, so it works from behind, from far away and with .5× zoom. It no longer resets at the top when your shoulders reach the bar, and it still counts if your hands briefly drop out of view at the top. Half reps still don’t count.

## v22.2: Pull-ups from behind (Nov 24, 2026)
- Pull-ups now count with your back to the camera too. Turn around so the camera sees your back, hands and shoulders; it checks that your head clears the bar and your arms bend, the same as facing it.

## v22.1: Party invite fix (Nov 24, 2026)
- The quote of the day is back on Today. Your pet’s message now shows under it instead of replacing it.
- Your avatar in the top bar is centered again, and its red notification dot is no longer cut off.
- Fixed party invites for the monthly boss: inviting a friend you already invited, or after your saved party went away, no longer fails. It clears the old invite or starts a fresh party automatically.
- Database rules: invites can now be refreshed by the person who sent them. Publish the rules again.

## v22: Your own 3D gym, avatars everywhere and a better plank (Nov 24, 2026)
- Your own 3D gym: a new Gym tab in the menu. Place equipment and wall decor, pick floors, walls and lighting, and name your gym. Your avatar and pet hang out in it.
- Gym shop: 15 pieces of equipment, 9 wall decorations, 6 floors, 6 wall styles and 4 lighting moods. Most cost gold; some unlock from daily quests, levels and bosses, and each month’s boss gives a holiday decoration you can only get that month.
- Visit friends’ gyms from the Gym tab or their profile and leave a like. You get a heads-up when someone likes yours, and gyms earn up to 5 stars as they fill up.
- Your avatar now shows everywhere friends see you: leaderboards, friend requests, duels, activity, the top bar and your account. Friends without a custom avatar get their own starter look instead of a shared hero.
- Plank fix: lying flat on the floor no longer counts. You need to be up on your elbows or hands with your hips off the floor.
- Non-critical hits now play a bright two-note “counted!” chime, so every good rep sounds like it landed. Critical hits keep the big sound.
- Live workouts look smoother and more accurate: 15 frames a second instead of 10, finer body positions, the right camera shape, steady playback that smooths out network hiccups, and hidden body points hold still instead of jumping.
- .5× camera zoom in workouts on phones with an ultra-wide lens (back camera), so your whole body fits. Your choice is remembered.
- Sound in screen recordings: game sounds and voice counting now play even with the silent switch on, so phone screen recordings capture them. Turn it off in Settings → Alerts if you’d rather keep music from other apps playing.
- Forgot your email? The sign-in screen now shows the email last used on your phone and tips to find it. Forgot password emails now say where they went.
- After the tour, adding to your Home Screen and turning on notifications are now two quick pop-ups, one at a time, instead of a list.
- Tidier screens: Fill your bars and the suggestion box fold up with a tap (they remember how you left them), and admin sections fold too.
- Fixes: every pop-up page (privacy, report, delete account, message actions) now has a proper header so the × is always reachable on iPhone, Esc closes the top page on a keyboard, the date in the top bar no longer wraps, and egg rewards no longer pop up on the sign-in screen.

## v21: Safety, weekly recap 2.0 and a faster app (Nov 23, 2026)
- Block and report: from a friend’s profile, a group message (tap it) or a live workout. Blocked people can’t friend, nudge, duel, invite or cheer you, and their messages are hidden.
- Download all your data or permanently delete your account in Settings → Account.
- A plain-language privacy notice, and new accounts confirm they’re 13 or older.
- Weekly recap 2.0: a shareable card with your hero and pet, reps, workout days, average meal grade, ▲▼ versus last week and your top wins.
- Faster: smoother tab switching (up to 2x quicker on older phones), quicker number formatting, and the app now opens instantly from cache and updates in the background.
- Starts faster on slow connections: the app’s Firebase files begin downloading right away instead of waiting.

## v20: Live workouts, health scores and smart reminders (Nov 23, 2026)
- Live workouts: friends can watch your hero move as you work out (never your real camera) and send emoji cheers. Cheers give +5% damage for 10 seconds, up to +25%.
- A “just went live” alert, a Watch button on Today and Friends, and a push notification for friends.
- Meal health score: every meal gets an A to F grade, a score out of 100, how well it fits your goal and why.
- Meals without a photo now get a food picture based on what’s in them, plus their grade.
- Smart reminders: up to 3 a day, only when needed, for streaks, boss battles, logging and your pet. Choose the kinds in Settings → Reminders.
- After you sign in, a quick “Get the full PlateScan” screen helps you add the app to your Home Screen and turn on notifications.
- The daily login reward now resets at midnight and pops up right away, with a countdown to the next one.
- Referrals now give a Basic Egg to you and your friend, and new Referral badges go from Bronze Recruiter up to Legendary Ambassador.
- Special badges: the PlateScan team can now award one-of-a-kind badges, which show on your profile.
- Tap a friend to see their friend code with a Copy button. Admins also get a Give badge button there.

## v19: Pet eggs and 36 pets (Nov 23, 2026)
- Pet eggs! Hatch Basic, Gym and Golden eggs in the new Pets tab (side menu), with a hatching animation and odds shown on every egg.
- 36 pets in 5 rarities, including 11 gym-themed originals like the Kettlebell Kraken, Barbell Bear, Protein Shake Slime, Gym Gorilla and Protein Phoenix.
- The rarest pet: the Mythic Celestial Swole Dragon, 2% from Golden Eggs only.
- Free eggs: a Basic Egg every 1,000 reps, a Gym Egg every 5 bosses and every 7-day streak, and a Golden Egg for beating the monthly boss. Everyone starts with one free Basic Egg.
- Duplicates raise a pet’s stars (up to ★5) and give 20% of the egg’s gold back. Lucky streak protection guarantees better pets after enough misses.
- Collection book with silhouettes of pets you haven’t found yet.
- Pet gear (bandana, sweatband, shades, cap, gold chain, medal, cape, tiny crown, halo) and 9 pet habitats from Sunny park to Mount Olympus.
- More to work for: Neon tracksuit, Beastmaster armor, a Shoulder dragon, 5 new hero backgrounds (Neon gym, Volcano forge, Aurora peaks, Beast sanctuary, Hall of Fame), new banners and collector titles.
- Fixed: your hero, pet, hearts, monthly boss, profile and sharing choices now save to your account, so they stay after you reload or switch devices.

## v18: Holiday bosses, live leaderboard and Fill your bars (Nov 23, 2026)
- Monthly bosses are now themed on each month’s biggest holiday (Halloween, Thanksgiving, Christmas and more).
- Monthly boss health is one big total. Beat it however you like; the daily reps are just a recommended pace. A pace bar shows if you’re ahead or behind.
- Hearts: the boss only attacks overnight if you fall more than a full day behind pace, so big catch-up days count. Monthly bosses have more health: about 10, 20, 30 or 40 reps a day by difficulty.
- The friends leaderboard now updates live, and you get a heads-up when a friend passes you.
- Choose what friends can see (Locker → Profile): workouts, monthly boss, water, food as % of goals, weight progress and your goal. Tap a friend to see their progress.
- New Fill your bars card on Today: food suggestions that fit what’s left of your calories and macros, a one-tap combo to finish the day, and ✨ AI meal ideas with your free key.
- Party members on the monthly boss now show their total reps for the month.

## v17: Side menu, Locker and reminders on the web (Nov 23, 2026)
- New side menu: tap ☰ or swipe from the left edge. On computers and iPads it stays on the left and can be collapsed to icons. Scan stays in the middle at the bottom.
- New Locker tab: hero, pet, profile, frames and themes in one place, with a card that shows how friends see you.
- Reminders now work from the website: turn on notifications in your browser on a computer or Android, or add Calendar reminders (meals, workout, water, weigh-in) on any device, including iPhone Safari.
- Reminders go to every device you turn them on for, not just the last one.
- New fitness gear: race singlet, compression gear, martial arts gi, champion robe, coach whistle, gym towel, gold medal and a title belt.
- New hero backgrounds: running track, lap pool, veggie garden, mountain trail, court, yoga sunrise, stadium lights and champion podium.
- 12 new profile banners (Heartbeat, Hydrate, Fresh greens, Iron, Summit and more), 4 new avatar frames and 4 new app themes.
- Some of the best items unlock with workouts, levels, streaks and boss wins, not just gold.

## v16: Monthly boss, heroes and pets (Nov 23, 2026)
- Bosses now fight back on a timer, even while you rep. When it starts charging (the boss glows and a ⚡ bar appears), do 3 quick reps in 6 seconds, or hold your plank or wall sit, to block. Miss it and you take a hit. Easy every 60s, Normal 45s, Hard 35s, Legend 28s.
- Fixed: your hero now fills its circle on wider screens (computers and iPads) instead of showing up small in the corner.
- Animated demo for every exercise: watch the move and see exactly where to put your phone (side or front, 6–8 ft / 2 m back).
- Monthly boss with a whole month of health: pick 5, 10, 15 or 20 reps a day. Miss your reps and it attacks, costing a heart. Invite friends to a party for more HP and +50% rewards.
- Hearts: 5 max. Get them back every 45 minutes, by finishing quests, or in the Shop.
- Your hero: customize skin, hair, outfits, gear and backgrounds, with luxury items that shimmer. Your hero gets more muscular and leaner as you make progress.
- Pets that are happy when you eat well, drink water and finish quests, and sad when you don’t. Treats keep them happy.
- Profiles: motto, title, favorite exercise and banners. Friends see your hero, pet and motto.
- Notification box (bell): friend requests, duel challenges and party invites, plus friend codes. Push notifications are optional when you send.
- Badges for boss wins on each difficulty. Harder difficulties now give bosses more HP.
- Portions: S/M/L/XL, exact amounts in g, oz, cups or tbsp, and AI portion suggestions.
- Scanner: more accurate, smaller and faster, and runs the AI estimate automatically if you’ve added your key.
- Search millions of foods online, plus about 150 more cheeses, nuts, brand and fast foods.
- Water: bottle sizes, oz or ml, and a recommended goal.
- Daily motivation quotes from athletes and artists.
- Workout directions and camera tips for every move.
- Gold rewards are lower and shop prices are higher, so the best items take time to earn. Invited friends get gold but no XP.
- In-app Guide (Settings → Help). Double-tap no longer zooms.

## v15: Friend streaks and mutual friends (Nov 23, 2026)
- Workout streaks with each friend: a day counts when you both do 10+ good reps (any workout, boss fight, duel or circuit).
- 🔥 streak counts next to friends, with ⏳ when a streak is about to end.
- Streak card on each friend’s profile showing who has worked out today.
- Milestone rewards at 3, 7, 14, 30, 50, 100 and 365 days (up to 250 gold) and posts in the activity feed.
- Today shows a reminder when a friend streak ends tonight; reminders also send a 7 PM notification.
- Mutual friends on every friend’s profile, plus People you may know (friends of friends) with friend requests.
- Full patch notes are now in Settings → Help → Patch notes.

## v14: Duels, home workouts, invites (Nov 23, 2026)
- Duels: bet 25–250 gold on a 60-second rep battle with a friend. Winner takes all.
- 5 guided no-equipment circuits: Quick 7, Leg day, Core crusher, Upper body, Cardio burner.
- New exercises: burpees, high knees, mountain climbers, glute bridges and wall sits, each with badges.
- Invite your people: Messages, WhatsApp, share sheet, contacts (Android) or a phone number.
- 43 more foods.
- Nudge each friend once an hour and earn 5 XP per nudge (up to 25 a day).
- Pop-ups stop for good after two “Not now”s; the daily reward opens once a day.
- Fixed: a finished duel could pay out twice.

## v13: Daily rewards and cleaner tabs (Nov 22, 2026)
- Daily login reward with a 7-day calendar; day 7 adds an XP potion.
- Quest tab split into Bosses, Badges, Shop and Quests; Friends split into Challenge, Friends, Duels and Groups.
- Friendly pop-ups to add PlateScan to your Home Screen and turn on reminders.

## v12: Team fights and badges (Nov 22, 2026)
- Team boss fights with your group, live scoreboards and a 25% team bonus.
- Exercise badges from Bronze to Mythic; show 3 on your avatar.
- Lunges, sit-ups, jumping jacks and plank holds, with reps counted out loud.
- Monthly event boss with an exclusive badge.
- Style shop: avatar frames and app themes.
- AI portion estimates from photos, recipes, weekly meal planner with grocery list.
- Private progress photos, personal insights, CSV and PDF export.
- Friends activity feed with high-fives; meal, water and weigh-in reminders.
- Owner dashboard and a new app icon.

## v11: Navigation, suggestions, referrals (Nov 22, 2026)
- Quick actions on Today and a Help tab in settings.
- Suggestion box with a private inbox for the owner.
- Referral rewards: 250 gold + 300 XP for both people.
- 112 new foods, meal search and copy-yesterday.
- Levels rebalanced to take more XP.
- Offline and new-version banners.

## v10: Progress redesign (Nov 22, 2026)
- Progress tab with Food log, Trends and Body, a week strip, calendar and swipe between days.
- Meals grouped by Breakfast, Lunch, Dinner and Snack.
- Forms accept “185 lb”, 5'11", centimeters, commas and more.

## v9: Boss battles and friends (Nov 22, 2026)
- Boss battles with camera-checked reps, difficulties, gold and a shop.
- New fitness ranks with emblems.
- Friends, group chats, a fair weekly challenge and nudges.
- Works offline and loads faster; install guide in settings.

## v1–8: The beginning (Nov 2026)
- Photo food scanning, calorie and macro targets, accounts and sync.
- Food log, stats, XP and levels, dark mode and animations.
- Streak reminders, Home Screen widget, onboarding tour.
- Barcode scanning, fast food and drinks, meal editing.
- AI coach with human avatars, sounds and effects.
