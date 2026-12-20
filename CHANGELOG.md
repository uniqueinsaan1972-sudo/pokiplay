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
