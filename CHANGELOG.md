## v7 — premium home, 3D emoji, friend safety tools, new Finger Picker
- **Home (phone)** rebuilt to the new design: soft aqua welcome panel (avatar with online dot, verified tick, ID, "N new" pill with waving hand), Create room / Join room cards, Games / Wins / Points stats, "See the leaderboard", a "Game of the day" card with curved art, a swipeable Continue playing row (next card peeks in), tactile press states.
- **3D game emoji**: `Emoji3D` (trophy, controller, star, door and red-controller tiles, flame, waving hand, verified seal, comedy/tragedy masks) drawn as crisp SVG. Motion: hand waves on tap, trophy bounces and star sparkles when wins/points change, controller tilts, flame flickers. The verified tick is now the glossy seal everywhere. Reduced-motion is respected.
- **Bottom nav**: active tab icon filled turquoise; notification badge pops on change.
- **Friends**: no more inline Chat/Remove buttons. Tap a friend = open chat; **hold** (or right-click) = Chat, Delete chat, Unfriend, Block, Report. Same menu from the chat screen's ⋮ button and by holding a conversation in the Chats list. Destructive actions ask to confirm; Report asks for a reason. Blocked players can be unblocked in Settings → Privacy.
- **Server (Supabase)**: `supabase/migration-4.sql` — `blocks`, `chat_clears` (delete chat for me only), `block_user`, `unblock_user`, `my_blocks`, `clear_chat`; `send_message` and `friend_request` now refuse blocked players; chat list/thread/unread respect "Delete chat".
- **Finger Picker** redesigned: a tall near-full-screen touch area, a glowing coloured finger per player, a 3-second hold with a filling ring and big 3-2-1 countdown (any finger added or lifted restarts it), haptics + sounds, a colour flood from the picked finger, and a polished dare card.
- **Rooms**: players can re-enter their own room after it started; double-tap on Join is ignored; Create asks you to log in instead of doing nothing.

Not verified: nothing was built or run here (no network). iPhone Safari has no vibration API (haptics only on Android).

## Admin tools, blue tick, leaderboard control, friend chat
- **Run `supabase/migration-3.sql`** (after migration-2.sql).
- **Admin Users page shows real players** (bug fix: the list was being wiped right after loading). Each player: username, player ID, email, points, games, wins, last seen, last-7-days chart, ban status.
- **Player tools in the admin:** blue tick, hide from leaderboard, gift a frame, give points, send a message (shows in their notifications), temporary / permanent ban.
- **Admin > Leaderboard:** Today / week / month / all-time, remove (hide) a player, give points, "Make #1", find a player by ID.
- **Blue tick** shows after the name on the leaderboard, friends, chat, home and profile.
- **Chat:** friends can message each other (Telegram style: bubbles, sent/read ticks, online status, quick emojis). Chat icon with unread count in the top bar, "Chat" button on each friend.
- Typecheck and `next build` pass. Not tested on a phone or against a live Supabase project.

## Accounts, UID, real leaderboard, mobile thumbnails, Finger Picker v2
- **Run `supabase/migration-2.sql` once** (Supabase > SQL Editor). It adds player UIDs (admin = 1, then 2, 3, 4 ...), real usernames (no `_abc` suffix), profile-picture privacy, picture upload for other players, friends by UID/username, and the leaderboard functions.
- **Thumbnails on every device:** the app now downloads the admin's content from Supabase on start, on focus and every minute. Before, `pullRemoteContent()` was never called, so only the admin's own browser had the art.
- **New accounts start at 0:** stats now belong to one account. Logging into a different account on the same browser no longer inherits the old points, games, wins, badges and frames. Points/games/wins are restored from the server on a new phone.
- **No email verification:** sign up signs you straight in. Username is checked for availability. Browser is asked to save the password.
- **Leaderboard:** shows UID, profile pictures (unless the player hid theirs), real data only. A player with 0 points is not listed.
- **Profile:** shows the player ID with a copy button, and a switch to show/hide the picture on the leaderboard.
- **Friends:** search by UID or username, send / accept / remove requests (needs migration-2.sql). Chat is not built yet.
- **Home (phone):** compact gradient header with Create/Join cards and stats.
- **Finger Picker:** no rounds, no turns. Setup gives every player a random colour. Everyone touches the same screen, hold still 1.5 s, one finger is picked for the dare.
- Typecheck and `next build` pass. Not tested on a phone or against a live Supabase project.

