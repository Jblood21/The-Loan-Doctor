// The site's font comes from the site itself: nothing is fetched from Google, and every
// file the font stylesheet points at really exists.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { landingHtml } from '../src/seo.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

describe('IBM Plex Sans, served from the site', () => {
  const css = read('public/fonts/ibm-plex-sans.css');

  it('has the four weights the design uses, each pointing at a real file', () => {
    const faces = [...css.matchAll(/font-weight:\s*(\d+);[\s\S]*?url\('([^']+)'\)/g)];
    expect(faces.map((m) => m[1])).toEqual(['400', '500', '600', '700']);
    for (const [, , file] of faces) {
      const full = path.join(root, 'public/fonts', file);
      expect(fs.existsSync(full), file).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(10_000); // a real font, not a stub
    }
    expect(fs.existsSync(path.join(root, 'public/fonts/IBMPlexSans-OFL.txt'))).toBe(true);
  });

  it('is what every page asks for, with no leftover calls to Google Fonts', () => {
    const pages = ['index.html', 'src/index.css', 'tailwind.config.js', 'server/src/seo.js', 'public/offline.html', 'public/tools/appraisal-prep.html'];
    for (const p of pages) {
      const text = read(p);
      expect(text, p).not.toMatch(/fonts\.googleapis|fonts\.gstatic|Figtree/i);
    }
    expect(read('tailwind.config.js')).toContain('IBM Plex Sans');
    expect(read('src/index.css')).toContain("font-family: 'IBM Plex Sans'");
    for (const p of ['index.html', 'public/offline.html', 'public/tools/appraisal-prep.html']) expect(read(p), p).toContain('/fonts/ibm-plex-sans.css');
  });

  it('the home page links the font and uses it', () => {
    const html = landingHtml('https://app.test');
    expect(html).toContain('href="/fonts/ibm-plex-sans.css"');
    expect(html).toContain('"IBM Plex Sans"');
    expect(html).toMatch(/rel="preload" href="\/fonts\/IBMPlexSans-400\.woff2"/);
    expect(html).not.toMatch(/googleapis|gstatic/);
  });

  it('the offline shell keeps the font too, so the offline page matches', () => {
    const sw = read('public/sw.js');
    for (const f of ['/fonts/ibm-plex-sans.css', '/fonts/IBMPlexSans-400.woff2', '/fonts/IBMPlexSans-600.woff2']) expect(sw).toContain(f);
    expect(sw).toContain("basecamp-offline-v2"); // old cached copies are replaced
  });
});
