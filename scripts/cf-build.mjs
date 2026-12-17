import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const hiddenDir = path.resolve('.cf-temp-excluded');
const targets = ['src/pages/admin', 'src/pages/api'];

function restoreHidden() {
  for (const rel of targets) {
    const srcPath = path.resolve(rel);
    const destPath = path.join(hiddenDir, path.basename(rel));
    if (fs.existsSync(destPath) && !fs.existsSync(srcPath)) {
      fs.renameSync(destPath, srcPath);
    }
  }
  if (fs.existsSync(hiddenDir)) {
    fs.rmSync(hiddenDir, { recursive: true, force: true });
  }
}

process.on('SIGINT', () => { restoreHidden(); process.exit(130); });
process.on('SIGTERM', () => { restoreHidden(); process.exit(143); });

restoreHidden();

try {
  fs.rmSync(path.resolve('dist'), { recursive: true, force: true });
  fs.mkdirSync(hiddenDir, { recursive: true });
  for (const rel of targets) {
    const srcPath = path.resolve(rel);
    if (fs.existsSync(srcPath)) {
      fs.renameSync(srcPath, path.join(hiddenDir, path.basename(rel)));
    }
  }
  execSync('npx astro build', { stdio: 'inherit', env: process.env });
} finally {
  restoreHidden();
}
