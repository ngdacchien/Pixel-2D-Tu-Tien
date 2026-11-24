// Lớp giao diện cho clip quay trong game (chủ dự án 25/11/2026: "nút quay bây h sẽ quay toàn bộ mọi thứ xuất hiện trong khung hình…
// các loại bảng, tên… nhiều người review game và cách phối đồ nhưng chỉ quay được màn hình chính").
// Khung vẽ game chép mỗi khung như cũ (src/core/recorder*.js); phần HTML (bảng, nút, thanh, chữ) chụp thành ảnh vài lần mỗi giây rồi dán
// đè lên. Cách chụp: dựng lại trang trong một ảnh SVG (foreignObject) với đúng bộ CSS đang chạy, nên khung viền border-image, :has(),
// biến CSS… giống hệt màn hình. Ảnh trong CSS, thẻ img, canvas nhỏ (bản đồ nhỏ, chân dung) chuyển thành data URL; @media xét theo cửa sổ
// thật (trong ảnh SVG không có chuột / ngón tay). Không lên clip: khung vẽ game (đã chép riêng), nút quay, nút và bảng CSKH.
// Máy không dựng được (ảnh SVG làm bẩn canvas, lỗi, quá chậm): báo hỏng, clip chỉ còn khung vẽ game như trước.

const BO = new Set(['game', 'btn-rec', 'btn-cskh', 'cskh']);
const URL_RE = /url\(\s*(['"]?)([^'")]+?)\1\s*\)/g;
const anh = new Map();   // địa chỉ tuyệt đối → Promise<data URL | null>, giữ qua các lần quay

const docFile = b => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(b); });

// Ảnh PNG nặng ghi lại thành WebP cùng cỡ (máy nào ghi được WebP) cho ảnh SVG nhẹ, máy giải mã nhanh, đỡ giật game. Không thu nhỏ:
// thử bọc ảnh nhỏ trong vỏ SVG giữ cỡ gốc thì border-image mất hẳn và hình mờ (25/11/2026)
const NANG = 9000;
let webp = null;
async function thuNho(b) {
  if (!/^image\/png/.test(b.type) || b.size < NANG) return docFile(b);
  const goc = await docFile(b);
  let bm; try { bm = await createImageBitmap(b); } catch { return goc; }
  const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
  c.getContext('2d').drawImage(bm, 0, 0); bm.close?.();
  webp ??= c.toDataURL('image/webp', 0.9).startsWith('data:image/webp');
  if (!webp) return goc;
  const nho = c.toDataURL('image/webp', 0.9);
  return goc && nho.length < goc.length * 0.8 ? nho : goc;
}

function dataUrl(u, nho = true) {
  const k = (nho ? 'n:' : 'g:') + u;
  if (!anh.has(k)) anh.set(k, fetch(u).then(r => (r.ok ? r.blob() : null)).then(b => b && (nho ? thuNho(b) : docFile(b))).catch(() => null));
  return anh.get(k);
}

const tuyetDoi = (u, base) => { try { return new URL(u, base).href; } catch { return null; } };

async function nhungUrl(text, base) {
  const ds = new Set();
  for (const m of text.matchAll(URL_RE)) if (!m[2].startsWith('data:') && !m[2].startsWith('#')) { const a = tuyetDoi(m[2], base); if (a) ds.add(a); }
  const map = new Map();
  await Promise.all([...ds].map(async a => map.set(a, await dataUrl(a))));
  return text.replace(URL_RE, (m, q, u) => {
    if (u.startsWith('data:') || u.startsWith('#')) return m;
    const d = map.get(tuyetDoi(u, base));
    return d ? `url("${d}")` : 'none';
  });
}

// Chép luật CSS: @media xét luôn theo cửa sổ thật (khớp thì lấy luật bên trong, không khớp thì bỏ)
function chepLuat(rules, out, base) {
  for (const r of rules) {
    if (r.type === CSSRule.MEDIA_RULE) { try { if (matchMedia(r.conditionText || r.media.mediaText).matches) chepLuat(r.cssRules, out, base); } catch { /* bỏ */ } continue; }
    if (r.type === CSSRule.IMPORT_RULE) { try { if (r.styleSheet) chepLuat(r.styleSheet.cssRules, out, r.styleSheet.href || base); } catch { /* khác nguồn */ } continue; }
    const text = r.cssText;
    out.push({ text, base, sel: r.type === CSSRule.STYLE_RULE ? r.selectorText : null, url: URL_RE.test(text) });
    URL_RE.lastIndex = 0;
  }
}

// Luật có ảnh nặng (data URL) chỉ lấy khi bộ chọn khớp phần tử đang có: cả bộ ảnh giao diện ~10 MB, mỗi lần chụp chỉ cần vài trăm KB
const GIA = /::?(before|after|placeholder|selection|marker|first-letter|first-line|backdrop|file-selector-button|-webkit-[a-z-]+|-moz-[a-z-]+)(\([^)]*\))?/g;
const TT = /:(hover|active|focus|focus-visible|focus-within|visited|link|checked|disabled|enabled)\b/g;
function khop(sel, hien) {
  if (!sel) return true;
  try {
    const q = sel.replace(GIA, '').replace(TT, '').replace(/(^|,)\s*(?=,|$)/g, '$1*');
    if (!hien) return !!document.querySelector(q);   // luật thường: chỉ cần có phần tử (luật ẩn phần tử phải giữ dù phần tử đang ẩn)
    for (const e of document.querySelectorAll(q)) if (e.getClientRects().length) return true;   // luật có ảnh: phần tử phải đang hiện
    return false;
  } catch { return true; }
}

