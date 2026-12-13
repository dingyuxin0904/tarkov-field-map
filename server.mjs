import { createServer } from "node:http";
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { build } from "vite";

const dist = new URL("./dist/", import.meta.url);
const types = {
  html: "text/html", css: "text/css", js: "text/javascript", svg: "image/svg+xml", md: "text/plain",
};

export function createMapServer() {
  const files = new Map([
    ["/", "index.html"], ["/index.html", "index.html"], ["/factory.svg", "factory.svg"],
    ["/CREDITS.md", "CREDITS.md"], ["/CREDITS.zh-CN.md", "CREDITS.zh-CN.md"], ["/MAP-LICENSE.md", "MAP-LICENSE.md"],
  ]);
  for (const entry of readdirSync(new URL("assets/", dist), { withFileTypes: true })) {
    if (entry.isFile() && /^[\w.-]+\.(js|css)$/.test(entry.name)) {
      files.set("/assets/" + entry.name, "assets/" + entry.name);
    }
  }
  for (const entry of readdirSync(new URL("maps/", dist), { withFileTypes: true })) {
    if (entry.isFile() && /^[a-z-]+\.svg$/.test(entry.name)) {
      files.set("/maps/" + entry.name, "maps/" + entry.name);
    }
  }

  return createServer(async (request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const file = files.get(request.url.split("?")[0]);
    if (!file) {
      response.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(new URL(file, dist));
      response.writeHead(200, {
        "Content-Type": types[file.split(".").at(-1)] + "; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://assets.tarkov.dev/maps/; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch {
      response.writeHead(500).end("Unable to load the requested asset.");
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await build();
  const port = Number(process.env.PORT || 4173);
  const server = createMapServer();
  server.on("error", (error) => {
    console.error("Unable to start the map server:", error.message);
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () => {
    console.log("Tarkov Field Map is ready at http://127.0.0.1:" + server.address().port);
  });
}
