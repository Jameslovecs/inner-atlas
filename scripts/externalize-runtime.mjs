import { readFile, readdir, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
// ONNX Runtime already uses this pinned upstream CDN by default. Externalizing its
// otherwise-unused fallback asset also keeps individual files below static hosts'
// 25 MiB limit. No application data is included in these public asset requests.
const runtime = JSON.parse(
  await readFile("node_modules/onnxruntime-web/package.json", "utf8"),
);
const dir = "dist/assets";
const files = await readdir(dir);
for (const filename of files.filter((f) => f.endsWith(".wasm"))) {
  const original = filename.replace(/-[A-Za-z0-9_-]+\.wasm$/, ".wasm");
  const url = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${runtime.version}/dist/${original}`;
  let references = 0;
  for (const js of files.filter((f) => f.endsWith(".js"))) {
    const path = join(dir, js),
      content = await readFile(path, "utf8");
    if (content.includes(filename)) {
      await writeFile(path, content.replaceAll(filename, url));
      references++;
    }
  }
  if (!references)
    throw new Error(`Could not locate the runtime reference: ${filename}`);
  await unlink(join(dir, filename));
  console.log(`Externalized pinned runtime: ${original}`);
}
