import { createReadStream, existsSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";

// Static file server for app/, started by Playwright's `webServer` config.
const root = join(import.meta.dirname, "../app");
const types: Record<string, string> = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
};

createServer((request, response) => {
	// "/" -> index.html, "/other" -> other.html
	const pathname = (request.url ?? "/").split("?")[0];
	const page = pathname === "/" ? "index" : pathname.slice(1);
	const path = join(root, extname(page) ? page : `${page}.html`);
	if (!existsSync(path)) {
		response.writeHead(404).end();
		return;
	}
	response.writeHead(200, {
		"content-type": types[extname(path)] ?? "application/octet-stream",
	});
	createReadStream(path).pipe(response);
}).listen(4173, "127.0.0.1");
