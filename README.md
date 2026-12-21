# POKIPLAY — Play. Laugh. Repeat.

Social party-games app: Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · Framer Motion · Lucide.
White + glass + vibrant colour design, mobile-first (iPhone-style floating glass tab bar), 17 pages, 17 playable games.

## Admin panel (`/admin`)
Open `/admin`. First visit asks you to create an admin passcode (demo mode), then you get:
- **Game content** – edit everything the games use: tongue twisters, reverse-audio tunes (note notation with forward/reversed preview), dares, voice phrases, emoji puzzles, riddles, categories, filters, word lists, timers and rules. Lists keep a minimum size and invalid edits are refused, so a game can't be broken. Export/import as JSON, reset to defaults.
- **Games** – switch games on/off for all players, choose the featured game.
- **Users** – search/filter, details, ban (reason + 1d/7d/30d/permanent), unban, notes, moderator role, CSV export. Banned players are signed out within ~8 s and can't log in.
- **Identity** – players submit document type, legal name and last 4 digits from Settings → Account; you approve/reject with a note; approved players get a ✔.
- **Audit log** – every admin action, exportable.

**Honest limits:** in demo mode the passcode is only a client-side gate, and users/bans/content live in this browser's localStorage, so changes are not shared between devices. For real use add Supabase keys, run `supabase/schema.sql` (adds roles, ban/identity columns, `game_content`, `audit_log`, `is_admin()` + RLS) and promote your account with `update profiles set role='admin' ...`. The Supabase code paths are written but untested without keys. No ID images are collected; add storage + a review flow before verifying real documents.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
# production check
npm run build && npm start
```

Open it on your phone (same Wi-Fi) or in Chrome DevTools → mobile view. No keys needed: it runs in **Demo Mode**.

First launch: Splash → Onboarding → "Continue as guest" (or sign up; demo verification code is `123456`).

## What's real vs. demo

| Area | Status |
|---|---|
| 17 games, turns, timers, scoring, results, restart, achievements, stats | Real, fully playable (pass-and-play on one device) |
| Rooms / lobby (code, ready, host transfer, bots, join/leave toasts, spectators) | Real, live-synced across **tabs/windows of one browser** (localStorage + `storage` events). Open the invite link in a second tab to test. |
| Auth (sign up, login, forgot, verify, profile setup) | Demo accounts stored on-device (SHA-256). With Supabase keys the same functions call `supabase.auth`. |
| Friends, notifications, leaderboard rivals | Seeded demo data; your own points/stats are real |
| Multi-**device** realtime | Needs Supabase: add keys to `.env.local` (see `.env.example`), run `supabase/schema.sql`, then swap the storage calls in `src/features/rooms/rooms.ts` for Supabase Realtime (the interface is `loadRoom / saveRoom / useRoom / usePresence`). |

## Brand
The identity is documented in [`docs/BRAND.md`](docs/BRAND.md): **Aqua Pop** palette, Poki the cat mascot (6 expressions), wordmark, icon rules.
`src/components/cards/Logo.tsx` is the single source for the logo (`LogoMark`, `Mascot`, `Wordmark`, `Logo`); source SVGs are in `/brand`.
Static assets: `src/app/icon.svg` (favicon), `src/app/apple-icon.png`, `public/icons/*` (PWA), `public/og.png` (share image).
The logo is an original design that has **not** been trademark-checked.

## Deploy (Vercel)
1. Push the project to GitHub and import it in Vercel (framework: Next.js, no extra settings).
2. Optional env vars: `NEXT_PUBLIC_SITE_URL` (your Vercel URL, for share previews), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Deploy. On iPhone: open in Safari → Share → **Add to Home Screen** (uses the PWA manifest + apple-touch icon).

## Mic / camera
Voice and camera games ask for consent first (`PermissionGate`), process everything on-device, and always offer a manual alternative (friends rate with stars). Speech scoring uses the browser Web Speech API (best in Chrome/Safari); camera and mic need HTTPS or localhost.

## Structure
```
src/
  app/            routes: (main) shell pages, (play) immersive gameplay/results, auth, onboarding
  components/     layout · navigation · buttons · cards (GameArt, GameCard…) · modals · animations · games/GameRunner
  features/       authentication · rooms · players
  games/          17 independent modules (finger-picker … reverse-relay) + registry + shared hooks
  config/         games.ts (all 17 definitions), theme.ts, achievements.ts
  lib/            store (state), sound (WebAudio sfx), speech, auth, supabase, utils
supabase/schema.sql   tables, RLS and realtime for going live
docs/POKIPLAY-all-screens.png   overview of every screen
```

### Adding a game
1. Add its metadata to `src/config/games.ts`.
2. Create `src/games/<name>/index.tsx` exporting a component `({ ctx, game })` that renders **one turn**, calls `ctx.award(playerId, pts)` and `ctx.finishTurn()`.
3. Register it in `src/games/registry.ts`.

## Fonts & emoji
Manrope (headings), Inter (body), JetBrains Mono (timers) are bundled via Fontsource — no network needed. Emoji use the device's native set (Apple emoji on iPhone) with Noto Color Emoji as a fallback elsewhere.

## Known limits
- Illustrations are original CSS/SVG + emoji compositions, not commissioned 3D art. Drop in your own images by replacing `GameArt`.
- Privacy Policy / Terms are starter text — have them reviewed before launch.
- Real-time play across different phones requires the Supabase step above.


## Admin: game images
Admin → Content → choose a game → **Game image**. Recommended 1600×1000 px (16:10), PNG/JPG/WebP. With Supabase, run the "GAME IMAGES" block at the end of `supabase/schema.sql` once (creates the public `game-art` bucket with admin-only writes). In Demo Mode images are saved in that browser only.

## About the developer
Edit `src/config/developer.ts` (name, story, thanks, social links). Page: `/developer`.


## Admin controls (summary)
| Admin page | Controls |
|---|---|
| Badges | badge name, symbol, tier, level, mission, target, prize, bonus points, visibility |
| Game sections | section names, order, visibility, which games appear in each |
| Game content → (game) → Game image | picture per game (replaces the emoji) |
| Users | ban (reason + days or permanent) and lift ban; real users when Supabase is configured |
| Inbox | player feedback and reports |

## Supabase setup order
1. Run `supabase/schema.sql` (the whole file, once). 2. Make yourself admin (`update profiles set role='admin' where id='<your uid>'`). 3. Add the env vars. The last blocks of the file create the `game-art` bucket, a profile row for every sign-up, `bans` and `inbox`.
