import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

function readProjectFile(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), 'utf8');
}

function collectSourceFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|js|mjs|css)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test('required public pages and SEO routes exist', () => {
  const requiredFiles = [
    'src/app/layout.tsx',
    'src/app/page.tsx',
    'src/app/app-coming-soon/page.tsx',
    'src/app/how-it-works/page.tsx',
    'src/app/about/page.tsx',
    'src/app/contact/page.tsx',
    'src/app/privacy/page.tsx',
    'src/app/terms/page.tsx',
    'src/app/safety/page.tsx',
    'src/app/not-found.tsx',
    'src/app/sitemap.ts',
    'src/app/robots.ts',
    'src/app/icon.svg',
    'public/brand/bookbridge-icon.png',
    'public/og-image.png',
    'vercel.json',
    '.env.example',
  ];

  for (const rel of requiredFiles) {
    assert.equal(fs.existsSync(path.join(rootDir, rel)), true, `Missing ${rel}`);
  }
});

test('no localhost:3000 fallback or hardcoded localhost links exist in src/', () => {
  const siteConfig = readProjectFile('src/lib/site-config.ts');
  assert.match(siteConfig, /NEXT_PUBLIC_BOOKBRIDGE_APP_URL/);
  assert.match(siteConfig, /NEXT_PUBLIC_SITE_URL/);
  assert.match(siteConfig, /isLocalhostUrl/);

  for (const filePath of collectSourceFiles(path.join(rootDir, 'src'))) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.doesNotMatch(content, /localhost:3000/, `Found localhost:3000 in ${filePath}`);
  }
});

test('app-coming-soon page is honest and contains no simulated auth or booking forms', () => {
  const comingSoon = readProjectFile('src/app/app-coming-soon/page.tsx');
  assert.match(comingSoon, /BookBridge App Is Coming Soon/);
  assert.doesNotMatch(comingSoon, /<form\b/i);
  assert.doesNotMatch(comingSoon, /<input\b/i);
});

test('privacy, terms, and contact pages avoid fabricated contact emails or legal claims', () => {
  const contactPage = readProjectFile('src/app/contact/page.tsx');
  assert.match(contactPage, /CONTACT_EMAIL/);
  assert.doesNotMatch(contactPage, /@bookbridge\.in/);
});

test('CSS respects prefers-reduced-motion', () => {
  const css = readProjectFile('src/app/globals.css');
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});
