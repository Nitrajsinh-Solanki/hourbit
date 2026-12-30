import { spawnSync } from "node:child_process";
import { access, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const root = process.cwd();
const headSha = process.env.GITHUB_SHA || run("git", ["rev-parse", "HEAD"], root).stdout.trim();
let baseSha = process.env.LINT_BASE_SHA || "";

if (!baseSha || /^0+$/.test(baseSha)) {
  baseSha = run("git", ["rev-parse", headSha + "^"], root).stdout.trim();
}
if (!baseSha) {
  throw new Error("Could not determine the base commit for the lint comparison.");
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  return result;
}

const diff = run(
  "git",
  [
    "diff", "--name-only", "-z", "--diff-filter=ACMR",
    baseSha, headSha, "--",
    "*.js", "*.jsx", "*.mjs", "*.ts", "*.tsx",
  ],
  root,
);

if (diff.status !== 0) {
  throw new Error(diff.stderr || "Unable to determine changed source files.");
}

const files = diff.stdout.split("\0").filter(Boolean);
if (files.length === 0) {
  console.log("No application JavaScript/TypeScript files changed; lint regression check skipped.");
  process.exit(0);
}

const baselineRoot = await mkdtemp(path.join(tmpdir(), "hourbit-lint-"));
const baselineRepo = path.join(baselineRoot, "baseline");

try {
  const worktree = run(
    "git",
    ["worktree", "add", "--detach", "--quiet", baselineRepo, baseSha],
    root,
  );
  if (worktree.status !== 0) {
    throw new Error(worktree.stderr || "Could not create the base-revision worktree.");
  }

  await symlink(path.join(root, "node_modules"), path.join(baselineRepo, "node_modules"), "dir");

  const baselineFiles = [];
  for (const file of files) {
    try {
      await access(path.join(baselineRepo, file));
      baselineFiles.push(file);
    } catch {
      // Newly added files have no baseline diagnostics.
    }
  }

  function lint(cwd, changedFiles) {
    if (changedFiles.length === 0) return [];
    const eslintBin = path.join(cwd, "node_modules", "eslint", "bin", "eslint.js");
    const result = run(
      process.execPath,
      [eslintBin, "--format", "json", ...changedFiles],
      cwd,
    );

    if (!result.stdout.trim()) {
      throw new Error(result.stderr || "ESLint returned no machine-readable output.");
    }

    let reports;
    try {
      reports = JSON.parse(result.stdout);
    } catch {
      throw new Error("Could not parse ESLint JSON output: " + result.stdout.slice(0, 2000));
    }

    return reports.flatMap((report) => {
      const relativePath = path.relative(cwd, report.filePath).split(path.sep).join("/");
      return report.messages.map((message) => ({
        path: relativePath,
        severity: message.severity,
        ruleId: message.ruleId || "fatal",
        message: message.message,
        line: message.line || 0,
      }));
    });
  }

  const baselineMessages = lint(baselineRepo, baselineFiles);
  const currentMessages = lint(root, files);

  const fingerprint = (message) =>
    // Compare diagnostic text, not the code frame: moving lines above an
    // existing finding must not make that same finding look newly introduced.
    JSON.stringify([message.path, message.severity, message.ruleId, message.message.split("\n")[0]]);

  const baselineCounts = new Map();
  for (const message of baselineMessages) {
    const key = fingerprint(message);
    baselineCounts.set(key, (baselineCounts.get(key) || 0) + 1);
  }

  const currentCounts = new Map();
  const currentByKey = new Map();
  for (const message of currentMessages) {
    const key = fingerprint(message);
    currentCounts.set(key, (currentCounts.get(key) || 0) + 1);
    if (!currentByKey.has(key)) currentByKey.set(key, message);
  }

  const introduced = [];
  for (const [key, count] of currentCounts) {
    const added = count - (baselineCounts.get(key) || 0);
    if (added > 0) {
      const message = currentByKey.get(key);
      introduced.push({ ...message, count: added });
    }
  }

  const newErrors = introduced.filter((message) => message.severity === 2);
  const newWarnings = introduced.filter((message) => message.severity === 1);
  const existingErrors = currentMessages.filter((message) => message.severity === 2).length
    - newErrors.reduce((total, message) => total + message.count, 0);

  console.log(
    `Compared ${files.length} changed source file(s) with ${baseSha.slice(0, 8)}. ` +
    `Existing lint errors in those files: ${Math.max(0, existingErrors)}. ` +
    `New warnings: ${newWarnings.reduce((total, message) => total + message.count, 0)}.`,
  );

  if (newErrors.length > 0) {
    console.error("New ESLint errors were introduced:");
    for (const message of newErrors) {
      console.error(
        `  ${message.path}:${message.line}  ${message.ruleId}  ${message.message}` +
        (message.count > 1 ? ` (×${message.count})` : ""),
      );
    }
    process.exitCode = 1;
  } else {
    console.log("Lint regression check passed: no new ESLint errors.");
  }
} finally {
  run("git", ["worktree", "remove", "--force", baselineRepo], root);
  await rm(baselineRoot, { recursive: true, force: true });
}
