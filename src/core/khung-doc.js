// Khung dọc cố định trên máy tính (chủ dự án 23/11/2026 03:31: "để khung màn hình cố định cho mọi máy kể cả bản web trên máy tính như màn
// hình tôi đang chơi; máy tính hình ngang thì 2 bên thành viền đen, ở giữa vẫn là game màn hình dọc, vì trên máy tính mắc khá nhiều lỗi";
// bảng chọn "Máy tính"). Máy dùng chuột (hover + pointer fine), không nằm trong khung khác: trang ngoài chỉ còn nền đen và một khung (iframe)
// dọc ở giữa, tỉ lệ màn điện thoại của chủ dự án 390 × 844; game chạy trong khung, tưởng mình đang ở một điện thoại màn dọc nên bố cục,
// tầm nhìn y như bản điện thoại (bố cục màn ngang src/ui/hud-ngang.css không còn dùng trên máy tính). Điện thoại, máy tính bảng giữ nguyên.
// Trong khung có tham số khung=trong (không lồng thêm khung); ?khung=0 thì chơi cả màn như cũ (thử, đo).
// Nạp đầu tiên ở src/ui/man-dau.js và src/main.js: trang ngoài không chạy màn tải, không nạp game.
const TI_LE = 390 / 844;
const q = new URLSearchParams(location.search);
const mayTinh = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
let tren = false;
try { tren = window.top !== window; } catch { tren = true; }
export const laKhungNgoai = mayTinh && !tren && !q.has('khung');

if (laKhungNgoai) {
  const dung = () => {
    q.set('khung', 'trong');
    const f = document.createElement('iframe');
    f.src = location.pathname + '?' + q.toString() + location.hash;
    f.title = document.title || 'Pixel 2D Tu Tiên';
    f.allow = 'autoplay; fullscreen; clipboard-read; clipboard-write';
    f.setAttribute('allowfullscreen', '');
    const S = document.createElement('style');
    S.textContent = 'html,body{margin:0;height:100%;background:#000;overflow:hidden}'
      + `iframe.khung-doc{position:fixed;top:0;bottom:0;left:50%;height:100%;width:min(100vw,calc(100vh * ${TI_LE}));transform:translateX(-50%);border:0;display:block;background:#000}`;
    f.className = 'khung-doc';
    document.head.append(S);
    document.body.replaceChildren(f);
    document.body.className = '';
    const giu = () => { try { f.focus(); } catch { /* khung chưa tải */ } };   // bấm ra viền đen: bàn phím vẫn điều khiển game
    f.addEventListener('load', giu);
    addEventListener('mousedown', e => { if (e.target !== f) { e.preventDefault(); giu(); } });
    addEventListener('keydown', giu);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dung); else dung();
}
