# Kostra

Minimal Bun/TypeScript skeleton for a future small web mini-application.

This repository intentionally contains only project structure and a development placeholder. It does not implement the final application logic, public vhost, nginx configuration, systemd unit, or secrets.

## Prepared structure

```text
/var/www/kostra/
├── README.md
├── PLAN.md
├── HANDOFF.md
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
├── public/
├── src/
│   ├── server.ts
│   └── client/
│       ├── index.html
│       └── styles.css
└── tests/
```

## Development commands

```bash
cd /var/www/kostra
bun install
bun run dev
curl -sS http://127.0.0.1:3032/healthz
bun test
```

The default skeleton binds to `127.0.0.1:3032`. Override with `KOSTRA_HOST` and `KOSTRA_PORT` when needed.

## Scope notes

- The `/healthz` endpoint and placeholder HTML exist only to verify the skeleton can start.
- No production service is created yet.
- No public URL/vhost/nginx config is created yet.
- No secrets are present; keep local secrets in an untracked `.env` or a future root-owned env file if the app becomes a service.
