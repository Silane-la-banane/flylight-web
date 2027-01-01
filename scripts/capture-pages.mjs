import { chromium } from 'playwright';
import fs from 'node:fs';

const baseUrl = process.env.MAQUETTES_URL || 'http://localhost:5173';
const outDir = 'docs/conception/maquettes';
fs.mkdirSync(outDir, { recursive: true });

const publicRoutes = [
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
const companyRoutes = ['/profil', '/compagnie', '/compagnie/nouveau-lot', '/compagnie/billets', '/compagnie/billets/1'];
const airportRoutes = ['/profil', '/aeroport'];

const browser = await chromium.launch({ headless: true });
for (const viewport of [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  for (const theme of ['light', 'dark']) {
    for (const role of ['public', 'compagnie', 'aeroport']) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, colorScheme: theme });
      const page = await context.newPage();
      if (role !== 'public') await page.addInitScript(() => sessionStorage.setItem('token', 'capture-fictif'));
      await page.route('https://api.flylights.space/**', (route) => {
        const url = route.request().url();
        let body = { items: [], vols: [], billets: [], aeroports: [] };
        if (url.includes('/me')) {
          body = role === 'aeroport'
            ? { id_utilisateur: 2, prenom: 'Benoit', nom: 'Test', mail: 'benoit@example.invalid', iata_aeroport: 'CDG', matricule_aeroport: 42 }
            : { id_utilisateur: 1, prenom: 'Alice', nom: 'Test', mail: 'alice@example.invalid', nom_compagnie: 'Compagnie capture' };
        }
        if (url.includes('/logout')) body = {};
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      });
      await page.addInitScript((scheme) => {
        document.documentElement.classList.toggle('dark', scheme === 'dark');
      }, theme);
      const routes = role === 'public' ? publicRoutes : role === 'compagnie' ? companyRoutes : airportRoutes;
      for (const route of routes) {
        await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
        const name = route === '/' ? 'accueil' : route.replaceAll('/', '-').replace(/^-/, '');
        await page.screenshot({ path: `${outDir}/${name}-${role}-${viewport.name}-${theme}.png`, fullPage: true });
      }
      await context.close();
    }
  }
}
await browser.close();
