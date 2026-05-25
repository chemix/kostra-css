# Handoff for Developer — Kostra

## What is ready

- Project directory: `/var/www/kostra`
- Minimal Bun/TypeScript package metadata and scripts.
- Placeholder Bun server in `src/server.ts` with:
  - `/` serving `src/client/index.html`
  - `/healthz` returning `ok`
- Placeholder client shell in `src/client/index.html` and `src/client/styles.css`.
- Empty `public/` and `tests/` directories for future assets/tests.
- `.env.example` with non-secret local defaults.

## Where to start

- Server entrypoint: `src/server.ts`
- Client placeholder: `src/client/index.html`, `src/client/styles.css`
- Project plan: `PLAN.md`
- Add tests in: `tests/`
- Add static assets in: `public/` if the final server chooses to serve them.

## Local run/check

```bash
cd /var/www/kostra
bun install
bun run dev
curl -sS http://127.0.0.1:3032/healthz
bun test
```

Expected health response:

```text
ok
```

## Deployment notes

No public vhost, nginx config, systemd unit, or secret file exists yet. Ask Architect to add those only after the app has a defined runtime port, health check, and exposure requirements.
