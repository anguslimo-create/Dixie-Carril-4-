import { attach, shot } from "file:///C:/Users/jaime/OneDrive/Documents/deepseek-harness/default-workspace/videoexpress/automation/ui.mjs";
import fs from "node:fs";

const scene = process.argv[2];
if (!["S2", "S4", "S6", "S8"].includes(scene)) { console.log("Uso: node sereno_fl_prepare.mjs S2|S4|S6|S8"); process.exit(2); }
const firstTitle = scene + "-FIRST";
const lastTitle = scene + "-LAST";
const promptFile = `C:/Users/jaime/OneDrive/Documents/deepseek-harness/default-workspace/videoexpress/estudio/sereno-demo/prompts/${scene}.txt`;
const prompt = fs.readFileSync(promptFile, "utf8").trim();
const { page } = await attach();
const M = ".bbm-modal--open";

async function closeAll() {
  for (let i = 0; i < 5; i++) {
    const n = await page.evaluate(() => {
      const mods = [...document.querySelectorAll(".bbm-modal--open")];
      for (const m of mods) {
        const b = m.querySelector("button.button-close-circle") || m.querySelector("button.button-close") || [...m.querySelectorAll("button")].find((x) => /^(Close|Cancel)$/i.test((x.innerText || "").trim()));
        if (b) b.click();
      }
      return document.querySelectorAll(".bbm-modal--open").length;
    });
    await page.waitForTimeout(700);
    if (n === 0) return;
  }
}

async function clickCard() {
  return page.evaluate(() => {
    const label = [...document.querySelectorAll("div,span,h3,h4")].find((e) => (e.innerText || "").trim() === "First Frame, Last Frame");
    if (!label) return "sin tarjeta";
    let node = label;
    for (let i = 0; i < 6 && node; i++) {
      const btn = node.querySelector && node.querySelector("button.btn-info, button.btn-primary");
      if (btn) { btn.click(); return "ok"; }
      node = node.parentElement;
    }
    return "sin boton";
  });
}

async function openPanel() {
  await closeAll();
  let r = await clickCard();
  if (r !== "ok") {
    await page.getByText("Create with AI", { exact: false }).first().click({ force: true }).catch(() => {});
    await page.waitForTimeout(2500);
    r = await clickCard();
  }
  if (r !== "ok") {
    await page.waitForTimeout(2000);
    r = await clickCard();
  }
  if (r !== "ok") throw new Error("no se pudo abrir First Frame, Last Frame: " + r);
  await page.waitForFunction(() => [...document.querySelectorAll(".bbm-modal--open")].some((m) => /First Frame Prompt/.test(m.innerText)), { timeout: 12000 });
}

async function chooseFrame(kind, title) {
  const button = page.getByRole("button", { name: kind === "first" ? /First Frame from Library/i : /Last Frame from Library/i }).first();
  if (!(await button.count())) throw new Error(`no hay botón de ${kind} from Library`);
  await button.click({ force: true });
  await page.waitForFunction(() => [...document.querySelectorAll(".bbm-modal--open")].some((m) => /Select Image/.test(m.innerText)), { timeout: 12000 });
  const picker = page.locator(M).filter({ hasText: "Select Image" }).last();
  await page.waitForTimeout(2000);
  let titleEl = picker.getByText(title, { exact: true });
  if (!(await titleEl.count())) {
    for (let attempt = 0; attempt < 2 && !(await titleEl.count()); attempt++) {
      const folder = picker.locator(".library-folder").filter({ hasText: /^\s*Images\s*$/ }).first();
      if (!(await folder.count())) break;
      await folder.click({ force: true });
      await page.waitForTimeout(3000);
      titleEl = picker.getByText(title, { exact: true });
    }
  }
  if (!(await titleEl.count())) throw new Error(`${title} no aparece en la carpeta Images`);
  await titleEl.first().click({ force: true });
  await page.waitForTimeout(900);
  const choose = picker.getByRole("button", { name: /^\s*Choose\s*$/ }).first();
  const cls = (await choose.getAttribute("class")) || "";
  if (/disabled/.test(cls)) {
    await titleEl.first().evaluate((el) => {
      let n = el;
      for (let i = 0; i < 6 && n; i++) {
        if (n.tagName === "A" || n.onclick || /\bitem\b|image|thumbnail|panel/i.test((n.className || "").toString())) { n.click(); return; }
        n = n.parentElement;
      }
    });
    await page.waitForTimeout(900);
  }
  const cls2 = (await choose.getAttribute("class")) || "";
  if (/disabled/.test(cls2)) throw new Error(`Choose sigue deshabilitado tras elegir ${title}`);
  await choose.click({ force: true });
  await page.waitForTimeout(2500);
  console.log("elegido:", kind, title);
}

