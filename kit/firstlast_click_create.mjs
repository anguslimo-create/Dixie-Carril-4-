import { attach } from "file:///C:/Users/jaime/OneDrive/Documents/deepseek-harness/default-workspace/videoexpress/automation/ui.mjs";
const { page } = await attach();
const modal = page.locator(".bbm-modal--open").filter({ hasText: "First Frame Prompt" }).first();
if (!(await modal.count())) { console.log("ABORT: panel First Frame no está abierto"); process.exit(2); }
const btn = modal.locator("button.button-frames-to-video").first();
if (!(await btn.count())) { console.log("ABORT: no hay Create Video"); process.exit(3); }
await btn.click({ force: true });
console.log("Create Video pulsado UNA vez");
await page.waitForTimeout(3000);
const message = await page.evaluate(() => {
  const t = document.body.innerText || "";
  const ok = t.match(/will appear in your Media Library[^\n]*/i);
  const err = t.match(/(not enough|insufficient|error|failed|something went wrong)[^\n]*/i);
  return {
    openModals: [...document.querySelectorAll(".bbm-modal--open")].map((m) => (m.innerText || "").replace(/\s+/g, " ").slice(0, 300)),
    ok: ok ? ok[0].slice(0, 160) : null,
    err: err ? err[0].slice(0, 160) : null,
  };
});
console.log(JSON.stringify(message, null, 2));
process.exit(0);
