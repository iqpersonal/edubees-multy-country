// Postbuild script to ensure i18n files are in the correct locations
import { cpSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Copy to standalone directory
const standaloneDir = join(__dirname, '.next', 'standalone', 'web');
if (existsSync(standaloneDir)) {
  ['i18n.js', 'i18n.ts'].forEach(file => {
    const sourcePath = join(__dirname, file);
    const targetPath = join(standaloneDir, file);
    if (existsSync(sourcePath)) {
      cpSync(sourcePath, targetPath);
      console.log(`✓ Copied ${file} to standalone/web directory`);
    }
  });
}

// Copy to .next/server directory (this is what Firebase uses)
const serverDir = join(__dirname, '.next', 'server');
if (existsSync(serverDir)) {
  ['i18n.js', 'i18n.ts', 'i18n', 'messages'].forEach(item => {
    const sourcePath = join(__dirname, item);
    const targetPath = join(serverDir, item);
    if (existsSync(sourcePath)) {
      try {
        cpSync(sourcePath, targetPath, { recursive: true });
        console.log(`✓ Copied ${item} to .next/server directory`);
      } catch (err) {
        console.warn(`⚠ Could not copy ${item}:`, err.message);
      }
    }
  });
}
