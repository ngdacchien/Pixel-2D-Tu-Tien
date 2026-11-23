// Vòng sáng linh khí quanh gốc Cổ Thụ Ngàn Năm (chủ dự án 23/11/2026 15:33: "vài vòng sáng linh khí bao quanh cây cổ thụ"; luật ở src/game/co-thu.js).
// Vẽ bằng điểm ảnh nguyên trên mặt đất, dưới chân người: ba vòng hạt sáng xoay ngược chiều nhau, vòng ngoài đúng mép vùng không ai đánh ai
// (data/pvp.json → server.ma.co.r). Cây càng tích nhiều linh khí (game.coThu.lk, tin 'ctl' của phòng / p2d_co_thu_xem) thì vòng càng sáng, càng dày
// hạt; người đang ngồi trong vòng có sợi linh khí từ gốc cây chảy về (người thường) hay từ người chảy lên cây (ma sám hối).
const MAU = '#9fe8ff', VANG = '#ffe08a', TIM = '#e8d6ff';

function hat(ctx, x, y, c, s = 1) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), s, s); }

export function drawCoThu(ctx, game, t) {
  const c = game.data.pvp?.server?.ma?.co;
  if (!c || game.map?.id !== c.map) return;
  const lk = game.coThu?.lk || 0, sang = Math.min(1, 0.35 + Math.log10(1 + lk) / 7);   // 0 linh khí: vẫn thấy vòng; khoảng 10 triệu: sáng hết mức
  const vong = [[c.r * 0.42, 0.5, VANG], [c.r * 0.72, -0.32, MAU], [c.r, 0.2, MAU]];
  for (const [r, toc, mau] of vong) {
    const n = Math.round(r * 2 * Math.PI / 3);   // vành liền: 3 đơn vị một hạt
    for (let i = 0; i < n; i++) {
      const g = i / n * Math.PI * 2, x = c.x + Math.cos(g) * r, y = c.y + Math.sin(g) * r;
      const song = 0.5 + 0.5 * Math.sin(g * 3 - t * toc * 6);   // sóng sáng chạy quanh vành
      ctx.globalAlpha = sang * (0.22 + 0.5 * song * song); hat(ctx, x - 1, y - 1, mau, 2);
    }
    const so = Math.round(8 + 10 * sang);   // hạt sáng trắng chạy trên vành
    for (let i = 0; i < so; i++) {
      const g = t * toc + i / so * Math.PI * 2;
      ctx.globalAlpha = sang * 0.9;
      hat(ctx, c.x + Math.cos(g) * r - 1, c.y + Math.sin(g) * r - 1, '#ffffff', 2);
    }
  }
  // hạt linh khí bốc lên từ trong vòng
  for (let i = 0; i < 10; i++) {
    const k = (t * 0.25 + i / 10) % 1, g = i * 2.399, rr = c.r * (0.2 + 0.7 * ((i * 0.37) % 1));
    ctx.globalAlpha = sang * (1 - k) * 0.8;
    hat(ctx, c.x + Math.cos(g) * rr, c.y + Math.sin(g) * rr - k * 46, i % 3 ? MAU : VANG);
  }
  // sợi linh khí giữa gốc cây và người đang ngồi trong vòng (mình và người khác)
  const ngoi = [];
  const p = game.player;
  if (p?.meditating && Math.hypot(p.x - c.x, p.y - c.y) <= c.r) ngoi.push([p.x, p.y, (game.pvp?.ma || 0) > 0]);
  for (const o of game.others?.list?.values?.() || []) {
    if (o.x == null || !o.meditating || Math.hypot(o.x - c.x, o.y - c.y) > c.r) continue;
    ngoi.push([o.x, o.y, +o.ma > 0]);
  }
  for (const [x, y, ma] of ngoi) {
    for (let j = 0; j < 6; j++) {
      let k = (t * 0.6 + j / 6) % 1;
      if (ma) k = 1 - k;   // ma: tu vi chảy lên cây; người thường: linh khí cây chảy về người
      const px = c.x + (x - c.x) * k, py = c.y - 10 + (y - 8 - (c.y - 10)) * k - Math.sin(k * Math.PI) * 14;
      ctx.globalAlpha = sang * Math.sin(k * Math.PI);
      hat(ctx, px, py, ma ? TIM : MAU, 2);
    }
  }
  ctx.globalAlpha = 1;
}
