// Bài thử hàm máy chủ luc-chien (supabase/functions/luc-chien; chủ dự án 23/11/2026 19:58, máy chủ tự tính Lực chiến):
// (1) đoạn code đã gói (game.js) cho ĐÚNG số như code game đang chạy (src/game/stats.js + achieve.js) trên nhiều kiểu bản lưu;
// (2) danh sách tệp data hàm tải về (TEP trong index.ts) đủ mọi tệp code tính Lực chiến đọc tới, thiếu là báo đỏ (hàm sẽ tính sai lặng lẽ);
// (3) bản lưu hỏng / thiếu trường không làm hàm ném lỗi giữa chừng mà ra một số (hoặc lỗi riêng của người đó, người khác vẫn tính);
// (4) BAN đúng là băm của LC.toString(): hàm máy chủ băm lại lúc chạy để biết bản đã chép lên có đúng từng ký tự.
// Chạy ở gốc kho: node tools/luc-chien.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { playerStats as psNguon } from '../src/game/stats.js';
import { power as powNguon } from '../src/game/achieve.js';
import { playerStats as psGoi, power as powGoi, BAN, NGUON } from '../supabase/functions/luc-chien/game.js';
import { bamCode } from './luc-chien-bam.mjs';

const goc = {};
for (const f of readdirSync('data')) if (f.endsWith('.json')) goc[f.slice(0, -5)] = JSON.parse(readFileSync('data/' + f, 'utf8'));
const TEP = JSON.parse(/const TEP = (\[[^\]]*\])/.exec(readFileSync('supabase/functions/luc-chien/index.ts', 'utf8'))[1].replace(/'/g, '"').replace(/\s+/g, ''));
const doc = new Set(), data = new Proxy(goc, { get(t, k) { if (typeof k === 'string') doc.add(k); return t[k]; } });

const L = a => a.map(([s, t, v]) => ({ s, t, v }));
const dau = o => Object.keys(o).find(k => !k.startsWith('_'));
const pet = dau(goc.pets.pets), mount = dau(goc.pets.mounts), comps = Object.keys(goc.companions.list).filter(id => goc.npcs[id]).slice(0, 2);
const outfit = dau(goc.fashion.list), look = goc.heroes.default, toc = dau(goc['tiem-nang'].toc), tech = Object.keys(goc.techniques.list).slice(0, 3);
const pbt = Object.keys(goc['phap-bao'].types).slice(0, 3), pbg = goc['phap-bao'].grades.map(g => g.id);
const ban = [
  { ten: 'người mới', s: { realm: 0, layer: 1, weapon: 'kiem', bag: [], equip: {} } },
  { ten: 'Kim Đan đủ thứ', s: {
    realm: 2, layer: 9, element: 'hoa', weapon: 'kiem', look, outfit,
    bag: [
      { uid: 1, base: 'van-van-ngoa', rarity: 'thien', lvl: 25, plus: 10, main: { speed: 7 }, el: 'hoa', lines: L([['cdr', 4, 6], ['hp_pct', 2, 9], ['crit', 3, 6]]), sockets: ['luc-ngoc:5'] },
      { uid: 2, base: 'thiet-thuong', rarity: 'thien', lvl: 25, plus: 10, main: { atk: 42 }, el: 'hoa', lines: L([['atk_pct', 3, 9], ['crit_dmg', 4, 54]]), sockets: ['hong-ngoc:8', 'hong-ngoc:4'] },
      { uid: 3, base: 'bo-can', rarity: 'dia', lvl: 25, plus: 10, main: { hp: 105 }, lines: L([['hp', 2, 90]]), sockets: [] },
    ],
    equip: { giay: 1, 'vu-khi': 2, mu: 3 }, techSlots: tech, techs: Object.fromEntries(tech.map(id => [id, { lv: 10 }])), flags: { boiNguyen: 10 },
    pet, pets: { [pet]: { lv: 40, star: 10, evo: true, lines: L([['atk_pct', 2, 8], ['crit', 1, 3]]) } },
    companion: comps[0], companion2: comps[1], comps: { [comps[0]]: { lv: 30, lines: L([['atk_pct', 5, 27]]) }, [comps[1]]: { lv: 30, lines: L([['crit_dmg', 2, 31]]) } },
    mount, mounts: { [mount]: true }, mountLine: { [mount]: { s: 'crit', t: 2, v: 6 } }, outfitLine: { [`${outfit}:${look}`]: { s: 'crit_dmg', t: 4, v: 41 } },
    tiem: { toc, goc: { atk_pct: 2.5 }, cong: { atk_pct: 6, crit: 2 }, max: 2 },
    phapBao: { items: pbt.map((type, i) => ({ uid: 10 + i, type, grade: pbg[i % pbg.length], lv: 15, slots: 3, mods: [] })), wear: [10, 11, 12, null] },
  } },
  { ten: 'trường lạ, thiếu', s: { realm: 9, layer: 99, bag: [{ uid: 1, base: 'khong-co' }], equip: { giay: 1, mu: 5 }, pets: null, tiem: { toc: 'khong-co' } } },
];
let n = 0;
for (const { ten, s } of ban) {
  const a = { ...structuredClone(s), gems: {}, mats: {} }, b = structuredClone(a);
  let pa, pb, ea, eb;
  try { pa = powNguon({ data }, psNguon(a, data)); } catch (e) { ea = e.message; }
  try { pb = powGoi({ data }, psGoi(b, data)); } catch (e) { eb = e.message; }
  assert.equal(pb, pa, `${ten}: gói ra ${pb}, code game ra ${pa}`);
  assert.equal(eb, ea, `${ten}: lỗi khác nhau`);
  if (pa != null) { assert.ok(Number.isFinite(pa) && pa >= 0, `${ten}: Lực chiến phải là số`); n++; }
}
assert.ok(n >= 2, 'ít nhất hai bản lưu ra số');
const thieu = [...doc].filter(k => goc[k] && !TEP.includes(k));
assert.deepEqual(thieu, [], `TEP trong supabase/functions/luc-chien/index.ts thiếu tệp data code đọc tới: ${thieu.join(', ')}`);
assert.match(BAN, /^[0-9a-f]{16}$/);
assert.equal(bamCode(NGUON), BAN, 'BAN phải là băm của LC.toString() (hàm máy chủ tự kiểm bằng cách này)');
console.log(`luc-chien: ok (${n} bản lưu, đọc ${[...doc].filter(k => goc[k]).length} tệp data, bản gói ${BAN})`);
