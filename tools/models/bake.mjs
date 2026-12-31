// Turns downloaded models into the small files the road loads: node tools/models/bake.mjs GLB_FOLDER [name...]
// The work runs in a browser page, because that's where pictures can be redrawn.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const [, , source, ...only] = process.argv;
if (!source) throw new Error("usage: node tools/models/bake.mjs GLB_FOLDER [name...]");
const out = path.join(root, "public/models");
fs.mkdirSync(out, { recursive: true });

/** three.js no longer reads the old "specular glossiness" materials, so say the same thing the new way. */
function modern(glb) {
  const size = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + size));
  for (const m of json.materials ?? []) {
    const old = m.extensions?.KHR_materials_pbrSpecularGlossiness;
    if (old) m.pbrMetallicRoughness = { baseColorTexture: old.diffuseTexture };
    delete m.extensions;
  }
  delete json.extensionsUsed;
  delete json.extensionsRequired;
  const text = Buffer.from(JSON.stringify(json));
  const padded = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
  const head = Buffer.from(glb.subarray(0, 20));
  const rest = glb.subarray(20 + size);
  head.writeUInt32LE(padded.length, 12);
  head.writeUInt32LE(20 + padded.length + rest.length, 8);
  return Buffer.concat([head, padded, rest]);
}

const page = `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">import { bake, NAMES } from "/here/recipes.js"; window.bake = bake; window.names = NAMES;</script>`;
const folders = { "/three/": path.join(root, "node_modules/three/"), "/here/": here + path.sep, "/glb/": path.resolve(source) + path.sep };
const server = http.createServer((ask, answer) => {
  if (ask.url === "/") return answer.setHeader("content-type", "text/html").end(page);
  const [prefix, folder] = Object.entries(folders).find(([p]) => ask.url.startsWith(p)) ?? [];
  const file = folder && path.resolve(folder, ask.url.slice(prefix.length));
  if (!file?.startsWith(folder) || !fs.existsSync(file)) return answer.writeHead(404).end();
  if (file.endsWith(".js")) answer.setHeader("content-type", "text/javascript");
  const bytes = fs.readFileSync(file);
  answer.end(file.endsWith(".glb") ? modern(bytes) : bytes);
});
await new Promise((ready) => server.listen(0, ready));
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL });
try {
  const tab = await browser.newPage();
  tab.on("pageerror", (e) => console.error(e));
  await tab.goto(`http://localhost:${server.address().port}/`);
  await tab.waitForFunction("window.names");
  for (const name of only.length ? only : await tab.evaluate("names")) {
    const { shape, picture, about } = await tab.evaluate((n) => window.bake(n), name);
    fs.writeFileSync(path.join(out, `${name}.bin`), Buffer.from(shape, "base64"));
    fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(picture, "base64"));
    console.log(name, about, Math.round((shape.length + picture.length) * 0.75 / 1024), "KB");
  }
} finally {
  await browser.close();
  server.close();
}
