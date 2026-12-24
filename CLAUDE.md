# Valorant card game (working title)

A free, non-profit browser game about competitive Valorant. You scout real pro players, sign and sell them, build a five by role under a salary cap, and play one match a day through a season modelled on the VCT. Wins earn coins and scouting reports. At the end of the season you share an image of your run, then start again.

**Stage:** clickable prototype with real cards and simulated matches. There is no backend, account system or real opponents yet.

- Prototype artifact: https://claude.ai/artifact/F7UPmLzggUPYcFKvEsoRrt (built from `prototype/`)
- Screen designs: https://claude.ai/artifact/LW6xjA3aRjLqrqsMYtFbTs (editable canvas of every screen, desktop and phone). The user adjusts screens there by hand, so read its files before changing it, never overwrite their edits, and carry agreed changes into `prototype/`. It doesn't sync by itself.
- Design system artifact: https://claude.ai/artifact/UnSpHsnrUPQtt1DmtwjF7p (built from `design-system/project/`)
- GitHub: https://github.com/HenriqueDummer/vlr (private, the whole project). Pull before starting and push when done, so both computers match. Keep it private: it holds VLR photos, org logos and Riot map images.
- Context artifact: https://claude.ai/artifact/RBP6QaSQwCZim6pQAhzWwc (this file plus links to the design, built from `context/`). It doesn't sync by itself, so publish this file there again after changing it.

## Decided by the user

- Card game, not a draft (13x0.com.br already does that), trivia or manager game. No contracts, wages or changing prices.
- **Scouting replaced packs.** A report shows five players; you sign one, shortlist one or pass. You can also sell players, and benched players cost no salary.
- Squads reset every season. The season ends with a shareable recap image of the team's path.
- UI before the season simulator.
- Look based on Vercel's UI and Resend's design.
- Card design: **halftone**, the player's photo printed as fine dots in the rarity color, with stats shown on hover.
- **You represent a real org**, chosen from Riot's 32 partners for 2027 and 2028 (8 per region). Org logos use the same halftone effect, in white.
- **Full map veto, attack and defense, and map images** in every match.
- **LOCK//IN, Masters and Champions use the official VCT logos** in halftone, in their original colors (purple Masters, gold Champions). Only black lettering was recolored, to read on a dark page. The stages and cups keep our own drawings, with the stages in red.
- **A spy sells tips.** How the opponent plays is hidden until you pay for it. The spy is never tied to a real org or person, and its picture uses the logos' halftone effect.
- **Focused reports show the official Valorant role icons and VCT region logos** in halftone. Roles are white, or the rarity color when a card glows; regions keep their own colors. Flex and reports on anyone use our own icons.
- **Opening a report is interactive.** You tear it open and turn each card by dragging or pressing, with halftone light effects that grow with rarity.
- **Each round is one headline**, such as “Clean hit on A” or “aspas 4K”, because a full kill feed was too fast to follow. Highlights are bigger and stay longer, and your best rounds are listed after each map. Headlines play by themselves, with a pause button. Now and then your last player faces one, two or three opponents and you make the call. Opponents appear only by role, never as named players.
- **The interface borrows from shadcn/ui**, copied by hand into the prototype: a dropdown with icons for the scouting focus, a drawer for player details on phones, a confirmation before selling a legendary, and toasts. Move to React, Tailwind and the real components when building the actual game. Cards, reports, veto and other game pieces stay custom.
- VLR.gg gave permission by email to use its data and player photos because the project is non-profit.

## Working defaults (Claude's proposals, open to change)

