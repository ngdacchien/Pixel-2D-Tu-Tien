// Mục Thân pháp trong bảng Nhân vật → Công pháp (chủ dự án 22/11/2026 04:25: "trong mục công pháp, gần ô công pháp chiêu thức, sẽ thêm 1 ô thân pháp…
// cũng có các ô khảm"; src/ui/self-panel.js gọi renderThanPhap). Trên: chuỗi năm nhát (chém → đâm → xuyên → hai ô khảm), chạm ô khảm để chọn ô. Dưới: các
// thức, cái chưa mở hiện mờ kèm chỗ mở; chạm một thức đã mở để khảm vào ô đang chọn. Biểu tượng thức vẽ bằng code từ chính hình vũ khí đang cầm.
// Luật ở src/game/than-phap.js, số và chữ ở data/than-phap.json. Kiểu: than-phap.css.
import { TP, tpOn, tpThuc, tpO, tpOMo, tpDat, tpChuoi } from '../game/than-phap.js';
import { hoSoSprite, blit } from '../render/draw-flyweapon.js';
import { goc } from '../core/build.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
const so = x => String(Math.round(x * 100) / 100).replace('.', ',');
let cssOn = false;
function css() { if (cssOn) return; cssOn = true; const l = el('link'); l.rel = 'stylesheet'; l.href = goc('src/ui/than-phap.css'); document.head.append(l); }

// Sát thương của một thức, nói bằng lần nhát chém thường (số lấy từ data/than-phap.json)
function satThuong(id, d, X) {
  if (id === 'anh-kiem') return `${d.n} bản sao, ${fill(X.sat, { x: so(d.mul) })}`;
  if (id === 'khai-thien') return `${fill(X.sat1, { x: so(d.mul) })}, mọi kẻ trên đường chém`;
  if (id === 'bach-thu') return `${d.n} nhát, ${fill(X.sat, { x: so(d.mul) })}; nhát cuối ${so(d.cuoi)}`;
  if (id === 'thu-vong') return `Gom và kéo quái về, tổng ${so(d.mul + d.lan2 + d.keo)} lần nhát chém`;
  if (id === 'thien-tran') return `${fill(X.sat1, { x: so(d.mul) })} cả vùng, choáng ${so(d.choang)} giây`;
  if (id === 'huyen-vuc') return `${d.n} nhát chia cho mục tiêu bị khoá, ${fill(X.sat, { x: so(d.mul) })}`;
  return '';
}

// Biểu tượng một thức (vẽ một lần mỗi lần mở mục): hình vũ khí đang cầm cộng một nét riêng của thức
function icon(game, id, mau) {
  const c = el('canvas', 'tpv-hinh'), x = c.getContext('2d'), W = 40, ws = hoSoSprite(game, game.hoSo);
  c.width = W; c.height = W;
  x.imageSmoothingEnabled = false; x.lineCap = 'round';
  const vk = (cx, cy, a, k, al = 1) => { if (!ws?.im) return; x.save(); x.globalAlpha = al; blit(x, ws, ws.im, cx, cy, a, k); x.restore(); };
  const net = (w, a = 1) => { x.globalAlpha = a; x.strokeStyle = mau; x.lineWidth = w; };
  x.fillStyle = '#100c16'; x.fillRect(0, 0, W, W);
  if (id === 'anh-kiem') { for (let i = 0; i < 5; i++) vk(8 + i * 6, 26 - Math.abs(i - 2) * 4, -Math.PI / 2 + (i - 2) * 0.35, 0.9, 0.45 + 0.13 * i); }
  else if (id === 'thu-vong') { net(1); x.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2; x.lineTo(20 + Math.cos(a) * 14, 21 + Math.sin(a) * 10); } for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.moveTo(20, 21); x.lineTo(20 + Math.cos(a) * 14, 21 + Math.sin(a) * 10); } x.stroke(); vk(20, 20, -0.8, 0.8); }
  else if (id === 'thien-tran') { net(2, 0.8); x.beginPath(); x.ellipse(20, 33, 12, 4, 0, 0, Math.PI * 2); x.stroke(); vk(20, 18, Math.PI / 2, 1.5); }
  else if (id === 'bach-thu') { net(1, 0.9); x.beginPath(); for (let i = 0; i < 7; i++) { const a = -0.35 + i * 0.12; x.moveTo(6, 20); x.lineTo(6 + Math.cos(a) * 32, 20 + Math.sin(a) * 32); } x.stroke(); vk(26, 20, 0, 0.9); }
  else if (id === 'huyen-vuc') { const g = x.createRadialGradient(20, 22, 2, 20, 22, 17); g.addColorStop(0, '#05020a'); g.addColorStop(0.75, '#2a0f44'); g.addColorStop(1, mau); x.fillStyle = g; x.beginPath(); x.ellipse(20, 22, 17, 12, 0, 0, Math.PI * 2); x.fill(); net(1, 0.9); x.strokeStyle = '#ff3d7e'; x.beginPath(); x.moveTo(9, 14); x.lineTo(31, 30); x.moveTo(31, 14); x.lineTo(9, 30); x.stroke(); vk(20, 20, -0.6, 0.8); }
  else if (id === 'khai-thien') { net(3, 0.85); x.beginPath(); x.ellipse(14, 20, 16, 16, 0, -1.1, 1.1); x.stroke(); net(1.2, 1); x.strokeStyle = '#ffffff'; x.stroke(); vk(13, 20, -Math.PI / 2, 1.1); }
  return c;
}

