import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";

const root = process.cwd();
const skillsRoot = join(root, "skills");
const bannedArchiveExtensions = new Set([".zip", ".tar", ".tgz", ".gz"]);
const textExtensions = new Set([
  ".cjs",
  ".dot",
  ".html",
  ".js",
  ".json",
  ".md",
  ".mjs",
  ".py",
  ".sh",
  ".svg",
  ".toml",
  ".ts",
  ".tsx",
  ".txt",
  ".yaml",
  ".yml",
]);
const files = listFiles(skillsRoot);
const archiveFiles = files.filter((file) =>
  bannedArchiveExtensions.has(extname(file).toLowerCase()),
);
const textFiles = files.filter((file) =>
  textExtensions.has(extname(file).toLowerCase()),
);
const lineCounts = textFiles
  .map((file) => ({
    file,
    lines: countLines(readFileSync(file, "utf8")),
  }))
  .sort((first, second) => second.lines - first.lines);
const totalLines = lineCounts.reduce((sum, entry) => sum + entry.lines, 0);
const largeSkillFiles = lineCounts.filter(
  (entry) =>
    relative(root, entry.file).split(/[\\/]/).at(-1) === "SKILL.md" &&
    entry.lines > 500,
);

console.log(`skills files: ${files.length}`);
console.log(`skills text lines: ${totalLines}`);
console.log("largest skill files:");
for (const entry of lineCounts.slice(0, 15)) {
  console.log(`${String(entry.lines).padStart(5)} ${relative(root, entry.file)}`);
}

if (largeSkillFiles.length) {
  console.log("large SKILL.md files over 500 lines:");
  for (const entry of largeSkillFiles) {
    console.log(`${String(entry.lines).padStart(5)} ${relative(root, entry.file)}`);
  }
}

if (archiveFiles.length) {
  console.error("archive files are not allowed in repo-local skills:");
  for (const file of archiveFiles) {
    console.error(`- ${relative(root, file)}`);
  }
  process.exitCode = 1;
}

function listFiles(directory) {
  const entries = readdirSync(directory, { withFileTypes: true });
  const result = [];

  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      result.push(...listFiles(path));
    } else if (entry.isFile()) {
      result.push(path);
    }
  }

  return result;
}

function countLines(text) {
  if (text.length === 0) return 0;

  const newlineCount = text.match(/\n/g)?.length ?? 0;
  return text.endsWith("\n") ? newlineCount : newlineCount + 1;
}
