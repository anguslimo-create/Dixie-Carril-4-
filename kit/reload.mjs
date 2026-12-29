import { attach, done } from './ui.mjs';
const { page } = await attach();
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(5000);
console.log('reloaded', page.url());
done();
