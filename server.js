#!/usr/bin/env node

// ListEase - a grocery list for one phone. Node standard library only, no dependencies.
// Caddy does HTTPS and the password. This serves the app and keeps the list on disk.

const http = require("http");								// Web server
const fs = require("fs");								// Files
const path = require("path");								// Paths

const PORT = process.env.PORT || 8080;							// Port to listen on
const FILES = path.join(__dirname, "public");						// Where the app lives
const DATA = process.env.STATE_DIRECTORY || path.join(__dirname, "data");		// systemd hands us /var/lib/listease
const LIST = path.join(DATA, "list.json");						// The list itself
const MAX = 64 * 1024;									// Biggest list we will accept

const TYPES = {										// Media type per file extension
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png"
};

fs.mkdirSync(DATA, { recursive: true });						// Make sure the list has somewhere to live

// ---- The list ------------------------------------------------------------

function load() {
  try {
    return fs.readFileSync(LIST, "utf8");						// The list, exactly as it sits on disk
  } catch (err) {
    return "[]";									// No file yet, so the list is empty
  }
}

function store(text) {
  const items = JSON.parse(text);							// Throws unless the phone sent json
  if (!Array.isArray(items)) throw new Error("not a list");				// Refuse anything that is not a list
  fs.writeFileSync(LIST + ".tmp", text, { mode: 0o600 });				// Write beside the list, owner only
  fs.renameSync(LIST + ".tmp", LIST);							// Swap it in, so a crash cannot leave half a list
}

async function read(req) {
  const chunks = [];									// Pieces of the list as they arrive
  let size = 0;										// How much has arrived
  for await (const chunk of req) {							// For every piece
    size += chunk.length;								// Count it
    if (size <= MAX) chunks.push(chunk);						// Keep it, while the list is a sane size
  }
  if (size > MAX) throw new Error("too big");						// Refuse a silly big list
  return Buffer.concat(chunks).toString("utf8");					// Glue the pieces back together
}

// ---- Serving -------------------------------------------------------------

function send(res, code, type, body) {
  res.req.resume();									// Swallow any body we did not read, or the socket resets
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" });		// The phone caches for itself
  res.end(body);									// Answer and hang up
}

function sendFile(res, url) {
  let name = url;									// What was asked for
  if (name === "/") name = "/index.html";						// The bare domain means the app
  const file = path.join(FILES, name);							// Look for it in public/
  if (!file.startsWith(FILES + path.sep)) {						// Someone is climbing out of public/
    send(res, 403, "text/plain", "no");
    return;
  }
  fs.readFile(file, function (err, data) {
    if (err) {
      send(res, 404, "text/plain", "not found");					// No such file
      return;
    }
    send(res, 200, TYPES[path.extname(file)] || "application/octet-stream", data);	// Here it is
  });
}

// ---- Requests ------------------------------------------------------------

const server = http.createServer(async function (req, res) {
  if (req.url !== "/api/list") {							// Everything else is an app file
    sendFile(res, req.url);
    return;
  }
  if (req.method === "GET") {								// The phone wants the list
    send(res, 200, "application/json", load());
    return;
  }
  if (req.method !== "PUT") {								// Nothing else is allowed
    send(res, 405, "text/plain", "no");
    return;
  }
  try {
    store(await read(req));								// Save what the phone sent
  } catch (err) {
    send(res, 400, "text/plain", "bad list");						// Nonsense, too big, or the phone hung up
    return;
  }
  send(res, 200, "text/plain", "saved");						// Tell the phone it is safe
});

server.listen(PORT, "127.0.0.1", function () {						// Only Caddy can reach us
  console.log("ListEase on 127.0.0.1:" + PORT + ", list in " + LIST);
});
