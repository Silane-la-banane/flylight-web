import { chromium } from 'playwright';
import fs from 'node:fs';

const baseUrl = process.env.MAQUETTES_URL || 'http://localhost:5173';
const outDir = 'docs/conception/maquettes';
fs.mkdirSync(outDir, { recursive: true });

const routes = [
  '/connexion',
  '/demander-un-compte',
  '/demander-un-compte/compagnie',
  '/demander-un-compte/aeroport',
  '/mot-de-passe-oublie',
  '/reinitialiser-mot-de-passe',
  '/mentions-legales',
  '/conditions-utilisation',
  '/confidentialite',
  '/assistance',
];

const browser = await chromium.launch({ headless: true });
for (const viewport of [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, colorScheme: theme });
    const page = await context.newPage();
    await page.route('**/api/**', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [], vols: [], aeroports: [] }),
    }));
    await page.addInitScript((scheme) => {
      document.documentElement.classList.toggle('dark', scheme === 'dark');
    }, theme);
    for (const route of routes) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
      const name = route === '/' ? 'accueil' : route.replaceAll('/', '-').replace(/^-/, '');
      await page.screenshot({ path: `${outDir}/${name}-${viewport.name}-${theme}.png`, fullPage: true });
    }
    await context.close();
  }
}
await browser.close();
