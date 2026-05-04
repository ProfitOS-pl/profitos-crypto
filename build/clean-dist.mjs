import { mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";

const distDir = new URL("../dist/", import.meta.url);
await mkdir(distDir, { recursive: true });

for (const entry of await readdir(distDir)) {
  await rm(join(distDir.pathname, entry), { force: true, recursive: true });
}
