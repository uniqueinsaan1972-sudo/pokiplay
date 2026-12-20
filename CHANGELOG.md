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
