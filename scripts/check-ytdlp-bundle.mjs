import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

// GitHub's Ubuntu runners must ship the standalone binary with both functions.
const binary = resolve("node_modules/youtube-dl-exec/bin/yt-dlp_linux");
execFileSync(binary, ["--version"], { stdio: "inherit" });

for (const route of ["url/resolve", "reddit/listing"]) {
  const trace = `frontend/.next/server/app/api/${route}/route.js.nft.json`;
  const { files } = JSON.parse(readFileSync(trace, "utf8"));
  if (!files.some((file) => resolve(dirname(trace), file) === binary)) {
    throw new Error(`Missing standalone yt-dlp in /api/${route} build trace`);
  }
}
