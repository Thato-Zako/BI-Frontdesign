import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.goto('http://localhost:3000/dashboard-builder-v2', { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
console.log('URL', page.url());
console.log('ROOT', (await page.evaluate(() => document.getElementById('root')?.innerText?.slice(0,200))));
await browser.close();
