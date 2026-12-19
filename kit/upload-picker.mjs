// Sube archivos desde el selector "Use from Library" (Select Image) sin cerrar el modal Create Video.
// Uso: node upload-picker.mjs <file1,file2,...>  (rutas completas o relativas a automation)
import { attach, shot } from './ui.mjs';
import path from 'node:path';
import fs from 'node:fs';

const DIR = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const files = (process.argv[2] || '').split(',').filter(Boolean).map((f) => path.isAbsolute(f) ? f : path.join(DIR, f));
for (const f of files) if (!fs.existsSync(f)) { console.log('FALTA', f); process.exit(2); }
const names = files.map((f) => path.basename(f, path.extname(f)));

const { page } = await attach();
const pickerOpen = await page.evaluate(() => {
  const mods = [...document.querySelectorAll('.bbm-modal--open')];
  const last = mods[mods.length - 1];
  return !!last && /Select Image/.test(last.innerText);
});
console.log('picker abierto:', pickerOpen);
if (!pickerOpen) { console.log('ABORT: el picker no está abierto'); process.exit(1); }

const chooser = page.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null);
await page.locator('.bbm-modal--open').last().getByRole('button', { name: /Upload file/i }).first().click();
const fc = await chooser;
if (fc) await fc.setFiles(files);
else await page.locator('input[type=file]').last().setInputFiles(files);
console.log('archivos entregados:', files.length);

let ok = false;
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(1500);
  const staged = await page.evaluate(() => {
    const mods = [...document.querySelectorAll('.bbm-modal--open')];
    if (!mods.length) return [];
    const m = mods[mods.length - 1];
    return [...m.querySelectorAll('input[type=text], input:not([type])')].map((e) => e.value.trim().toLowerCase()).filter(Boolean);
  });
  const missing = names.filter((n) => !staged.includes(n.toLowerCase()));
  console.log(`  espera ${i + 1}: preparados ${staged.length}/${names.length}`, missing.join(','));
  if (!missing.length) { ok = true; break; }
}
if (!ok) { console.log('ABORT: no aparecieron todas las miniaturas'); process.exit(3); }

const conf = page.locator('.bbm-modal--open').last().getByRole('button', { name: /Upload files/i }).first();
await conf.click();
for (let i = 0; i < 90; i++) {
  await page.waitForTimeout(2000);
  const n = await page.evaluate(() => [...document.querySelectorAll('.bbm-modal--open')].length);
  if (n === 1) break;
}
await page.waitForTimeout(2000);
const now = await page.evaluate(() => {
  const mods = [...document.querySelectorAll('.bbm-modal--open')];
  const last = mods[mods.length - 1];
  return { n: mods.length, titles: [...last.querySelectorAll('.library-item-title')].map((e) => e.textContent.trim()).slice(0, 20) };
});
console.log(JSON.stringify(now));
await shot(page, 'upload-picker');
process.exit(0);
