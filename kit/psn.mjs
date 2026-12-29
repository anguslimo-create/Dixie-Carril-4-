// Crea una pieza del paquete "Proyecto sin nombre" en VideoExpress, en la pestaña ya abierta.
// Uso: node psn.mjs <imageTitle> <duration> <promptFile> [--create]
import { attach, shot } from './ui.mjs';
import fs from 'node:fs';

const [imageTitle, durArg, promptFile, flag] = process.argv.slice(2);
const duration = Number(durArg);
const create = flag === '--create';
const promptText = fs.readFileSync(promptFile, 'utf8').trim();

const { page } = await attach();
const M = '.bbm-modal--open';
const modals = () => page.evaluate(() => [...document.querySelectorAll('.bbm-modal--open')].map((m) => (m.innerText || '').replace(/\s+/g, ' ').slice(0, 120)));

console.log('modales al empezar:', JSON.stringify(await modals()));

// 1) Cerrar modales extra (Upload Media / picker) y asegurar el Create Video From Prompt
async function closeStrays() {
  for (let i = 0; i < 6; i++) {
    const kinds = await page.evaluate(() => [...document.querySelectorAll('.bbm-modal--open')].map((m) => {
      const t = (m.innerText || '');
      if (/Create Video From Prompt/.test(t)) return 'create';
      if (/Select Image/.test(t)) return 'picker';
      if (/Upload Media/.test(t)) return 'upload';
      return 'other';
    }));
    if (kinds.length <= 1 && kinds.includes('create')) return;
    const idx = kinds.findIndex((k) => k !== 'create');
    if (idx === -1) return;
    const sel = `.bbm-modal--open >> nth=${idx}`;
    const btn = page.locator('.bbm-modal--open').nth(idx).locator('button.button-close, button.button-close-circle, button:has-text("Close")').first();
    await btn.click({ force: true }).catch(() => {});
    await page.waitForTimeout(900);
  }
}

async function ensureCreateModal() {
  const has = await page.evaluate(() => [...document.querySelectorAll('.bbm-modal--open')].some((m) => /Create Video From Prompt/.test(m.innerText || '')));
  if (has) return;
  for (let i = 0; i < 3; i++) {
    await page.locator('a.nav-item', { hasText: 'Create with AI' }).first().click({ force: true }).catch(() => {});
    await page.waitForTimeout(2000);
    const card = page.getByText('Create Video From Prompt').first();
    if (await card.count()) { await card.click({ force: true }).catch(() => {}); await page.waitForTimeout(2500); }
    const ok = await page.evaluate(() => [...document.querySelectorAll('.bbm-modal--open')].some((m) => /Create Video From Prompt/.test(m.innerText || '')));
    if (ok) return;
  }
  throw new Error('no abrió Create Video From Prompt');
}

await closeStrays();
await ensureCreateModal();

// 2) Elegir la imagen de la librería
const pickerOpen = () => page.evaluate(() => [...document.querySelectorAll('.bbm-modal--open')].some((m) => /Select Image/.test(m.innerText || '')));
if (!(await pickerOpen())) {
  await page.getByRole('button', { name: /Use from Library/i }).first().click({ force: true });
  await page.waitForTimeout(2500);
}
if (!(await pickerOpen())) { console.log('ABORT: no abrió el selector'); process.exit(2); }

