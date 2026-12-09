import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const files = new Map([
  ["/", ["index.html", "text/html"]],
  ["/index.html", ["index.html", "text/html"]],
  ["/app.css", ["app.css", "text/css"]],
  ["/app.js", ["app.js", "text/javascript"]],
  ["/map.js", ["map.js", "text/javascript"]],
  ["/factory.svg", ["factory.svg", "image/svg+xml"]],
  ["/CREDITS.md", ["CREDITS.md", "text/plain"]],
  ["/MAP-LICENSE.md", ["MAP-LICENSE.md", "text/plain"]]
]);

export function createMapServer() {
  return createServer(async (request, response) => {
    const route = request.url.split("?")[0];
    const asset = files.get(route);
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    if (!asset) {
      response.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(new URL(asset[0], import.meta.url));
      response.writeHead(200, {
        "Content-Type": asset[1] + "; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
      });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch {
      response.writeHead(500).end("Unable to load the requested asset.");
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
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
