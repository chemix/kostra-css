# Kostra implementation plan

## Current status

Infrastructure/project skeleton is prepared. Application concept and final feature logic are intentionally not implemented in this phase.

## Goal for the next Developer

Turn this skeleton into a small web mini-application. Keep the project lightweight and follow the local `/var/www` Bun pattern used by `webterm` and similar small services.

## Proposed next steps

1. Confirm the mini-application concept and user-facing flows.
2. Decide whether the frontend remains plain HTML/CSS or needs React/another client layer.
3. Add domain-specific modules under `src/` and tests under `tests/`.
4. Keep `/healthz` or equivalent smoke endpoint for future service checks.
5. When runtime behavior is known, ask Architect to add a systemd unit and nginx/vhost configuration if public access is required.

## Non-goals for this skeleton phase

- No final application logic.
- No database/schema decisions.
- No authentication/secrets.
- No nginx, TLS, DNS, or systemd deployment changes.
