#!/usr/bin/env node
import { spawn } from "node:child_process";
import { watch } from "node:fs";

const PKG_ROOT = new URL("..", import.meta.url).pathname;

function runOnce(cmd, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, {
      cwd: PKG_ROOT,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    p.on("error", reject);
    p.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`)),
    );
  });
}

const tsdown = spawn("tsdown", ["--watch"], {
  cwd: PKG_ROOT,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, BUILD_CLEAN: "false" },
});

function shutdown() {
  tsdown.once("exit", () => process.exit(0));
  tsdown.kill("SIGTERM");
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

let pending = false;
let running = false;
let debounceTimer = null;

async function regenerate() {
  if (running) {
    pending = true;
    return;
  }
  running = true;
  try {
    console.log("⟳ api-client dev: src/ changed, regenerating models");
    await runOnce("tsx", ["scripts/generate-source-models.js"]);
  } catch (err) {
    console.error("✗ api-client dev: generate-models failed:", err.message);
  }
  running = false;
  if (pending) {
    pending = false;
    regenerate();
  }
}

watch(`${PKG_ROOT}/src`, { recursive: true }, () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(regenerate, 150);
});
