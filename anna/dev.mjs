// Starts the local Anna harness (`anna-app dev`) for this app.
// Pins the harness's Python runtime to 3.12: on newer Pythons (3.15) one of its dependencies
// (lxml) has no prebuilt Windows wheel and would need Visual C++ to compile.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const child = spawn("anna-app", ["dev", ...process.argv.slice(2)], {
  cwd: here,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, UV_PYTHON: process.env.UV_PYTHON || "3.12" },
});
child.on("exit", (code) => process.exit(code ?? 0));
