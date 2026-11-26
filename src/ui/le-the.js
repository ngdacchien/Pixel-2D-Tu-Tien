// Màn lễ thức tỉnh thể phách (src/game/le-the.js gọi game.leTheUI(mã) sau khi kết quả đã ghi vào bản lưu).
// Sáu bậc phẩm xếp thành tháp, Phàm dưới cùng, Tiên trên cùng; dưới chân tháp là viên Kim Đan. Đan hoả xông lên từng bậc: mỗi bậc là một lần
// xung phá (bậc kế chớp, tháp rung), phá được thì bậc ấy sáng hẳn và lửa lên tiếp, bậc sau lâu hơn bậc trước; tới bậc của mình thì xung thêm
// mấy lần mà không phá nổi, lửa lắng lại. Rồi ấn thể chất nở ra theo màu phẩm, hiện tên, phẩm, đặc điểm, lai lịch, từng dòng chỉ số trời cho.
// Chạm lúc đang xông: chạy nhanh tới kết quả (không bỏ qua kết quả). Game đứng yên trong lúc lễ (game.uiOpen). Đang Tự hành / Tự đánh thì
// tự nhận sau ít giây. Số và chữ: data/the-chat.json → le. Kiểu: le-the.css.
import { goc } from '../core/build.js';
import { TC, phamThe, thePct } from '../game/the-chat.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function createLeTheUI(game) {
  const C = TC(game.data);
  if (!C) return;
  const css = el('link'); css.rel = 'stylesheet'; css.href = goc('src/ui/le-the.css'); document.head.append(css);
  const root = el('div'); root.id = 'le-the'; root.hidden = true; document.body.append(root);
  game.leTheUI = ma => new Promise(xong => {
    const L = C.le, t = C.the[ma], P = phamThe(game.data, t), H = game.data['he-chien'], N = C.pham.length, sfx = k => { if (L.sfx?.[k]) game.sfx?.(L.sfx[k]); };
    const ngan = game.data['tiem-nang']?.text?.ngan || {};
    root.textContent = ''; root.className = ''; root.style.setProperty('--mau', '#ffd98a'); root.style.setProperty('--len', '0');
    const goi = el('div', 'lh-goi', L.goi), thap = el('div', 'lh-thap'), lua = el('i', 'lh-lua'), dan = el('b', 'lh-dan', '丹'), an = el('div', 'lh-an'), han = el('b', 'lh-han', t.han), duoi = el('div', 'lh-duoi');
    const bac = C.pham.map((p, i) => { const b = el('div', 'lh-bac'); b.style.setProperty('--m', p.mau); b.style.setProperty('--i', i); b.append(el('span', '', p.ten)); return b; });
    for (let i = N - 1; i >= 0; i--) thap.append(bac[i]);   // Tiên trên cùng
    thap.append(lua, dan);
    for (let i = 0; i < 16; i++) { const h = el('u', 'lh-hat'); h.style.cssText = `left:${(6 + (i * 41) % 88)}%;--tre:${(-(i * 0.47) % 5).toFixed(2)}s;--dai:${(3.4 + (i % 4) * 0.8).toFixed(1)}s`; root.append(h); }
    an.append(han); root.append(goi, thap, an, duoi);
    const wasOpen = game.uiOpen; game.uiOpen = true; root.hidden = false; sfx('mo');
    let tm = 0, nhanh = false, het = false, i = 0, xung = 0;
    const cho = (ms, fn) => { tm = setTimeout(fn, nhanh ? Math.min(ms, 45) : ms); };
    const sang = k => { bac.forEach((b, j) => { b.classList.toggle('sang', j <= k); b.classList.remove('thu'); }); root.style.setProperty('--len', String(k + 1)); root.style.setProperty('--mau', C.pham[k].mau); };
    // Bậc i đã sáng. Xung phá bậc i + 1: tới đích thì xung thêm L.xung lần rồi lắng; chưa tới đích thì xung một lần là phá được.
    const buoc = () => {
      sang(i); sfx('bac');
      if (i >= t.pham) { xung = 0; cho((L.bac_s ?? 0.55) * 1000 * 0.7, thuPha); return; }
      cho((L.bac_s ?? 0.55) * 1000 * (L.grow ?? 1.2) ** i * 0.55, () => {
        bac[i + 1].classList.add('thu'); thap.classList.remove('rung'); void thap.offsetWidth; thap.classList.add('rung'); sfx('xung');
        cho((L.bac_s ?? 0.55) * 1000 * (L.grow ?? 1.2) ** i * 0.45, () => { i++; buoc(); });
      });
    };
    const thuPha = () => {   // đã ở bậc của mình: xung bậc trên mà không phá nổi (bậc Tiên: bùng sáng luôn)
      if (t.pham >= N - 1 || xung >= (L.xung ?? 2)) { if (t.pham < N - 1) { const b = bac[t.pham + 1]; b.classList.remove('thu'); b.classList.add('hong'); if (L.hong) b.append(el('em', 'lh-hong', L.hong)); } ra(); return; }   // bậc trên không phá nổi: ghi rõ, kẻo tưởng đã lên bậc đó (CSKH #276 26/11)
      xung++; bac[t.pham + 1].classList.remove('thu'); void thap.offsetWidth; bac[t.pham + 1].classList.add('thu');
      thap.classList.remove('rung'); void thap.offsetWidth; thap.classList.add('rung'); sfx('xung');
      cho((L.xung_s ?? 0.42) * 1000 * (1 + xung * 0.35), thuPha);
    };
    const dong = (cls, text, tre) => { const d = el('div', cls, text); d.style.setProperty('--tre', `${tre.toFixed(2)}s`); duoi.append(d); return d; };
    function ra() {   // lửa lắng ở bậc của mình, ấn thể chất nở ra
      het = true; sfx('dung'); bac.forEach(b => b.classList.remove('thu'));
      root.style.setProperty('--mau', P.mau); root.classList.add('ra', 'p-' + P.id); goi.textContent = L.ten;
      const ten = dong('lh-ten', t.ten, 0.2), the = el('small', 'lh-pham', P.ten); ten.append(the);
      dong('lh-dd', t.dac_diem, 0.45); dong('lh-loi', t.loi, 0.6);
      const ds = Object.entries(thePct({ theChat: ma }, game.data)).sort((a, b) => b[1] - a[1]), d0 = 1.1, ds_s = L.dong_s ?? 0.4;
      dong('lh-nhan', L.cho, d0 - 0.1);
      const luoi = el('div', 'lh-luoi'); luoi.style.setProperty('--tre', `${d0.toFixed(2)}s`); duoi.append(luoi);
      ds.forEach(([k, v], j) => {
        const c = el('div', 'lh-so'); c.style.setProperty('--tre', `${(d0 + j * ds_s).toFixed(2)}s`); c.append(el('span', '', ngan[k] || H.ten?.[k] || k), el('b', '', `+${String(v).replace('.', ',')}%`)); luoi.append(c);
        setTimeout(() => { if (!root.hidden) sfx('dong'); }, (d0 + j * ds_s) * 1000);
      });
      const sau = d0 + ds.length * ds_s;
      dong('lh-mot', L.mot_luot, sau + 0.1);
      const nut = el('button', 'lh-nut', L.nhan); nut.style.setProperty('--tre', `${(sau + 0.4).toFixed(2)}s`); duoi.append(nut);
      const dong_lai = () => { if (root.hidden) return; clearTimeout(tm); root.hidden = true; game.uiOpen = wasOpen; sfx('nhan'); xong(); };
      nut.onclick = e => { e.stopPropagation(); dong_lai(); };
      const tu = () => { if (root.hidden) return; if (game.pilot || game.auto) dong_lai(); else tm = setTimeout(tu, 500); };   // Tự hành / Tự đánh: không giữ chân
      tm = setTimeout(tu, (sau + 0.4 + (L.tu_dong_s ?? 2)) * 1000);
    }
    root.onclick = () => { if (!het) nhanh = true; };
    tm = setTimeout(buoc, 800);
  });
}
