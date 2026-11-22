// Bài thử thiên phạt và ma bị đẩy khỏi Thiên Kiếm Tinh (src/game/thien-phat.js, ghost.js afterGhost; chủ dự án 22/11/2026 11:4x: "ai hoá ma khi ở
// Thiên Kiếm Tinh thì cứ mỗi 10s sẽ bị thiên phạt… ma nhân không còn hồi sinh trên Thiên Kiếm Tinh nữa"). Không cần trình duyệt.
// Chạy: node tools/thien-phat.test.mjs (tools/check.mjs gọi)
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const data = { maps: {} };
for (const f of readdirSync(new URL('../data/', import.meta.url))) if (f.endsWith('.json')) data[f.slice(0, -5)] = JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
for (const f of readdirSync(new URL('../data/maps/', import.meta.url))) if (f.endsWith('.json')) data.maps[f.slice(0, -5)] = JSON.parse(readFileSync(new URL('../data/maps/' + f, import.meta.url), 'utf8'));
globalThis.setTimeout = () => 0;   // tiếng nổ trễ trong hiệu ứng: bỏ

const { thienPhatTick, maNoiDen, tinhThanh } = await import('../src/game/thien-phat.js');
const { buildMap } = await import('../src/world/map.js');
const { afterGhost, maHoiSinh } = await import('../src/game/ghost.js');
const TP = data.pvp.ma.thien_phat, TK = tinhThanh({ data }), T = data.pvp.text;
assert.equal(TK, 'thien-kiem-phong', 'thiên phạt gắn với bản đồ của vòng pháp trận an toàn (Thiên Kiếm Tinh)');
assert.ok(TP.chu_ky === 10 && TP.pct > 0 && TP.pct <= 0.5 && TP.tang >= 0, 'thien_phat: 10 giây một đạo (lời chủ dự án), mỗi đạo một phần máu, đạo sau không nhẹ hơn');
const dao = n => Math.ceil(400 * TP.pct * (1 + TP.tang * (n - 1)));   // máu mất ở đạo thứ n (máu tối đa 400)

function moi(map = TK, ma = 3) {
  const g = { data, map: { id: map, def: data.maps[map], T: data.config.tile }, pvp: { ma }, player: { x: 1000, y: 1200, hp: 400, maxHp: 400, r: 5 }, fx: [], numbers: [], strikes: [], scorch: [],
    save: { realm: 1, layer: 5, flags: {}, visited: { 'thanh-khe': true, [TK]: true } }, time: 0,
    chu: [], tieng: [], toast(t) { this.chu.push(t); }, sfx(n) { this.tieng.push(n); }, number() {}, screen: { shake() {} } };
  for (const m of Object.values(data.maps)) for (const pt of m.portals || []) if (pt.fly && pt.need) g.save.flags[pt.need] = true;   // cổng bay đã mở (như ai vào game cũng có)
  return g;
}
const chay = (g, giay, dt = 0.25) => { for (let t = 0; t < giay - 1e-9; t += dt) thienPhatTick(g, dt); };

