import { attach } from "file:///C:/Users/jaime/OneDrive/Documents/deepseek-harness/default-workspace/videoexpress/automation/ui.mjs";
const { page } = await attach();
let closed = 0;
for (let i = 0; i < 3; i++) {
  closed += await page.evaluate(() => {
    let n = 0;
    for (const a of document.querySelectorAll('.alerts-bottom .alert')) {
      if (/will appear in your Media Library/i.test(a.innerText || '')) {
        const b = a.querySelector('button.close');
        if (b) { b.click(); n++; }
      }
    }
    return n;
  });
  await page.waitForTimeout(400);
  if (!(await page.evaluate(() => /will appear in your Media Library/i.test(document.body.innerText || '')))) break;
}
console.log('alertas de Create previas cerradas:', closed);
process.exit(0);