- Season: 28 days. LOCK//IN 4 (the season opener, called Kickoff before), Masters 1 3, Stage 1 6, Masters 2 3, Stage 2 6, Champions 6. The top 4 qualify for the next Masters or Champions; everyone else plays a smaller cup.
- Five slots: duelist, initiator, controller, sentinel, flex. Any card can play flex, and flex cards can play any role. Salary cap: 300, counting only the five. Salaries rise gently above rating 85 so a star is worth signing.
- Chemistry: +12 per pair of teammates, +5 per pair from the same region, up to 100.
- Match: best of three with the VCT veto: ban, ban, pick, pick, ban, ban, and the last map decides. The higher-placed team goes first. Whoever didn't pick a map chooses the starting side; on the last map, the team that went first does.
- Sides: 12 rounds each, then overtime swaps every round. Leading by 3 or more at halftime gives momentum. Attack uses firepower, entry and support; defense uses support, consistency and clutch.
- Plans: one for attack and one for defense, changeable at halftime and between maps. Fast hits beat early fights, slow default beats retakes, fakes beat site holds; early fights beat slow default, site holds beat fast hits, retakes beat fakes. Always tell the player why they won or lost.
- Clutch moments: at most one a half, in close games, and always on a tight match point. Each call uses one stat (firepower, clutch or support) and beats one thing the opponents can do. The player sees two things they could be doing, never which is true: half the time one is likelier (70%), otherwise it’s even and the stats should decide. The result says what they did. The best calls are worth a bit under one win a season; random ones change nothing. Skipping makes random calls.
- An ordinary round shows for 3 seconds and a highlight for 4.5, or 1.5 and 2.8 with Faster on, which the game remembers. A headline gives away a plan that counters yours at most once a half. Kills are still simulated: kills, deaths and the MVP come from the rounds played.
- Spy tips: 50 coins for one team's favorite attack and defense plans, true all season. Sold before each map and at halftime. Losing to a counter also reveals a plan. In simulations, always countering is worth about 3 wins a season.
- Maps: the seven from Champions 2026, with that event's real attack win rates from VLR. The two stats each map rewards are our own choice.
- Reports: one per win and one when an event starts. One of the five is always rare or better, players come out in random order, a legendary is guaranteed within 10 reports, and choosing a role or region costs 100 coins. Coins are never sold for real money.
- Signing fees: common 100, rare 250, epic 600, legendary 1,500. Selling returns half. A sale is blocked if the rest couldn't field a legal five.
- Roster: 10 players, so 5 on the bench. Each season starts with a free five and 300 coins.
- Shortlist: one player, kept until you play the first match of the next event.
- Income: 100 coins for a win, 50 for a loss, and 600, 400 or 200 for finishing 1st, 2nd or in the top 4.
- Balance, from 300 simulated seasons: about 18 wins in 28 with good choices, 12 to 13 with random ones, 7 signings, and a legendary signed in under half of seasons.
- The org is chosen before the first match of each season and doesn't change ratings. Any org can sign any player.
- Opponents are the other partner orgs: regional rivals in LOCK//IN and both stages, all four regions in Masters, Champions and cups. Their strength and style are random each season and say nothing about the real teams.

## Design rules

- Dark only. Black, white and gray interface; **color means rarity and nothing else**, except green and red beside the words Win and Loss, the three official event logos, the map images, soft red on banned maps, the red Stage 1 and Stage 2 icons, and the region logos.
- Rarity also shows as one to four filled dots, for color-blind players.
- Geist and Geist Mono. Newsreader only for one big moment per screen.
- Comparing two teams: you on the left, them on the right, numbers at the ends, bars growing from the middle. Bright means ahead, gray means behind.
- Toasts say what just happened. Problems the player must fix stay on the page.
- One primary button per screen, thin borders instead of shadows, sentence case, no emoji.
- Must work at 390px wide, with 44px touch targets. Hover is never the only way to reach something: tapping a card opens its details.
- No agent art, and no Riot branding beyond the three event logos, the role icons, the region logos and the map images, which keep their original colors under a light dot screen (banned maps turn red). Org logos are allowed, always white or gray: dots above 48px, solid `mark` below. Our own event drawings stay white or gray, except the red stage icons.
- The full rules are in `design-system/project/README.md`.

## Files