await openPanel();
console.log("escena:", scene);
const initial = await page.evaluate((wanted) => {
  const modal = [...document.querySelectorAll(".bbm-modal--open")].find((m) => /First Frame Prompt/.test(m.innerText));
  if (!modal) return { error: "sin panel" };
  return {
    imageFieldsEmpty: [modal.querySelector("#opt_image_prompt1")?.value ?? null, modal.querySelector("#opt_image_prompt2")?.value ?? null],
    buttons: [...modal.querySelectorAll(".button-image-from-library")].map((b) => (b.innerText || "").trim()),
    firstWanted: wanted,
  };
}, firstTitle);
console.log(JSON.stringify(initial));
if (initial.error) throw new Error(initial.error);
if (initial.imageFieldsEmpty.some((v) => v !== "")) throw new Error("Los campos First Frame Prompt / Last Frame Smart Edit no están vacíos");

await page.locator(M).getByRole("button", { name: /Landscape 16:9/i }).first().click({ force: true }).catch(() => {});
console.log("formato 16:9 fijado");

await chooseFrame("first", firstTitle);
await chooseFrame("last", lastTitle);

const loaded = await page.evaluate(() => {
  const modal = [...document.querySelectorAll(".bbm-modal--open")].find((m) => /First Frame Prompt/.test(m.innerText));
  if (!modal) return { error: "sin panel tras cargar" };
  const imgs = [...modal.querySelectorAll("img")].filter((i) => i.naturalWidth > 0).map((i) => ({ src: i.src.split("/").pop(), w: i.naturalWidth, h: i.naturalHeight }));
  return { imgCount: imgs.length, imgs };
});
console.log("imagenes cargadas:", JSON.stringify(loaded));
if (loaded.error || loaded.imgCount < 2) throw new Error("No se ven dos recuadros de imagen cargados");

const settings = await page.evaluate(() => {
  const modal = [...document.querySelectorAll(".bbm-modal--open")].find((m) => /First Frame Prompt/.test(m.innerText));
  const typeSel = modal.querySelector('select[name="select-type"]');
  if (typeSel && typeSel.value !== "human") {
    typeSel.value = "human";
    typeSel.dispatchEvent(new Event("change", { bubbles: true }));
  }
  const ensureOff = (name) => {
    const el = modal.querySelector(`input[name="${name}"]`);
    if (!el) return { missing: true };
    if (el.checked) { el.click(); }
    return { checked: el.checked };
  };
  return {
    type: typeSel ? typeSel.value : null,
    advanced: ensureOff("advanced_mode"),
    consistent: ensureOff("use_consistent_character"),
    firstPrompt: modal.querySelector("#opt_image_prompt1")?.value ?? null,
    lastPrompt: modal.querySelector("#opt_image_prompt2")?.value ?? null,
  };
});
console.log("ajustes:", JSON.stringify(settings));
if (settings.type !== "human") throw new Error("Reference Photo Type no es Human");
if (settings.advanced.missing || settings.advanced.checked) throw new Error("Advanced Mode no quedó OFF");
if (settings.consistent.missing || settings.consistent.checked) throw new Error("Use Consistent Character no quedó OFF");
if (settings.firstPrompt !== "" || settings.lastPrompt !== "") throw new Error("Los dos campos de imagen no quedaron vacíos");

let duration = "sin control visible";
const durationVisible = await page.locator("#opt_video_duration").isVisible().catch(() => false);
if (durationVisible) {
  const range = page.locator("#opt_video_duration").first();
  await range.focus();
  for (let i = 0; i < 20; i++) {
    const v = Number(await range.inputValue().catch(() => 0));
    if (v === 8) break;
    await range.press(v < 8 ? "ArrowRight" : "ArrowLeft").catch(() => {});
  }
  duration = await range.inputValue().catch(() => "?");
  if (duration !== "8") throw new Error("No se pudo fijar duración 8 con teclado: " + duration);
  console.log("duración (teclado):", duration);
} else {
  console.log("duración: sin control visible; sigo");
}

const vb = page.locator("#opt_video_prompt").first();
await vb.fill(prompt);
const filled = await vb.inputValue();
console.log("prompt:", filled.length, "chars | exacto:", filled === prompt);
if (filled !== prompt) throw new Error("El prompt pegado no coincide");
await shot(page, `sereno-${scene}-ready`);

const form = await page.evaluate(() => {
  const modal = [...document.querySelectorAll(".bbm-modal--open")].find((m) => /First Frame Prompt/.test(m.innerText));
  return {
    type: modal?.querySelector('select[name="select-type"]')?.value,
    advanced: modal?.querySelector('input[name="advanced_mode"]')?.checked,
    consistent: modal?.querySelector('input[name="use_consistent_character"]')?.checked,
    duration: modal?.querySelector("#opt_video_duration")?.value,
    durationVisible: !!modal?.querySelector("#opt_video_duration")?.offsetParent,
    firstPromptEmpty: (modal?.querySelector("#opt_image_prompt1")?.value ?? null) === "",
    lastPromptEmpty: (modal?.querySelector("#opt_image_prompt2")?.value ?? null) === "",
    promptLen: modal?.querySelector("#opt_video_prompt")?.value?.length,
  };
});
console.log("formulario:", JSON.stringify(form));
process.exit(0);