const picker = page.locator('.bbm-modal--open').last();
const countTiles = () => picker.getByText(new RegExp(`^${imageTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')).count();
if ((await countTiles()) === 0) {
  // ir a la carpeta Images
  const folder = picker.locator('.library-folder').filter({ hasText: /^\s*Images\s*$/ }).first();
  const box = await folder.boundingBox().catch(() => null);
  if (box) {
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.click(cx, cy); await page.waitForTimeout(2500);
    if ((await countTiles()) === 0) { await page.mouse.click(cx, cy); await page.waitForTimeout(2500); }
  }
}
for (let i = 0; i < 12 && (await countTiles()) === 0; i++) {
  const bb = await picker.boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.wheel(0, -700); await page.waitForTimeout(600);
}
console.log('tiles con el nombre:', await countTiles());
if ((await countTiles()) === 0) { console.log('ABORT: imagen no encontrada', imageTitle); process.exit(3); }

const tile = picker.getByText(new RegExp(`^${imageTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')).first();
await tile.click({ force: true });
await page.waitForTimeout(900);
await picker.getByRole('button', { name: /^\s*Choose\s*$/ }).first().click({ force: true });
await page.waitForTimeout(1800);
console.log('modales tras Choose:', JSON.stringify(await modals()));

// 3) Ajustes del panel, en el orden que pide el paquete
const setCheck = async (name, want) => {
  const before = await page.locator(`${M} input[name="${name}"]`).first().isChecked().catch(() => null);
  if (before === null) { console.log(`  ! no existe ${name}`); return; }
  if (before !== want) {
    await page.evaluate(({ name }) => {
      const el = document.querySelector(`.bbm-modal--open input[name="${name}"]`);
      if (el) { const label = el.closest('label') || el; label.click(); }
    }, { name });
    await page.waitForTimeout(500);
  }
  const after = await page.locator(`${M} input[name="${name}"]`).first().isChecked().catch(() => null);
  console.log(`  ${name}: ${before} -> ${after}`);
};

// formato 16:9
await page.evaluate(() => {
  const b = [...document.querySelectorAll('.bbm-modal--open button')].find((x) => /Landscape 16:9/.test(x.innerText || ''));
  if (b && !b.className.includes('active')) b.click();
});
await page.waitForTimeout(500);

// tipo de imagen: solo tocar Creative si no es ya Photorealistic (Cinematic)
await setCheck('advanced_mode', true);
const typeBefore = await page.evaluate(() => document.querySelector('.bbm-modal--open select[name="select-type"]')?.value);
console.log('  tipo actual:', typeBefore);
if (typeBefore !== 'photorealistic') {
  await setCheck('image_creative_mode', false);
  await page.evaluate(() => {
    const sel = document.querySelector('.bbm-modal--open select[name="select-type"]');
    if (!sel) return;
    const want = [...sel.options].find((o) => /photorealistic/i.test(o.textContent || o.value));
    if (want && sel.value !== want.value) { sel.value = want.value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  await page.waitForTimeout(600);
  console.log('  tipo (OFF):', await page.evaluate(() => document.querySelector('.bbm-modal--open select[name="select-type"]')?.value));
  await setCheck('image_creative_mode', true);
  console.log('  tipo (ON):', await page.evaluate(() => document.querySelector('.bbm-modal--open select[name="select-type"]')?.value));
} else {
  console.log('  tipo ya Photorealistic — no toco Creative');
}
await setCheck('auto_enhance_prompt', false);
await setCheck('enhance_video_prompt', false);
// Fixed configuration required for La Ventana del Abuelo: never create a new image,
// never use Consistent Character, and keep every optional voice/publication switch OFF.
await setCheck('image_creative_mode', true);
await setCheck('use_consistent_character', false);
await setCheck('talking_video', false);
await setCheck('narration_video', false);
await setCheck('shared', false);
await setCheck('video_only', false);

// duración con teclado
await page.waitForTimeout(600);
const box = page.locator(`${M} input[name="manual_video_length"]`).first();
if (!(await box.isChecked().catch(() => false))) {
  await box.click({ force: true }).catch(() => {});
  await page.waitForTimeout(600);
  if (!(await box.isChecked().catch(() => false))) {
    await box.evaluate((el) => { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForTimeout(500);
  }
}
const range = page.locator('#opt_video_duration').first();
await range.scrollIntoViewIfNeeded().catch(() => {});
await range.focus().catch(() => {});
for (let i = 0; i < 25; i++) {
  const v = Number(await range.inputValue().catch(() => 0));
  if (v === duration) break;
  await range.press(v < duration ? 'ArrowRight' : 'ArrowLeft').catch(() => {});
}
if (Number(await range.inputValue().catch(() => 0)) !== duration) {
  await range.evaluate((el, t) => {
    el.value = String(t);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, duration);
  await page.waitForTimeout(400);
}
const durNow = await range.inputValue().catch(() => '?');
console.log('  manual length:', await box.isChecked().catch(() => null));
console.log('  duración:', durNow, durNow === String(duration) ? '' : '<< MISMATCH');

// prompt: SOLO el párrafo Movimiento
const pb = page.locator('#opt_video_prompt').first();
await pb.fill(promptText);
const got = await pb.inputValue();
console.log('  prompt len:', got.length, '| ok:', got === promptText);

const state = await page.evaluate(() => {
  const m = document.querySelector('.bbm-modal--open');
  return {
    img: [...m.querySelectorAll('img')].filter((i) => (i.src || '').includes('cdn-ny')).length,
    type: m.querySelector('select[name=select-type]')?.value,
    dur: m.querySelector('#opt_video_duration')?.value,
    checks: [...m.querySelectorAll('input[type=checkbox]')].map((c) => `${c.name}=${c.checked}`).join(' '),
  };
});
console.log('estado:', JSON.stringify(state));
await shot(page, 'psn-ready-' + imageTitle);
if (!create) process.exit(0);
if (durNow !== String(duration)) { console.log('ABORT: duración incorrecta'); process.exit(4); }

const btn = page.locator('.bbm-modal--open button.button-generate-video-submit').first();
await btn.click({ force: true });
await page.waitForTimeout(2000);
let confirmed = false;
// The toast can arrive a few seconds late; never click Create a second time.
for (let i = 0; i < 20 && !confirmed; i++) {
  confirmed = await page.evaluate(() => /will appear in your Media Library/i.test(document.body.innerText || ''));
  if (!confirmed) await page.waitForTimeout(1000);
}
console.log(confirmed ? 'message bar: Your video will appear in your Media Library…' : 'message bar: NO CONFIRMADA');
process.exit(confirmed ? 0 : 5);
