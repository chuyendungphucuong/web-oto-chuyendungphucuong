import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const isCf = Boolean(process.env.WORKERS_CI || process.env.CF_PAGES || process.env.CF_BUILD);
const hiddenDir = path.resolve('.cf-temp-excluded');
const targets = ['src/pages/admin', 'src/pages/api'];
const moved = [];

try {
  if (isCf) {
    fs.rmSync(path.resolve('dist'), { recursive: true, force: true });
    fs.mkdirSync(hiddenDir, { recursive: true });
    for (const rel of targets) {
      const srcPath = path.resolve(rel);
      if (fs.existsSync(srcPath)) {
        const destPath = path.join(hiddenDir, path.basename(rel));
        fs.renameSync(srcPath, destPath);
        moved.push({ srcPath, destPath });
      }
    }
  }
  execSync('npx astro build', { stdio: 'inherit', env: process.env });
} finally {
  for (const { srcPath, destPath } of moved) {
    if (fs.existsSync(destPath)) {
      fs.renameSync(destPath, srcPath);
    }
  }
  if (fs.existsSync(hiddenDir)) {
    fs.rmSync(hiddenDir, { recursive: true, force: true });
  }
}
