// Dấu truyện: việc người chơi đã làm trong một nhiệm vụ chính để lại một dấu nhỏ trên bản đồ CỦA RIÊNG HỌ, quay lại lúc nào cũng còn thấy
// (ngọn nến thứ mười hai trên bàn lễ trước Hỏa Quật…). Khai ở data/story.json → dau: [{ co: cờ trong save.flags, map, at: [ô x, ô y], kieu, mau }].
// Dấu là hiệu ứng vẽ bằng code đặt lên vật đã có sẵn trên bản đồ, không thêm hình tĩnh nào. Kiểu:
//   nen  một ngọn lửa nến nhỏ lay nhẹ, có quầng sáng (src/render/draw-lights.js đọc f.dau để khoét bóng tối)
//   the  một tấm thẻ gỗ nhỏ có lỗ xỏ dây, thỉnh thoảng ánh lên một nét (thẻ tên người chơi đặt lên bàn lễ lúc vào quật; ra thì lấy lại: lệnh unflag tắt cờ)
//   bep  bếp lửa giữa trại: hai thanh củi bắt chéo, lửa nhảy, than đỏ, có quầng sáng (trại tán tu Hắc Phong dựng lại)
//   bat  một cái bát mẻ rửa sạch, thỉnh thoảng loé lên (bát của Mặc Ảnh trước cửa Hắc Phong Động)
//   bat-canh  cái bát ấy có canh: mặt canh vàng, hơi nóng bốc lên uốn lượn
//   giay  một chiếc giày nhỏ, mũi quay ra đường (lệ làng Thanh Khê: để người đi xa biết lối về)
// Một cờ có thể có nhiều dấu (bếp và mấy ngọn đèn quanh trại): mỗi dấu là một cặp cờ + chỗ đặt.
// Cờ tắt (unflag) thì dấu cũng mất ở nhịp kế.
import { addFx } from './combat.js';
import { every } from '../core/ticker.js';

