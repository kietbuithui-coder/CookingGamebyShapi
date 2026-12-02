// Thử vòng tự-chữa-khi-tải: chặn tệp JS của game rồi đếm số lần trang tự mở lại.
// Phải là 1 lần (tải đầu + 1 lần tự chữa = 2 lượt), rồi ĐỨNG ở bảng báo lỗi — không nhấp nháy vô tận.
// Dùng: URL=http://127.0.0.1:4173/?debug node heal.mjs
process.env.AWS_EXECUTION_ENV ??= 'AWS_Lambda_nodejs22.x';
const chromium = (await import('@sparticuz/chromium')).default;
const puppeteer = (await import('puppeteer-core')).default;
const URL_ = process.env.URL || 'http://127.0.0.1:4173/?debug';
const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(), headless: 'shell',
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  defaultViewport: { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
});

async function run(label, blockFirst) {
  const page = await browser.newPage();
  let navs = 0, blocked = 0;
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs++; });
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const u = req.url();
    if (/\/assets\/index-[^/]*\.js$/.test(u) && blocked < blockFirst) { blocked++; req.abort(); return; }
    req.continue();
  });
  await page.goto(URL_, { waitUntil: 'load' }).catch(() => {});
  await new Promise((r) => setTimeout(r, 24000));
  const st = await page.evaluate(() => ({
    lỗiHiện: !!(document.getElementById('booterr') && !document.getElementById('booterr').hidden),
    chữLỗi: (document.getElementById('bootmsg') || {}).textContent || '',
    chờ: (document.getElementById('bootload') || {}).textContent || '',
    lênHình: !!window.__gameReady, mànChơi: !!window.__game,
  }));
  await page.screenshot({ path: `out/heal-${label}.png` });
  await page.close();
  return { nhãn: label, lượtTải: navs, đãChặn: blocked, ...st, chữLỗi: st.chữLỗi.trim().slice(0, 90), chờ: st.chờ.trim().slice(0, 60) };
}

// 1) Hỏng vĩnh viễn: chỉ được 1 lần tự chữa rồi đứng ở bảng lỗi.
console.log('A', JSON.stringify(await run('hong-han', 99)));
// 2) Hỏng tạm thời (2 lần đầu): tự chữa xong phải vào được game.
console.log('B', JSON.stringify(await run('hong-tam-thoi', 1)));
await browser.close();
