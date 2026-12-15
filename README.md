# Beaver Scouting

FTC 2026–27 match and pit scouting for the BeaverBots, split out from Beaver Tasks into its own site.

- Google sign-in, gated by the same Firebase `whitelist` / `superWhitelist` as Beaver Tasks
- **Scout** tab: match reports, pit reports, and match-schedule import
- **Summary** tab: per-team stats; superusers can delete reports
- Data lives under `scouting/` in the Realtime Database; actions are written to `logs`

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the Firebase config
npm run dev
```

Open http://localhost:3000 and sign in; you land on `/scouting`.

When deploying (e.g. Vercel), set the same `NEXT_PUBLIC_FIREBASE_*` variables, and add the new domain to Firebase Auth → Authorized domains.
