// End-to-end check of the server: node tools/smoke.js

const { spawn } = require("child_process");
const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");

const PORT = 8391;
const BASE = "http://127.0.0.1:" + PORT;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), "listease-"));

let bad = 0;
function check(name, ok, detail) {
  let line = ok ? "ok   " : "FAIL ";
  if (!ok && detail !== undefined) line += name + " -> " + JSON.stringify(detail);
  else line += name;
  console.log(line);
  if (!ok) bad++;
}

const get = (url) => fetch(BASE + url);
const put = (body) => fetch(BASE + "/api/list", { method: "PUT", body: body });
const list = () => get("/api/list").then((res) => res.json());

// fetch() tidies up odd paths, so send this one down a socket as it is
const raw = (line) => new Promise((resolve) => {
  const socket = net.connect(PORT, "127.0.0.1", () => socket.write(line + "\r\nHost: x\r\nConnection: close\r\n\r\n"));
  let out = "";
  socket.on("data", (d) => { out += d; });
  socket.on("close", () => resolve(out));
  socket.on("error", () => resolve(""));
});

function start() {
  const child = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
    env: { ...process.env, PORT: String(PORT), STATE_DIRECTORY: DATA },
    stdio: ["ignore", "pipe", "inherit"]
  });
  return new Promise((resolve) => child.stdout.once("data", () => resolve(child)));
}

const stop = (child) => new Promise((resolve) => {
  child.once("exit", resolve);
  child.kill("SIGTERM");
});

async function main() {
  let server = await start();

  try {
    check("starts with an empty list", (await list()).length === 0);

    const shopping = JSON.stringify([{ text: "two litres of milk", done: false }, { text: "jalapeño 🌶", done: true }]);
    check("a list can be saved", (await put(shopping)).status === 200);
    check("and comes back exactly as it went", JSON.stringify(await list()) === shopping);

    check("junk is refused", (await put("{oops")).status === 400);
    check("something that is not a list is refused", (await put('{"text":"milk"}')).status === 400);
    check("a silly big list is refused", (await put(JSON.stringify(new Array(20000).fill({ text: "x", done: false })))).status === 400);
    check("the list survived all that", JSON.stringify(await list()) === shopping);

    check("no other method works", (await fetch(BASE + "/api/list", { method: "POST", body: "[]" })).status === 405);

    check("the app is served", (await get("/")).status === 200);
    check("so is the service worker", (await get("/sw.js")).status === 200);
    check("so is the icon", (await get("/icon-180.png")).status === 200);
    check("missing files are 404", (await get("/nope.js")).status === 404);
    check("nothing outside public/ is served", /^HTTP\/1\.1 403/.test(await raw("GET /../server.js HTTP/1.1")));
    check("the app has no password of its own - that is Caddy's job", (await get("/api/list")).status === 200);

    await stop(server);
    server = await start();
    check("the list survives a restart", JSON.stringify(await list()) === shopping);
  } finally {
    await stop(server);
    fs.rmSync(DATA, { recursive: true, force: true });
  }

  console.log(bad ? "\n" + bad + " failing" : "\nall good");
  process.exit(bad ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