// 1. Ma đứng trên Thiên Kiếm Tinh: báo trước ngay; chưa đủ 10 giây thì chưa đánh; đủ 10 giây một đạo, mất đúng pct máu tối đa, có hình sét
{
  const g = moi();
  chay(g, 9.75);
  assert.equal(g.player.hp, 400, 'chưa đủ 10 giây đã bị đánh');
  assert.ok(g.chu.some(t => t.includes(T.thien_phat_bao.split('{s}')[1].trim().split(' ')[0])), `vừa tới phải báo trước (${g.chu})`);
  assert.equal(g.chu.length, 1, 'báo trước chỉ một lần');
  chay(g, 0.5);
  assert.equal(g.player.hp, 400 - dao(1), 'đạo thứ nhất mất đúng pct máu tối đa');
  assert.ok(g.fx.length > 0 && g.tieng.includes('thunder'), 'có hình sét và tiếng sấm');
  chay(g, 10);
  assert.equal(g.player.hp, 400 - dao(1) - dao(2), 'đạo thứ hai nặng hơn đạo thứ nhất đúng mức tang');
  assert.ok(dao(2) > dao(1), 'đạo sau phải nặng hơn');
  chay(g, 10);
  assert.equal(g.player.hp, 0, `25% + 37,5% + 50%: đạo thứ ba thì gục (khoảng 30 giây), còn ${g.player.hp}`);
  assert.ok(g.chu.includes(T.thien_phat_guc), 'gục vì thiên phạt có chữ báo');
}
// 2. Người thường trên Thiên Kiếm Tinh, ma ở tinh cầu khác, ma đang gục / đang bay: không bị đánh
{
  for (const [g, ten] of [[moi(TK, 0), 'người thường'], [moi('dao-xich-dien'), 'ma ở Xích Diễm Tinh']]) { chay(g, 40); assert.equal(g.player.hp, 400, `${ten} bị thiên phạt`); assert.equal(g.chu.length, 0, `${ten} bị báo thiên phạt`); }
  const g = moi(); g.ghost = { t: 0 }; chay(g, 40); assert.equal(g.player.hp, 400, 'đang gục (bong bóng hồn) mà vẫn bị đánh');
  const h = moi(); h.trip = {}; chay(h, 40); assert.equal(h.player.hp, 400, 'đang bay giữa hai tinh cầu mà vẫn bị đánh');
}
// 3. Rời Thiên Kiếm Tinh rồi quay lại: đếm lại từ đầu, báo lại
{
  const g = moi(); chay(g, 8);
  g.map = { ...g.map, id: 'dao-xich-dien', def: data.maps['dao-xich-dien'] }; chay(g, 5);
  g.map = { ...g.map, id: TK, def: data.maps[TK] }; chay(g, 8);
  assert.equal(g.player.hp, 400, 'rời đi rồi quay lại mà đồng hồ không đếm lại');
  assert.equal(g.chu.length, 2, 'quay lại phải báo lại');
  const h = moi(); chay(h, 20.25); assert.equal(h.player.hp, 400 - dao(1) - dao(2));
  h.map = { ...h.map, id: 'dao-xich-dien', def: data.maps['dao-xich-dien'] }; chay(h, 1); h.player.hp = 400;
  h.map = { ...h.map, id: TK, def: data.maps[TK] }; chay(h, 10.25);
  assert.equal(h.player.hp, 400 - dao(1), 'rời đi rồi quay lại: đạo đầu tính lại từ mức nhẹ nhất');
}
// 4. Ma gục trên Thiên Kiếm Tinh: hồi sinh rồi bay hồn tới tinh cầu khác đã mở (không phải Thiên Kiếm Tinh, làng tân thủ, động phủ, bí cảnh…)
{
  const g = moi(), di = new Set(), tq = new Map();
  for (let i = 0; i < 200; i++) { const id = maNoiDen(g, () => i / 200); di.add(id); }
  assert.ok(di.size >= 2 && !di.has(null), `ma gục ở Thiên Kiếm Tinh phải có tinh cầu khác để về (${[...di]})`);
  for (const id of di) {
    const d = data.maps[id];
    assert.ok(id !== TK && id !== data.config.start.map && id !== data.home.map && d.world && d.planet && !(d.rooms || []).length && !d.tower && !d.demon, `nơi về ${id} không hợp lệ`);
  }
  const yeu = moi(); yeu.save.realm = 0; yeu.save.layer = 5;   // Luyện Khí tầng 5: chỉ những tinh cầu đã mở theo tu vi
  for (let i = 0; i < 50; i++) { const id = maNoiDen(yeu, () => i / 50); tq.set(id, (tq.get(id) || 0) + 1); }
  for (const id of tq.keys()) { const need = data.realms.map_open?.[id]; assert.ok(need == null || need <= 4, `ma Luyện Khí tầng 5 bị đẩy tới ${id} (cần tổng tầng ${need})`); }
  assert.equal(maNoiDen(moi(TK, 0)), null, 'người thường gục ở Thiên Kiếm Tinh: hồi sinh tại chỗ như cũ');
  assert.equal(maNoiDen(moi('dao-xich-dien')), null, 'ma gục ở tinh cầu khác: hồi sinh trên chính tinh cầu đó như cũ');
}
// 5. afterGhost: ma ở Thiên Kiếm Tinh thì hồi sinh xong bay đi (không hỏi về động phủ); người thường như cũ
{
  const g = moi(); let bay = null, hoiSinh = 0;
  g.spawners = [];
  g.travel = async (id, sp, fly) => {   // như game.travel thật: dựng bản đồ, đặt người ở điểm tới sp
    bay = { id, sp, fly }; g.map = buildMap(data.maps[id], data.tiles, data.config.tile, data);
    const v = g.map.def.spawns[sp], c = g.map.center(v[0], v[1]); g.player.x = c.x; g.player.y = c.y;
  };
  let imLang = null;
  afterGhost(g, 'here', o => { hoiSinh++; imLang = !!o?.im; });
  await new Promise(r => setImmediate(r));
  assert.ok(hoiSinh === 1 && bay && bay.id !== TK && bay.fly, `ma gục ở Thiên Kiếm Tinh phải bay hồn đi (${JSON.stringify(bay)})`);
  assert.ok(g.chu.some(t => t.includes(data.maps[bay.id].name)), 'chữ báo nói hồn trôi tới đâu');
  assert.equal(imLang, true, 'bị đẩy đi thì hồi sinh không báo chữ "kéo tới nơi hoang vắng" chồng lên chữ bị đẩy');
  const sp = data.maps[bay.id].spawns.vao, v = g.map.center(sp[0], sp[1]);
  assert.ok(Math.hypot(g.player.x - v.x, g.player.y - v.y) > g.map.T * 8, 'tới nơi thì đứng chỗ xa làng như ma hồi sinh (không đứng giữa làng)');
  const h = moi(TK, 0); let bay2 = null; h.travel = async id => { bay2 = id; };
  let im2 = null; afterGhost(h, 'here', o => { im2 = !!o?.im; });
  assert.equal(im2, false, 'người thường gục: chữ hồi sinh như cũ');
  assert.equal(bay2, null, 'người thường gục ở Thiên Kiếm Tinh không bị đẩy đi');
  assert.equal(typeof maHoiSinh, 'function');
}
// 6. Vòng game thật gọi thiên phạt mỗi khung (pvp.js updatePvp), ghost.js gọi đẩy hồn đi
{
  const src = f => readFileSync(new URL('../src/game/' + f, import.meta.url), 'utf8');
  assert.ok(/export function updatePvp[\s\S]{0,200}thienPhatTick\(game, dt\)/.test(src('pvp.js')), 'pvp.js updatePvp không gọi thienPhatTick');
  assert.ok(/maNoiDen\(game\)[\s\S]{0,120}respawn\([\s\S]{0,80}maDayDi\(/.test(src('ghost.js')), 'ghost.js afterGhost không đẩy hồn ma đi');
  assert.ok(/!o\?\.im\) game\.toast\(ma \?/.test(readFileSync(new URL('../src/game/game.js', import.meta.url), 'utf8')), 'game.js respawn không nhận o.im (chữ hồi sinh chồng chữ bị đẩy)');
}
console.log(`✅ Thiên phạt: ${TP.chu_ky} giây một đạo, ${Math.round(TP.pct * 100)}% máu tăng dần (đạo 3 gục), chỉ ma trên Thiên Kiếm Tinh; ma gục ở đó hồi sinh ở tinh cầu khác`);