## Real leaderboard + Ranks tab on mobile
- **No more fake players.** The demo rivals (Maya, Jules, Kai…) are gone. The board only lists real players.
- **Daily / Weekly / Monthly / All-time** now each use their own period points (a per-day points ledger in `stats.daily`). Before, every tab showed the all-time total.
- **Points never go down:** ledger only adds, the store only raises points, and (Supabase) a new phone or cleared browser restores your total from the server.
- **Shared board with Supabase:** each finished game is saved to `results`; `leaderboard_top()` ranks everyone. Run the new SQL at the end of `supabase/schema.sql`. Banned players are hidden.
- **Mobile:** new Ranks (trophy) tab in the bottom bar.
- Guests are not ranked on the shared board (no account); Demo Mode shows only this device's player.
- Friends tab removed from the leaderboard (friends are still demo data).
- Typecheck and `next build` pass. Not tested in a browser or against a live Supabase project.

## Profile system, badges & frames, settings hub, game sections, ban notice
- **Profile picture from the gallery** (resized to a 256px square in the browser, never uploaded). Edit profile → "Choose from gallery".
- **Badges (admin-defined):** Admin → Badges. Each badge has a symbol, tier colour (Rookie → Mythic), level 1–9, a mission (what counts + target), prize text and bonus points. Players earn them automatically after a game or when opening their profile, and can show one in the top-right corner of their picture (also on the leaderboard).
- **Frames:** Copper (5 games) → Bronze 10 → Silver 25 → Gold 50 → Platinum 100 → Diamond 250 → Master 500 → Beast 999, plus Champion (50 wins) and Top 10 (leaderboard). Premium tiers have animated rings. Best unlocked frame is auto-equipped; players can pick or turn it off.
- **Profile page:** hero with frame + badge, stat tiles, and an animated accordion: Achievements, Frames, Top playing games, Recent game history (opening one collapses the others).
- **Leaderboard:** frames + badges on every row, gold/silver/bronze podium and top-3 rows.
- **Settings is now a hub:** Account, Profile, Privacy, Notifications, Sound, Appearance, Accessibility, Help and support, About the developer, then Feedback and Report a problem. Each opens its own page (`/settings/<section>`).
- **Feedback & reports** go to the admin **Inbox** (Supabase `inbox` table; in Demo Mode this browser only).
- **Game sections** (Popular, Top picks, Best with cousins, New & fresh…) are controlled from Admin → Game sections: rename, reorder, hide, add, choose games. Shown on the Games page and Home.
- **Ban notice:** a banned player sees a full-screen notice that cannot be closed (reason, date issued, duration/end date, case ID, appeal link, log out). With Supabase, bans are stored in a private `bans` table and checked every 30 s; Admin → Users now lists real Supabase profiles and writes bans/lifts to it.
- **Home** rebuilt mobile-first (greeting + profile picture, two big buttons, stats strip, swipeable rows).
- Supabase: new SQL (profile row on sign-up, `bans`, `inbox`) — see `supabase/schema.sql` (end of file).
- With Supabase on, identity verification is hidden (identity details must not be stored in the public `profiles` table) and "Delete user" must be done in the Supabase dashboard.

Not verified: nothing here was built or run in the authoring sandbox. Leaderboard rivals are still demo data; real leaderboards, friends and cross-device profile pictures need more Supabase work.