let cssHua = null, cssKhoa = '';
function boCss() {
  const khoa = [...document.styleSheets].map(s => s.href || 'inline:' + (s.ownerNode?.textContent?.length || 0)).join('|') + '|' + innerWidth + 'x' + innerHeight;
  if (cssHua && khoa === cssKhoa) return cssHua;
  cssKhoa = khoa;
  cssHua = (async () => {
    const ds = [];
    for (const s of document.styleSheets) {
      let rules; try { rules = s.cssRules; } catch { continue; }   // bảng CSS khác nguồn: bỏ (game không dùng phông ngoài)
      if (s.media?.mediaText && !matchMedia(s.media.mediaText).matches) continue;
      chepLuat(rules, ds, s.href || location.href);
    }
    await Promise.all(ds.filter(r => r.url).map(async r => { r.text = await nhungUrl(r.text, r.base); }));
    // nền trang trong suốt để thấy khung vẽ game bên dưới; tắt chuyển động (ảnh chụp là một khoảnh khắc)
    ds.push({ text: 'html,body{background:transparent!important}*{animation-play-state:paused!important;transition:none!important;caret-color:transparent!important}', sel: null });
    return ds;
  })();
  return cssHua;
}

const dangHien = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };

// Chép body thành bản dựng: bỏ thứ không lên clip, canvas thành ảnh, giữ chữ đang gõ, giữ chỗ đang cuộn
async function banDung() {
  const goc = document.body, ban = goc.cloneNode(true);
  const A = [...goc.getElementsByTagName('*')], B = [...ban.getElementsByTagName('*')];
  const bo = [], cho = [];
  for (let i = 0; i < A.length && i < B.length; i++) {
    const a = A[i], b = B[i], tag = a.tagName;
    if (bo.length && bo[bo.length - 1].contains(b)) continue;   // nằm trong nhánh đã bỏ
    if (!a.getClientRects().length && getComputedStyle(a).display === 'none') { bo.push(b); continue; }   // nhánh đang ẩn: bỏ cho ảnh nhẹ
    if (BO.has(a.id) || tag === 'SCRIPT' || tag === 'NOSCRIPT' || tag === 'IFRAME' || tag === 'VIDEO' || tag === 'AUDIO') { bo.push(b); continue; }
    if (tag === 'CANVAS') {
      const img = document.createElement('img');
      for (const at of a.attributes) img.setAttribute(at.name, at.value);
      if (a.width && a.height && a.width * a.height <= 1.2e6 && dangHien(a)) { try { img.src = webp ? a.toDataURL('image/webp', 0.9) : a.toDataURL(); } catch { img.removeAttribute('src'); } }
      const r = a.getBoundingClientRect();
      if (!a.style.width && r.width) img.style.width = r.width + 'px';
      if (!a.style.height && r.height) img.style.height = r.height + 'px';
      b.replaceWith(img); continue;
    }
    if (tag === 'IMG') { const src = a.currentSrc || a.src; if (src && !src.startsWith('data:')) cho.push(dataUrl(src).then(d => { if (d) b.setAttribute('src', d); else b.removeAttribute('src'); })); b.removeAttribute('srcset'); b.removeAttribute('loading'); }
    if (tag === 'INPUT') { if (a.type === 'checkbox' || a.type === 'radio') { if (a.checked) b.setAttribute('checked', ''); else b.removeAttribute('checked'); } else b.setAttribute('value', a.value); }
    if (tag === 'TEXTAREA') b.textContent = a.value;
    if (a.scrollTop || a.scrollLeft) for (const c of b.children) c.style.translate = `${-a.scrollLeft}px ${-a.scrollTop}px`;   // dời con như đang cuộn, không đổi bố cục
    if (b.style?.backgroundImage?.includes('url(')) cho.push(nhungUrl(b.getAttribute('style'), location.href).then(t => b.setAttribute('style', t)));
  }
  for (const b of bo) b.remove();
  await Promise.all(cho);
  return ban;
}

