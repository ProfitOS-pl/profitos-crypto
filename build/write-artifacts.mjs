import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const bundlePath = new URL("../dist/profitos-crypto.iife.js", import.meta.url);
const bundle = await readFile(bundlePath);

const sha256 = createHash("sha256").update(bundle).digest("hex");
const sri = `sha384-${createHash("sha384").update(bundle).digest("base64")}`;

await writeFile(new URL("../dist/profitos-crypto.iife.js.sha256", import.meta.url), `${sha256}  profitos-crypto.iife.js\n`);
await writeFile(new URL("../dist/profitos-crypto.iife.js.sri", import.meta.url), `${sri}\n`);

console.log(`${sha256} ${sri}`);