| Path | What it is |
|---|---|
| `data/cards.json`, `data/cards.csv` | The 100 cards. Generated, so change the scripts, not these |
| `data/cache/`, `data/photos/` | Saved VLR pages and original photos |
| `prototype/game.js` | Game rules: scouting, transfers, chemistry, matches, season |
| `prototype/app.js`, `style.css` | Screens and layout |
| `data/events/` | The official event logos as the user supplied them |
| `prototype/emblems.js` | Shows each event's logo or drawing. Without `event-logos.js` it falls back to our drawings for every event |
| `prototype/effects.js` | The light, sparks and build-up when a card is revealed |
| `prototype/designs.js`, `designs.css` | The six card designs; halftone is the default |
| `data/orgs.json`, `data/logos/` | The 32 orgs and their original logos. Generated by `scripts/fetch_logos.py`, which holds the list |
| `data/art/spy.png` | The spy picture the user supplied; `build_logos.js` turns it into dots. Its license is unknown, so check it before a public launch |
| `data/scout/` | Role icons and region logos as the user supplied them, which belong to Riot |
| `data/maps/` | Original map images, which belong to Riot |
| `prototype/system.css`, `cards.js`, `maps.js`, `orgs.js`, `event-logos.js`, `scout-art.js`, `photos.js`, `photo-dots.js` | Generated, do not edit |
| `design-system/project/` | Tokens, components and fonts |

The prototype is plain HTML, CSS and JavaScript with no build step. State is kept in localStorage.

## Commands

Run from the project folder:

```bash
python3 scripts/parse_vlr.py            # cached VLR pages -> data/appearances.json
python3 scripts/build_cards.py          # -> data/cards.json and cards.csv
python3 scripts/check_cards.py          # checks every card against the cached pages
python3 scripts/fetch_photos.py         # downloads any missing photos, slowly
node scripts/build_photos.js <path to the playwright package>   # -> photos.js and photo-dots.js
python3 scripts/fetch_logos.py          # -> data/orgs.json, downloads any missing logos
node scripts/build_logos.js <path to the playwright package>    # -> orgs.js
node scripts/build_events.js <path to the playwright package>   # -> event-logos.js
node scripts/build_scout.js <path to the playwright package>    # -> scout-art.js
python3 scripts/fetch_maps.py           # downloads any missing map images
node scripts/build_maps.js <path to the playwright package>     # -> maps.js
python3 scripts/build_prototype.py      # -> system.css, cards.js and fonts
python3 -m http.server -d prototype     # open the prototype at localhost:8000
```

**Test a match** in the footer starts at round 1 on a copy of the season, with a random veto and plans, and saves nothing.

After changing the prototype, test it in a browser at phone and desktop widths, then update the existing artifact instead of creating a new one.

## Card data

- Source: the 18 Masters, LOCK//IN and Champions events from 2021 to 2026. Each card is one player at one event.
- 20 cards per role: 11 legendary, 20 epic, 30 rare, 39 common.
- Ratings are our own: performance against others at the same event, partly adjusted for role, plus a bonus for a deep run.
- **From memory, needs the user's review:** the 12 IGL labels (`igl_unverified`).
- **Estimated:** ratings of the 6 Masters Shanghai 2024 cards, because VLR has no player ratings for it.
- Demon1, peri and NoMan have no photo on VLR, so their cards show a stat dot pattern.
- VLR shows current names. Old ones are restored in `scripts/teams.py` (FNS, DRX).

## Rules to respect

- Keep VLR requests slow, one at a time and cached.
- The VLR permission depends on the project being non-profit. If ads, donations or sales come up, say it may no longer apply.
- Riot's fan project policy bars its IP, such as maps, characters and logos, in games and apps. The prototype uses three official event logos, role icons, region logos, real map names and images, agent names and "Valorant" in its title. **Settle this before any public launch**, by getting Riot's written permission or using our own names.
- Org logos are trademarks of the orgs. VLR's permission covered data and player photos, not logos, so **ask the orgs or drop the logos before a public launch**, and remove any org that asks.
- VLR may not own every photo, and players have rights over their image. Remove a player who asks.

## Open questions

- Should the recap image use halftone portraits? It still uses black-and-white photos.
- Real opponents: when, and do matches then run at a fixed time?
- Final name, and the Riot question above.
- Is the difficulty right with real players? It has only been tuned with simulations.
- The design system artifact still describes packs and the older dot-pattern card.

Keep this file short. When a decision changes, update it here instead of adding a history.
