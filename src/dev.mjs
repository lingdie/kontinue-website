import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
let child;
let restarting = false;
let timer;
function start() {
  child = spawn(process.execPath, ['src/serve.mjs'], { cwd: root, stdio: 'inherit' });
  child.once('exit', () => {
    child = undefined;
    if (restarting) { restarting = false; start(); }
  });
}
function changed() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (child) { restarting = true; child.kill(); }
    else start();
  }, 100);
}
for (const dir of ['src', 'content/zh', 'content/en', 'assets', 'versions']) {
  watch(new URL('../' + dir + '/', import.meta.url), changed);
}
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => { child?.kill(); process.exit(); });
}
start();
