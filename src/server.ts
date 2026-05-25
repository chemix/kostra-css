import index from "./client/index.html";

const host = Bun.env.KOSTRA_HOST ?? "127.0.0.1";
const port = Number(Bun.env.KOSTRA_PORT ?? "3032");

const server = Bun.serve({
  hostname: host,
  port,
  routes: {
    "/": index,
    "/healthz": new Response("ok\n", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    }),
  },
});

console.log(`kostra skeleton listening on http://${server.hostname}:${server.port}`);