// Ảnh dùng ở nhiều luật chỉ nhúng một lần: đặt thành biến CSS trên :root, luật gọi var(--lu-n)
function gopAnh(css) {
  const ma = new Map();
  const ra = css.replace(/url\("(data:[^"]+)"\)/g, (m, d) => { if (!ma.has(d)) ma.set(d, '--lu-' + ma.size); return `var(${ma.get(d)})`; });
  return ':root{' + [...ma].map(([d, k]) => `${k}:url("${d}");`).join('') + '}\n' + ra;
}

const thuocTinh = el => [...el.attributes].map(a => `${a.name}="${a.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`).join(' ');

// Dựng một ảnh SVG của cả lớp giao diện (cỡ cửa sổ, điểm CSS)
export async function svgUi() {
  const W = innerWidth, H = innerHeight, ds = await boCss(), ban = await banDung();
  const css = gopAnh(ds.filter(r => khop(r.sel, r.url)).map(r => r.text).join('\n'));
  const body = new XMLSerializer().serializeToString(ban);
  const html = document.documentElement;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">`
    + `<html xmlns="http://www.w3.org/1999/xhtml" ${thuocTinh(html)}><head><style><![CDATA[${css.replace(/]]>/g, ']] >')}]]></style></head>${body}</html></foreignObject></svg>`;
}

// Mỗi lần chụp, máy dựng lại cả trang trong ảnh SVG: máy tầm trung mất khoảng 0,3–0,6 giây, trong lúc đó game khựng. Nên chỉ chụp khi giao
// diện đổi: chạm màn hình, bảng / nút hiện ra hay tắt đi (attribute hidden, thêm bớt phần tử ngoài hai bảng HUD) thì chụp sớm (nhanh_ms);
// số trên thanh máu, chữ chat, style do code đổi liên tục thì chụp thưa (cham_ms); không đổi gì thì không chụp.
const VUNG_HUD = '#bang-tren, #bang-duoi, #hud';
function loai(m) {
  const e = m.target.nodeType === 1 ? m.target : m.target.parentElement;
  if (!e || e.closest('#btn-rec, #btn-cskh, #cskh')) return null;
  if (m.type === 'attributes') return m.attributeName === 'hidden' ? 'nhanh' : 'cham';
  if (m.type === 'childList' && !e.closest(VUNG_HUD) && [...m.addedNodes, ...m.removedNodes].some(n => n.nodeType === 1)) return 'nhanh';
  return 'cham';
}

// Lớp giao diện đang quay: canvas cỡ w × h luôn giữ ảnh mới nhất. cfg: { nhanh_ms, cham_ms, tre_ms }.
export function lopUi(w, h, cfg) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  const st = { canvas: cv, ok: false, hong: false, dung: false, lan: 0, ms: 0 };
  let can = 'nhanh', ban = false, hen = 0, last = -1e9;
  async function mot() {
    const t0 = performance.now();
    try {
      const svg = await svgUi();
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      if (st.dung) return;
      const tam = document.createElement('canvas'); tam.width = w; tam.height = h;
      const tg = tam.getContext('2d');
      tg.drawImage(img, 0, 0, w, h);
      tg.getImageData(0, 0, 1, 1);   // ảnh SVG làm bẩn canvas (một số Safari): ném lỗi ở đây, không để lọt vào clip
      g.clearRect(0, 0, w, h); g.drawImage(tam, 0, 0);
      st.ok = true; st.lan++; st.ms = performance.now() - t0;
    } catch { st.hong = true; st.ok = false; g.clearRect(0, 0, w, h); dung(); }
  }
  function lich() {
    if (ban || hen || !can || st.dung) return;
    const cho = Math.max(cfg.tre_ms, last + (can === 'nhanh' ? cfg.nhanh_ms : cfg.cham_ms) - performance.now());
    hen = setTimeout(async () => { hen = 0; can = null; ban = true; await mot(); ban = false; last = performance.now(); lich(); }, cho);
  }
  const bao = muc => { if (muc === 'nhanh') { if (can === 'cham') { clearTimeout(hen); hen = 0; } can = 'nhanh'; } else if (muc && !can) can = 'cham'; lich(); };
  const mo = new MutationObserver(ds => { let muc = null; for (const m of ds) { const k = loai(m); if (k === 'nhanh') { muc = k; break; } muc ||= k; } bao(muc); });
  mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  const cham = () => bao('nhanh');
  addEventListener('pointerup', cham, true);
  function dung() { st.dung = true; clearTimeout(hen); mo.disconnect(); removeEventListener('pointerup', cham, true); }
  st.stop = dung;
  if (window.__thu) window.__thu.lopUi = st;   // bài thử tools/kiem/quay-ui.thu.mjs đọc số lần chụp
  lich();
  return st;
}

// Chuẩn bị sẵn bộ CSS (đọc, nhúng ảnh) lúc máy rảnh để lần bấm quay đầu tiên có giao diện ngay
export const soanSan = () => boCss().catch(() => {});
