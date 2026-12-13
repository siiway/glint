# End-to-end checks

`scripts/` holds three Playwright scripts that drive a real browser against a
running dev server. They are the guardrail for the keyboard model, the layout
and the theme, which unit tests cannot reach.

```bash
bun run dev --port 5199     # in one shell
bun run test:e2e            # in another
```

| Script            | What it proves                                                                                                                                                                                                              |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `smoke.ts`        | Sign-in bounce, quick add, `j`/`k`/`x`, `?`, `Ctrl+K`, inline rename, settings cards, theme on reload, the drawer, the shared page, and that the console stays clean.                                                       |
| `interactions.ts` | Drag-and-drop below a row reorders it, `dd` asks first and keeps the focus, an unknown `@mention` still creates the todo, the palette stays closed after `Esc`, and a settings section survives a reload.                   |
| `visual-audit.ts` | The library's tokens reach the DOM: `--siiway-canvas`, `data-scheme`, 6px rows, 10px cards, 1px hairlines only, flat cards, a 2px focus ring, light/dark canvases, the 960px drawer, and no horizontal overflow on a phone. |

They need a session and an initialised instance. Seed one in the local
Miniflare state before the first run:

```bash
bunx wrangler kv key put "init:configured" "true" --binding KV --local
bunx wrangler kv key put "session:devsession" \
  --path /tmp/session.json --binding KV --local
```

where `/tmp/session.json` is a `SessionData` with a future `expiresAt` and at
least one team. The scripts then set `__Host-session=devsession` for
`localhost` — a `Secure` cookie, which Chromium accepts on localhost.

`BASE_URL` overrides the origin; `OUT` in `shots.ts` is where screenshots go.
