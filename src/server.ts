import index from "./client/index.html";
import htmlShowcase from "./client/pages/html/index.html";
import preactShowcase from "./client/pages/preact/index.html";
import pluginsShowcase from "./client/pages/plugins/index.html";

const host = Bun.env.KOSTRA_HOST ?? "127.0.0.1";
const port = Number(Bun.env.KOSTRA_PORT ?? "3032");

const server = Bun.serve({
  hostname: host,
  port,
  routes: {
    "/": index,
    "/html": htmlShowcase,
    "/preact": preactShowcase,
    "/plugins": pluginsShowcase,
    "/kostra.css": () =>
      new Response(Bun.file(new URL("../public/kostra.css", import.meta.url).pathname)),
    "/healthz": new Response("ok\n", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    }),
  },
});

console.log(
  `kostra listening on http://${server.hostname}:${server.port}\n` +
    `  /         — intro + how to use\n` +
    `  /html     — plain HTML showcase\n` +
    `  /preact   — Preact showcase\n` +
    `  /plugins  — plugins showcase\n` +
    `  /healthz  — smoke endpoint`,
);
