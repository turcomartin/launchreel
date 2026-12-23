// Capture the real pages for the video: the card designer (/arrive/card/) and the guest page (/arrive/).
// Usage: ARRIVE_BASE=http://localhost:8765 node scripts/capture.cjs
// Serve a folder with arrive/index.html (main) and arrive/card/index.html (the short setup of PR 6).
// Writes public/capture/*.jpg, public/capture/pos.json and public/capture/card-*.pdf.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.ARRIVE_BASE || 'http://localhost:8765';
const OUT = path.resolve(__dirname, '../public/capture');
fs.mkdirSync(OUT, { recursive: true });
const pos = {};
const box = async (p, loc) => {
  const b = await loc.first().boundingBox();
  const y = await p.evaluate(() => window.scrollY);
  return b ? { x: Math.round(b.x), y: Math.round(b.y + y), w: Math.round(b.width), h: Math.round(b.height) } : null;
};
const shot = (p, name) => p.screenshot({ path: `${OUT}/${name}.jpg`, fullPage: true, type: 'jpeg', quality: 92 });

(async () => {
  const b = await chromium.launch();
  const opts = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'Europe/Lisbon', locale: 'en-GB', colorScheme: 'light', acceptDownloads: true };

  // 1 · The hotel: name, city, save
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  await p.goto(`${BASE}/arrive/card/`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await p.addStyleTag({ content: '#peek{display:none!important} *{caret-color:transparent!important}' });
  const hotel = p.locator('#h-hotel');
  const city = p.locator('#city');
  pos.card = {
    hotel: await box(p, hotel),
    city: await box(p, city),
    gl: await box(p, p.locator('#gl')),
    save: await box(p, p.locator('#pdfname')),
    jump: await box(p, p.getByText('Go to Save')),
    yours: await box(p, p.getByText('Make it yours')),
  };
  await shot(p, 'card-00');
  let n = 1;
  for (const [loc, text] of [[hotel, 'Casa Luma'], [city, 'Lisbon']]) {
    await loc.click();
    for (const ch of text) {
      await p.keyboard.type(ch);
      await p.waitForTimeout(60);
      await shot(p, `card-${String(n++).padStart(2, '0')}`);
    }
  }
  await p.keyboard.press('Tab');
  await p.waitForTimeout(400);
  await shot(p, 'card-done');
  pos.card.frames = n - 1;
  pos.card.split = 'Casa Luma'.length;
  // the layout moves after the first letter: measure again
  pos.card.hotel = await box(p, hotel);
  pos.card.city = await box(p, city);
  pos.card.jump = await box(p, p.getByText('Go to Save'));
  pos.card.save = await box(p, p.locator('#pdfname'));
  pos.card.yours = await box(p, p.getByText('Make it yours'));
  pos.card.page = await p.evaluate(() => document.documentElement.scrollHeight);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.locator('#pdfname').click()]);
  await dl.saveAs(`${OUT}/card.pdf`);
  await p.waitForTimeout(500);
  await shot(p, 'card-saved');
  // the optional part: guest details open, breakfast typed
  const more = p.getByText('What should your guests know?');
  pos.card.more = await box(p, more);
  await more.click();
  await p.waitForTimeout(300);
  await p.locator('#h-food').fill('7:30–10:30, in the courtyard');
  await p.locator('#h-out').fill('11:00, ask us for later');
  await p.locator('#h-r1').fill('Sunset from the miradouro');
  await shot(p, 'card-extras');
  pos.card.food = await box(p, p.locator('#h-food'));
  await ctx.close();

  // 2 · The guest: the page the QR opens
  const g = await (await b.newContext(opts)).newPage();
  await g.goto(`${BASE}/arrive/#hotel=Casa+Luma&city=Lisbon&area=Alfama`, { waitUntil: 'networkidle' });
  await g.waitForTimeout(1000);
  pos.guest = {
    which: await box(g, g.getByText('Which AI do you use?')),
    claude: await box(g, g.getByRole('link', { name: /Claude/ }).or(g.getByRole('button', { name: /Claude/ }))),
    page: await g.evaluate(() => document.documentElement.scrollHeight),
  };
  pos.guest.message = await g.evaluate(() => { const t = document.querySelector('textarea, #msg, [id*=message]'); return t ? (t.value || t.textContent || '').trim() : ''; });
  await g.screenshot({ path: `${OUT}/guest.jpg`, fullPage: true, type: 'jpeg', quality: 92 });

  fs.writeFileSync(`${OUT}/pos.json`, JSON.stringify(pos, null, 2));
  console.log(JSON.stringify(pos, (k, v) => (k === 'message' ? v.slice(0, 80) + '…' : v), 1));
  await b.close();
})();
