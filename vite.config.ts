import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// The build stamp (#54): version from package.json, the day it was built and the commit, shown on the
// splash before any script runs and readable in code as __BUILD__ (the About popup of #48 reads it too).
// A dev run says "dev", so nothing ever guesses.
const commit = (): string => {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
};

export default defineConfig(({ command }) => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  const build = command === 'build'
    ? { version, date: new Date().toISOString().slice(0, 10), commit: commit() }
    : { version: 'dev', date: '', commit: '' };
  const label = [build.version === 'dev' ? 'dev' : `v${build.version}`, build.date, build.commit].filter(Boolean).join(' · ');
  return {
    // Relative asset paths so the build works from any folder (artifact host, GitHub Pages, etc.)
    base: './',
    define: { __BUILD__: JSON.stringify(build) },
    plugins: [{ name: 'build-stamp', transformIndexHtml: (html: string) => html.replace('%BUILD%', label) }],
  };
});