export function renderThanPhap(game, st, mid, bar) {
  css();
  const S = TP(game.data), X = S?.text || {}, wrap = el('div', 'tpv');
  mid.classList.remove('sheet'); bar.hidden = true; bar.replaceChildren();
  if (!tpOn(game)) { mid.replaceChildren(wrap); return; }
  const o = tpO(game), co = tpThuc(game), chuoi = tpChuoi(game);
  if (!(st.tpSlot >= 0 && st.tpSlot < o.length) || !tpOMo(game, st.tpSlot)) st.tpSlot = 0;
  const veLai = () => renderThanPhap(game, st, mid, bar);
  wrap.append(el('div', 'tpv-tieu', fill(X.tieu_de, { n: chuoi.length })));
  // Chuỗi năm nhát: ba nhát cố định, hai ô khảm
  const hang = el('div', 'tpv-chuoi');
  S.nhat.forEach((n, i) => {
    if (i) hang.append(el('i', 'tpv-mui', '›'));
    const nut = el('button', 'tpv-nhat'), so1 = el('small', null, fill(X.nhat, { i: i + 1 }));
    if (n.o == null) { nut.append(so1, el('b', null, n.ten)); nut.title = n.mo_ta; nut.disabled = true; hang.append(nut); return; }
    const mo = tpOMo(game, n.o), id = o[n.o], d = id && S.thuc[id];
    nut.classList.add('o'); nut.classList.toggle('on', st.tpSlot === n.o && mo); nut.classList.toggle('khoa', !mo);
    if (d) { nut.style.setProperty('--mau', d.mau || '#8fd8ff'); nut.append(icon(game, id, d.mau || '#8fd8ff')); }
    nut.append(so1, el('b', null, !mo ? X.khoa : d ? d.ten : X.o_trong));
    nut.onclick = () => { if (!mo) { game.toast?.(S.o[n.o].mo_ghi || X.khoa, 2.5); return; } st.tpSlot = n.o; game.sfx?.('click'); veLai(); };
    hang.append(nut);
  });
  wrap.append(hang, el('div', 'tpv-ghi', fill(X.ghi, { s: so(S.cua_so) })), el('div', 'tpv-ghi vang', fill(X.chon_o, { i: st.tpSlot + 4 })));
  // Các thức
  for (const [id, d] of Object.entries(S.thuc)) {
    const mo = co.includes(id), i = o.indexOf(id), the = el('div', 'tpv-the' + (mo ? '' : ' khoa') + (i >= 0 ? ' mang' : '')), dau = el('div', 'tpv-dau'), ten = el('div', 'tpv-ten');
    the.style.setProperty('--mau', d.mau || '#8fd8ff');
    ten.append(el('b', null, d.ten), el('small', null, [fill(X.day, { ai: d.day }), i >= 0 ? fill(X.dang_o, { i: i + 4 }) : !mo ? `${X.khoa} · ${d.mo_ghi}` : ''].filter(Boolean).join(' · ')));
    dau.append(icon(game, id, d.mau || '#8fd8ff'), ten); the.append(dau, el('div', 'tpv-ta', d.mo_ta), el('div', 'tpv-sat', satThuong(id, d, X)));
    if (mo && o[st.tpSlot] !== id) {
      const b = el('button', 'tpv-nut', fill(X.kham, { i: st.tpSlot + 4 }));
      b.onclick = () => { if (tpDat(game, st.tpSlot, id)) { game.sfx?.('pickup'); veLai(); } };
      the.append(b);
    }
    wrap.append(the);
  }
  const keep = mid.scrollTop; mid.replaceChildren(wrap); mid.scrollTop = keep;
}