const VE = {
  nen(ctx, f, k, game) {
    const t = game.time || 0, x = Math.round(f.x), y = Math.round(f.y), lay = Math.sin(t * 9 + f.seed) > 0.4 ? 1 : 0, cao = 3 + (Math.sin(t * 5 + f.seed * 2) > 0 ? 1 : 0);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.16; ctx.fillStyle = f.color; ctx.fillRect(x - 4, y - cao - 4, 9, cao + 7);   // quầng
    ctx.globalAlpha = 0.9; ctx.fillRect(x - 1 + lay, y - cao, 2, cao);   // thân lửa
    ctx.fillStyle = '#fff6d8'; ctx.fillRect(x + lay, y - 2, 1, 2);   // lõi sáng
    ctx.restore();
  },
  the(ctx, f, k, game) {
    const t = game.time || 0, x = Math.round(f.x), y = Math.round(f.y), anh = (t * 0.5 + f.seed) % 3 < 0.18;
    ctx.save();
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(x - 3, y - 2, 7, 5);   // viền
    ctx.fillStyle = f.color; ctx.fillRect(x - 2, y - 1, 5, 3);   // mặt gỗ
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x - 1, y, 3, 1);   // nét khắc tên
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(x + 1, y - 1, 1, 1);   // lỗ xỏ dây
    if (anh) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.fillStyle = '#fff6d8'; ctx.fillRect(x - 2, y - 1, 2, 1); }
    ctx.restore();
  },
  bep(ctx, f, k, game) {
    const t = game.time || 0, x = Math.round(f.x), y = Math.round(f.y);
    ctx.save();
    ctx.fillStyle = '#3a2416'; ctx.fillRect(x - 6, y, 12, 2); ctx.fillRect(x - 5, y - 1, 2, 1); ctx.fillRect(x + 3, y - 1, 2, 1);   // hai thanh củi bắt chéo
    ctx.fillStyle = '#6a3a1e'; ctx.fillRect(x - 4, y, 3, 1); ctx.fillRect(x + 1, y + 1, 3, 1);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const a = Math.sin(t * (6 + i * 1.7) + f.seed + i * 2.1), h = 5 + i % 2 * 2 + (a > 0 ? 2 : 0), dx = i - 1 + (a > 0.5 ? 1 : 0);   // ba lưỡi lửa nhảy so le
      ctx.globalAlpha = 0.85; ctx.fillStyle = i === 1 ? '#ffd98a' : f.color; ctx.fillRect(x + dx * 2 - 1, y - h, 2, h); }
    ctx.globalAlpha = 0.95; ctx.fillStyle = '#fff6d8'; ctx.fillRect(x - 1, y - 2, 2, 2);   // lõi
    for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i * 0.25 + f.seed * 0.01) % 1;   // đốm than bay lên
      ctx.globalAlpha = (1 - q) * 0.9; ctx.fillStyle = '#ff9a5a'; ctx.fillRect(Math.round(x + Math.sin(q * 6 + i * 2) * 3), Math.round(y - 6 - q * 14), 1, 1); }
    ctx.restore();
  },
  bat(ctx, f, k, game) {
    const t = game.time || 0, x = Math.round(f.x), y = Math.round(f.y), anh = (t * 0.4 + f.seed) % 4 < 0.22;
    ctx.save();
    ctx.fillStyle = '#1e1a28'; ctx.fillRect(x - 4, y - 2, 9, 1); ctx.fillRect(x - 3, y - 1, 7, 2); ctx.fillRect(x - 2, y + 1, 5, 1);   // viền bát
    ctx.fillStyle = f.color; ctx.fillRect(x - 3, y - 1, 7, 1); ctx.fillRect(x - 2, y, 5, 1);   // thân sứ
    ctx.fillStyle = '#1e1a28'; ctx.fillRect(x + 2, y - 2, 2, 1);   // chỗ mẻ trên miệng
    if (anh) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8; ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - 1, 2, 1); }
    ctx.restore();
  },
  'bat-canh'(ctx, f, k, game) {
    VE.bat(ctx, { ...f, color: '#c8c0e0' }, k, game);
    const t = game.time || 0, x = Math.round(f.x), y = Math.round(f.y);
    ctx.save();
    ctx.fillStyle = f.color; ctx.fillRect(x - 3, y - 2, 6, 1);   // mặt canh
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3 + f.seed * 0.01) % 1;   // ba sợi hơi uốn lên rồi tan
      ctx.globalAlpha = Math.min(1, q * 4) * (1 - q) * 0.6; ctx.fillStyle = '#fff4e0';
      ctx.fillRect(Math.round(x - 2 + i * 2 + Math.sin(q * 7 + i) * 2), Math.round(y - 4 - q * 12), 1, 2); }
    ctx.restore();
  },
  giay(ctx, f, k, game) {
    const t = game.time || 0, x = Math.round(f.x), y = Math.round(f.y), anh = (t * 0.35 + f.seed) % 5 < 0.2;
    ctx.save();
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(x - 4, y - 1, 8, 3); ctx.fillRect(x - 4, y - 3, 3, 2);   // viền: cổ giày bên trái, mũi quay phải (ra đường)
    ctx.fillStyle = f.color; ctx.fillRect(x - 3, y, 6, 1); ctx.fillRect(x - 3, y - 2, 1, 2);   // vải giày
    ctx.fillStyle = '#e8d8c0'; ctx.fillRect(x - 3, y + 1, 7, 1);   // đế
    if (anh) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; ctx.fillStyle = '#fff6d8'; ctx.fillRect(x + 1, y, 2, 1); }
    ctx.restore();
  },
};
const SANG = { nen: 1, bep: 1 };   // kiểu dấu có quầng sáng trong bóng tối
export const DAU_KIEU = Object.keys(VE);

export function createDauTruyen(game) {
  const L = game.data.story.dau || [];
  if (!L.length) return;
  every(() => {
    const s = game.save, m = game.map;
    if (!s?.flags || !m || game.trip) return;
    for (const f of game.fx) if (f.dau && !s.flags[f.dau]) f.life = 0;   // cờ đã tắt: dấu mất
    for (const d of L) {
      const key = d.co + '@' + d.at;
      if (d.map !== m.id || !s.flags[d.co] || !VE[d.kieu] || game.fx.some(f => f.dauKey === key && f.map === m.id && f.life > 0)) continue;
      const c = m.center(d.at[0], d.at[1]);
      addFx(game, { type: 'dau', dau: d.co, dauKey: key, sang: SANG[d.kieu] || 0, map: m.id, x: c.x, y: c.y, life: 1e9, color: d.mau || '#ffb060', seed: d.at[0] * 7 + d.at[1], draw: VE[d.kieu] });
    }
  }, 700);
}
