// Sube archivos a VE 3.5 por la ruta buena: Media Library → My Media → carpeta Images → Upload file.
// Uso: node uploader.mjs <carpeta-relativa-a-videoexpress> <name1,name2,...>
import { attach, shot, done } from './ui.mjs';
import path from 'node:path';
import fs from 'node:fs';

const DIR = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const folderArg = process.argv[2];
const names = (process.argv[3] || '').split(',').filter(Boolean);
const FILES = names.map((n) => path.join(DIR, '..', folderArg, `${n}.jpg`)).filter((f) => fs.existsSync(f));
if (!FILES.length) { console.log('sin archivos'); done(); }

const { page } = await attach();

for (let i = 0; i < 3; i++) {
  if (await page.locator('.library-folder').count()) break;
  await page.locator('.nav-item.button-open-panel-medialibrary').first().click({ force: true }).catch(() => {});
  await page.waitForTimeout(2500);
}
console.log('carpetas:', await page.locator('.library-folder').count());
await page.getByText(/My Media/).first().click({ force: true }).catch(() => {});
await page.waitForTimeout(2000);
const folder = page.locator('.library-folder').filter({ hasText: /^Images$/ }).first();
if (await folder.count()) { await folder.click({ force: true }); await page.waitForTimeout(2500); }

const up = page.getByRole('button', { name: /Upload file/i }).first();
if (!(await up.count())) { console.log('sin botón Upload file'); await shot(page, 'upm-fail'); done(); }
await up.click({ force: true });
await page.waitForTimeout(2500);

await page.locator('input[type=file]').last().setInputFiles(FILES);
await page.waitForTimeout(3500);

const btn = page.locator('.bbm-modal--open').getByRole('button', { name: /Upload files/i }).first();
if (await btn.count()) { await btn.click({ force: true }); console.log('confirmado'); }
await page.waitForTimeout(12000);

const mclose = page.locator('.bbm-modal--open').getByRole('button', { name: /^Close$/ }).first();
if (await mclose.count()) { await mclose.click({ force: true }).catch(() => {}); }
await page.waitForTimeout(1500);
console.log('subida terminada:', FILES.map((f) => path.basename(f)).join(', '));
await shot(page, 'upm-done');
done();
