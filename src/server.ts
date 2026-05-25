import index from "./client/index.html";
import htmlShowcase from "./client/pages/html/index.html";
import preactShowcase from "./client/pages/preact/index.html";

const host = Bun.env.KOSTRA_HOST ?? "127.0.0.1";
const port = Number(Bun.env.KOSTRA_PORT ?? "3032");

const server = Bun.serve({
  hostname: host,
  port,
  routes: {
    "/": index,
    "/html": htmlShowcase,
    "/preact": preactShowcase,
    "/healthz": new Response("ok\n", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    }),
  },
});

console.log(
  `kostra listening on http://${server.hostname}:${server.port}\n` +
    `  /         — intro + jak používat\n` +
    `  /html     — plain HTML showcase\n` +
    `  /preact   — Preact showcase\n` +
    `  /healthz  — smoke endpoint`,
);
