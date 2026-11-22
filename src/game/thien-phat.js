// Thiên phạt và ma bị đẩy khỏi Thiên Kiếm Tinh (chủ dự án 22/11/2026 11:4x: "ai hoá ma khi ở Thiên Kiếm Tinh thì cứ mỗi 10s sẽ bị thiên phạt…
// sau đó hồi sinh ở hành tinh khác, bây giờ ma nhân không còn hồi sinh trên Thiên Kiếm Tinh nữa"; người mới kêu bị ma đánh mãi ở chỗ vào game).
// - Đang là ma mà đứng trên Thiên Kiếm Tinh (bản đồ của vòng pháp trận an toàn, data/pvp.json → server.safe.map): cứ ma.thien_phat.chu_ky giây
//   một đạo sét trời đánh thẳng xuống, mất pct máu tối đa (không trừ phòng ngự, không né được, trong vòng pháp trận cũng bị: vòng che người, không
//   che ma khí). Vừa tới / vừa thành ma ở đó thì báo trước. Người cùng tinh cầu thấy sét (hiệu ứng viết một lần hu-thien-phat, dien.js).
// - Ma gục trên Thiên Kiếm Tinh (bị diệt, bị thiên phạt, cách nào cũng vậy) thì hồi sinh ở một tinh cầu khác đã mở cho mình, chỗ ngẫu nhiên xa làng
//   (ghost.js afterGhost → maDayDi). Điểm ma, tu vi, Linh Thạch của lần bị diệt vẫn theo luật cũ (máy chủ phòng, p2d_pvp_tra).
// Chỉ máy của chính con ma tính (sát thương bằng code máy khách như sát thương của quái); không đổi máy chủ.
import { tribBolt } from './trib-sky.js';
import { addFx, addNumber } from './combat.js';
import { hieuUng, dien } from './dien.js';
import { whyNot } from './starmap.js';
import { toiMa } from './pvp-ma.js';

const P = game => game.data.pvp;
const C = game => P(game)?.ma?.thien_phat;
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
const PAL = ['#ffffff', '#fff2a8', '#ffc83a'];   // sét trời: trắng lõi, vàng kim (khác sét kiếp theo cảnh giới)
export const tinhThanh = game => P(game)?.server?.safe?.map;   // Thiên Kiếm Tinh

// Hình sét thiên phạt giáng vào thân e (mình hoặc người khác đang thấy). Chỉ để nhìn: không đổi máu ai (máy người xem cũng chạy hàm này)
hieuUng('thien-phat', {
  gap: 2,
  ve(game, e) {
    tribBolt(game, e.x, e.y - 4, { pal: PAL, fade: 2 });
    addFx(game, { type: 'ring', x: e.x, y: e.y - 8, r: 34, color: PAL[2], life: 0.55, fill: true });
    addFx(game, { type: 'ring', x: e.x, y: e.y - 8, r: 56, color: PAL[0], life: 0.4 });
    game.sfx?.('thunder', e === game.player ? 1 : 0.6);
  },
});

// Mỗi khung (pvp.js updatePvp): đếm giờ, tới nhịp thì giáng. tpT: giây từ đạo trước; tpN: số đạo đã giáng từ lúc tới (rời đi / hết ma / gục thì về 0).
// Đạo thứ n mất pct × (1 + tang × (n − 1)) máu tối đa: đạo sau nặng hơn đạo trước, đứng lì hồi máu cũng không trụ lâu được (25% → 37,5% → 50%…)
export function thienPhatTick(game, dt) {
  const c = C(game), p = game.player, s = game.pvp;
  if (!c || !s || !p) return;
  if (!toiMa(game) || game.map?.id !== tinhThanh(game) || game.ghost || game.trip || p.hp <= 0) { s.tpT = 0; s.tpN = 0; s.tpBao = false; return; }
  if (!s.tpBao) { s.tpBao = true; game.toast(fill(P(game).text.thien_phat_bao, { s: c.chu_ky }), 5); game.sfx?.('thunder', 0.5); }
  s.tpT = (s.tpT || 0) + dt;
  if (s.tpT < c.chu_ky) return;
  s.tpT -= c.chu_ky;
  s.tpN = (s.tpN || 0) + 1;
  const n = Math.max(1, Math.ceil(p.maxHp * c.pct * (1 + (c.tang || 0) * (s.tpN - 1))));
  dien(game, 'thien-phat');
  p.hp = Math.max(0, p.hp - n); p.flash = 0.18;
  addNumber(game, p.x, p.y - 16, n, PAL[1], true);
  game.screen?.shake(5, 0.3);
  if (p.hp <= 0) game.toast(P(game).text.thien_phat_guc, 3.5);
}

// Ma gục trên Thiên Kiếm Tinh: tinh cầu khác để hồi sinh (đã mở cho mình như trên Tinh đồ: đủ tu vi, đã tới hoặc có cổng bay; bỏ làng tân thủ,
// động phủ, bí cảnh, tháp, đài, Ma Vương, tinh cầu tông môn). null: không phải ma / không ở đó / không còn nơi nào (hồi sinh như cũ)
export function maNoiDen(game, rnd = Math.random) {
  if (!toiMa(game) || game.map?.id !== tinhThanh(game)) return null;
  const D = game.data, cam = new Set([tinhThanh(game), D.config.start?.map, D.home?.map]), ds = [];
  for (const b of D.starmap.bodies) for (const x of [b, ...(b.moons || [])]) {
    const d = x.map && D.maps[x.map];
    if (!d || cam.has(x.map) || x.kh || !d.world || !d.planet || d.demon || d.tower || d.indoor || d.arena || (d.rooms || []).length) continue;
    if (whyNot(game, x === b ? b : { ...x, parent: b })) continue;
    ds.push(x.map);
  }
  return ds.length ? ds[Math.floor(rnd() * ds.length) % ds.length] : null;
}

// Bay hồn ma tới tinh cầu id (đã hồi sinh tại chỗ trên Thiên Kiếm Tinh), tới nơi thì đứng ở chỗ ngẫu nhiên xa làng như ma hồi sinh (choCho: ghost.js maHoiSinh)
export async function maDayDi(game, id, choCho) {
  const T = P(game).text, name = game.data.maps[id]?.name || id;
  game.toast(fill(T.ma_bi_day, { name }), 4);
  await game.travel(id, 'vao', true, { text: fill(T.ma_bi_day_bay, { name }), kind: 'flight' });
  const c = game.map?.id === id ? choCho(game) : null, p = game.player;
  if (c && p) { p.x = c.x; p.y = c.y; game.screen?.snap?.(c.x, c.y); }
}
