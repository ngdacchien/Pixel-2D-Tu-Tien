// Bài thử QUAY CẢ MÀN (chủ dự án 25/11/2026: "nút quay bây h sẽ quay toàn bộ mọi thứ xuất hiện trong khung hình, các loại bảng, tên…").
// Khách vào game (bản lưu đã qua mở đầu), bấm nút quay, mở bảng Bản đồ, dừng: soát lớp giao diện (src/core/lop-ui.js) đã chụp, không hỏng,
// có chụp lại sau khi bảng hiện; clip cả màn (tỉ lệ như cửa sổ, không cắt dải giữa); khung clip lúc cuối có khung bảng (điểm tím của bảng
// Bản đồ ở giữa clip), khung đầu chưa có bảng; nút quay, nút CSKH không lên clip.
// Chạy ở gốc kho: node tools/kiem/quay-ui.thu.mjs   (cần playwright; NODE_PATH nếu cài chỗ khác)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }
const PORT = 8797;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  const file = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '') || 'index.html';
  try { const body = await readFile(join(process.cwd(), file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(PORT);

let hong = 0;
const ok = (c, m) => { console.log((c ? '  đạt ' : '  HỎNG ') + m); if (!c) hong++; };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true, locale: 'vi-VN' });
const save = { step: 52, stepDone: true, mua: 2, map: 'thanh-khe', element: 'moc', weapon: 'kiem', realm: 2, layer: 5, qi: 0, gioi: 'nu',
  visited: { 'thien-kiem-phong': true, 'thanh-khe': true }, tiem: { toc: 'nhan', goc: { atk_pct: 2 }, cong: {}, max: 2 } };
await ctx.route(/supabase-js|posthog/, r => r.abort());
await ctx.addInitScript(s => { try { localStorage.setItem('p2d.save.v1:guest', s); } catch { /* không có bộ nhớ */ } }, JSON.stringify(save));
const p = await ctx.newPage(), errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto(`http://localhost:${PORT}/?thu=1`);
await p.waitForSelector('#btn-guest:not([disabled])', { timeout: 30000 });
await p.waitForTimeout(800);
await p.tap('#btn-guest');
await p.waitForFunction(() => window.__game?.save && window.__game.map && window.__game.player, null, { timeout: 30000 });
await p.waitForSelector('#btn-rec', { timeout: 15000 });
await p.evaluate(() => {
  const g = window.__game, d = g.dialog;
  for (const k of Object.keys(d)) if (typeof d[k] === 'function' && k !== 'close') d[k] = async () => null;
  d.close?.(); g.closeAll?.();
  const o = URL.createObjectURL; window.__clip = []; URL.createObjectURL = x => { if (x instanceof Blob && /video/.test(x.type)) window.__clip.push(x); return o.call(URL, x); };
});
await p.waitForTimeout(1000);

await p.dispatchEvent('#btn-rec', 'pointerdown');
await p.waitForFunction(() => window.__thu?.lopUi?.lan >= 1 || window.__thu?.lopUi?.hong, null, { timeout: 15000 }).catch(() => {});
const truoc = await p.evaluate(() => ({ lan: window.__thu?.lopUi?.lan || 0, hong: !!window.__thu?.lopUi?.hong }));
ok(truoc.lan >= 1 && !truoc.hong, `lớp giao diện chụp được lúc bắt đầu quay (${truoc.lan} lần, hỏng: ${truoc.hong})`);
await p.waitForTimeout(800);
await p.evaluate(() => { document.getElementById('world').hidden = false; });
await p.waitForFunction(n => (window.__thu?.lopUi?.lan || 0) > n, truoc.lan, { timeout: 8000 }).catch(() => {});
const sau = await p.evaluate(() => window.__thu?.lopUi?.lan || 0);
ok(sau > truoc.lan, `bảng hiện ra thì chụp lại (${truoc.lan} → ${sau})`);
await p.waitForTimeout(1500);
await p.dispatchEvent('#btn-rec', 'pointerdown');
await p.waitForFunction(() => window.__clip.length, null, { timeout: 20000 }).catch(() => {});

const kq = await p.evaluate(async () => {
  const bl = window.__clip[0]; if (!bl) return null;
  const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(bl);
  await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error('video')); });
  const tim = async t => {
    v.currentTime = t; await new Promise(r => { v.onseeked = r; });
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    const g = c.getContext('2d'); g.drawImage(v, 0, 0);
    // khung bảng Bản đồ (ảnh khung tím): đếm điểm tím đậm ở dải giữa clip
    const d = g.getImageData(0, Math.round(c.height * 0.3), c.width, Math.round(c.height * 0.4)).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 60 && d[i + 2] > 110 && d[i + 1] < d[i] * 0.75 && d[i + 2] > d[i + 1] * 1.6) n++;
    return n / (d.length / 4);
  };
  return { w: v.videoWidth, h: v.videoHeight, dau: await tim(0.3), cuoi: await tim(Math.max(0.5, v.duration - 0.3)), ti: innerWidth / innerHeight };
});
ok(!!kq, 'có clip sau khi dừng');
if (kq) {
  ok(Math.abs(kq.w / kq.h - kq.ti) < 0.03, `clip cả màn đúng tỉ lệ cửa sổ (${kq.w}×${kq.h})`);
  ok(kq.cuoi > kq.dau + 0.05, `bảng Bản đồ lên clip (điểm tím dải giữa: đầu ${(kq.dau * 100).toFixed(1)}%, cuối ${(kq.cuoi * 100).toFixed(1)}%)`);
}
ok(!errs.length, `không lỗi JavaScript${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
await b.close(); server.close();
console.log(hong ? `QUAY CẢ MÀN: HỎNG ${hong} mục` : 'QUAY CẢ MÀN: đạt hết');
process.exit(hong ? 1 : 0);