## Admin game images + About the developer
- **Admin → Content → (pick a game) → "Game image":** upload a picture per game (drag & drop or file picker). It replaces the emoji artwork everywhere: library cards, game page, room game picker, join page, profile, admin lists. "Use emoji again" restores the default. Images are resized to ≤1280px and compressed to WebP in the browser.
- **Storage:** Demo Mode keeps the image in this browser only; with Supabase it uploads to the public `game-art` Storage bucket (SQL at the end of `supabase/schema.sql`) so every player sees it.
- New `GameIcon` component (image or emoji) used for small game icons; `GameArt` shows the image full-bleed (object-cover, so 16:10 / 4:3 / 1:1 crops all work).
- **New page `/developer`** ("About the developer") with the story behind POKIPLAY, a timeline, special thanks and tech list. Text lives in `src/config/developer.ts`. Linked from About & support (card) and Settings → Help and support.
- About page copy updated to 17 games.

## New game: Reverse Relay (17th game)
- Speaker records a line while the guesser is out of the room → guesser hears it **reversed**, copies the sounds into the mic, and hears **their copy flipped back** (it should sound like the original if they copied well) → guesser guesses → real line plays → speaker judges (Nailed +3/+2, Close +1/+1, Missed 0).
- 100% on-device: MediaRecorder → Web Audio (decode, trim silence, normalise, reverse). Nothing uploaded or stored; clips are discarded at the end of the turn. Mic consent via `PermissionGate`.
- Works with any language (Roman Hindi/Urdu, English…). No-mic version: the speaker reads the phrase's spelling backwards out loud.
- Admin: Games → Content → "Reverse Relay" lets you edit the idea lines (`relay`).
- Files: `src/games/reverse-relay/{index.tsx,audio.ts}`, registry + `games.ts` entry, `RELAY_DEFAULT` + `relay` content key.
- **Not tested on real devices** — see README "Untested".

# Changelog

## Compatibility & reliability fixes (static review — not run)
- **Audio (iOS/Android):** audio now unlocks on the first touch/click/key, resumes after iOS "interrupted" and tab switches, and sound effects are scheduled only on a running clock. Fixed a likely `RangeError` when the volume slider is at 0. Audio nodes are disconnected when finished; audio errors can no longer break a game.
- **Reaction Race:** playable from the keyboard (Space/Enter); pausing no longer lets the screen turn green unnoticed; the clock starts at the painted frame; "TAP NOW" text now meets contrast.
- **Finger Picker:** virtual-finger IDs can't collide; the helper button is now labelled "Add a finger (no touchscreen)".
- **Rooms storage:** one corrupt room can't crash the lobby or hide other rooms; abandoned rooms expire after 24 h.
- **Admin:** re-themed to Aqua Pop (badges, charts, focus rings). The admin passcode in demo mode is only a client-side gate — see README.

## Brand refresh — Aqua Pop + Poki
- New identity: Aqua `#17D4C0` replaces lime as the brand colour; Sunshine yellow added as the "Battle" category colour.
- New logo system in `src/components/cards/Logo.tsx`: `LogoMark` (cat head icon), `Mascot` (Poki, 6 moods), `Wordmark`, `Logo`.
- Splash, onboarding and About use Poki; favicon, apple-touch icon, PWA icons and Open Graph image regenerated.
- Added PWA manifest (`src/app/manifest.ts`), richer metadata (title template, Open Graph, Twitter), `NEXT_PUBLIC_SITE_URL`, `.gitignore`.
- Accent key `lime` renamed to `brand`; previously saved `lime` accents/avatars fall back to `brand` automatically.
- Docs: `docs/BRAND.md`, README brand + Vercel deploy sections.

Not done / not verified: nothing in this release was built or run (no network in the authoring sandbox) — run `npm install && npx tsc --noEmit && npm run build` first. `docs/POKIPLAY-all-screens.png` still shows the old lime design.
