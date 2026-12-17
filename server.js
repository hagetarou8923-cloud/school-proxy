import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { hostname } from "node:os";

import express from "express";
import { uvPath } from "@titaniumnetwork-dev/ultraviolet";
import { epoxyPath } from "@mercuryworkshop/epoxy-transport";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicPath = join(__dirname, "public");

const app = express();
app.disable("x-powered-by");

// Site files are mounted first so public/uv/uv.config.js overrides the vendor copy.
app.use(express.static(publicPath));
app.use("/uv/", express.static(uvPath));
app.use("/epoxy/", express.static(epoxyPath));
app.use("/baremux/", express.static(baremuxPath));

app.get("/healthz", (_req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

app.use((_req, res) => {
  res.status(404).sendFile(join(publicPath, "404.html"));
});

// Caps are per Wisp connection; they stop one client from parking thousands of streams.
wisp.options.stream_limit_per_host = 64;
wisp.options.stream_limit_total = 512;

const server = createServer();

// Epoxy relies on SharedArrayBuffer, which needs both COOP and COEP on every response.
server.on("request", (req, res) => {
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
  app(req, res);
});

server.on("upgrade", (req, socket, head) => {
  if (req.url?.endsWith("/wisp/")) {
    wisp.routeRequest(req, socket, head);
    return;
  }
  socket.destroy();
});

const port = Number.parseInt(process.env.PORT ?? "", 10) || 8080;
const host = process.env.HOST || "0.0.0.0";

server.listen({ port, host }, () => {
  const address = server.address();
  console.log("Listening on:");
  console.log(`\thttp://localhost:${address.port}`);
  console.log(`\thttp://${hostname()}:${address.port}`);
});

function shutdown(signal) {
  console.log(`${signal} received: closing HTTP server`);
  server.close(() => process.exit(0));
  // Hard exit if a proxied stream refuses to drain.
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
