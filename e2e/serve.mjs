/**
 * Serves `out/` for the browser tests the way Cloudflare Pages does: with the
 * headers from `_headers`, the rules in `_redirects`, and `404.html`.
 *
 * ⚠️ The headers are the point. The CSP is the one part of this app that can be
 * wrong while every page still renders, and `next start` or a plain file server
 * would not send it.
 *
 * Handles only what our two files use: `/*` and `/prefix/*` patterns, and exact
 * redirects. HSTS is left out, since this is http://localhost.
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const ROOT = "out";
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2",
  ".wasm": "application/wasm", ".json": "application/json", ".txt": "text/plain",
};
const lines = (f) =>
  readFileSync(join(ROOT, f), "utf8").split("\n").filter((l) => l.trim() && !l.trim().startsWith("#"));

const headerRules = [];
for (const line of lines("_headers")) {
  if (!/^\s/.test(line)) headerRules.push({ prefix: line.trim().replace(/\*$/, ""), headers: [] });
  else {
    const i = line.indexOf(":");
    headerRules.at(-1).headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
  }
}
const redirects = lines("_redirects").map((l) => l.trim().split(/\s+/));

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  for (const { prefix, headers } of headerRules)
    if (url.pathname.startsWith(prefix))
      for (const [k, v] of headers) if (k !== "Strict-Transport-Security") res.setHeader(k, v);

  const rule = redirects.find(([from]) => from === url.pathname);
  if (rule) return res.writeHead(Number(rule[2] ?? 302), { Location: rule[1] + url.search }).end();

  const path = join(ROOT, normalize(decodeURIComponent(url.pathname)));
  const file = [path, join(path, "index.html")].find((f) => existsSync(f) && statSync(f).isFile());
  res.statusCode = file ? 200 : 404;
  const served = file ?? join(ROOT, "404.html");
  res.setHeader("Content-Type", TYPES[extname(served)] ?? "application/octet-stream");
  res.end(readFileSync(served));
}).listen(4173, "127.0.0.1");
