import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(process.cwd(), "out");

/**
 * BUG-002 PERMANENT FIX:
 * Next.js 16.5.3 static export writes nested RSC segment payloads into directories:
 *   out/men/__next.men/__PAGE__.txt
 *   out/admin/ceo/__next.admin/ceo/__PAGE__.txt
 * while the client router prefetches dot-delimited filenames in the route directory:
 *   out/men/__next.men.__PAGE__.txt
 *   out/admin/ceo/__next.admin.ceo.__PAGE__.txt
 *
 * This postbuild script materializes exact static copies at those dot-delimited paths
 * so plain static hosts (Vercel drag-and-drop, Netlify, S3, npx serve, Python http.server)
 * return HTTP 200 without any custom server rewrite rules.
 */
function walk(dir, callback) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      callback(full, entry.name);
      walk(full, callback);
    }
  }
}

function collectTxtFiles(dir, prefixSegs = [], acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTxtFiles(full, [...prefixSegs, entry.name], acc);
    } else if (entry.name.endsWith(".txt")) {
      acc.push({ full, segs: [...prefixSegs, entry.name] });
    }
  }
  return acc;
}

if (!fs.existsSync(OUT_DIR)) {
  console.error("fix-static-rsc: out/ directory not found");
  process.exit(1);
}

let copied = 0;
walk(OUT_DIR, (dirPath, dirName) => {
  if (!dirName.startsWith("__next.")) return;
  const parentDir = path.dirname(dirPath);
  const rootSeg = dirName.slice("__next.".length);
  const files = collectTxtFiles(dirPath, [rootSeg]);
  for (const file of files) {
    const flatName = `__next.${file.segs.join(".")}`;
    const dest = path.join(parentDir, flatName);
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(file.full, dest);
      copied += 1;
    }
  }
});

console.log(`fix-static-rsc: materialized ${copied} dot-delimited static RSC file(s) in out/`);
