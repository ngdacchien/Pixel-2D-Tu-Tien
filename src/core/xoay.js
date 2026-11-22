// Đổi cỡ màn / xoay máy (chủ dự án 23/11/2026 03:58: "lỗi nút ngay sau khi xoay ngang và xoay ngược lại, vị trí ấn và nút thực tế không khớp").
// Safari (iPhone) báo sự kiện resize khi xoay máy TRƯỚC khi innerWidth / innerHeight đổi xong, và sau đó không báo thêm: khung vẽ giữ cỡ màn
// ngang (844 × 390 điểm) trong màn dọc, tràn ra ngoài nên trang bị cuộn / phóng, chỗ chạm lệch khỏi chỗ nút. Ở đây: mỗi lần resize, xoay máy,
// khung nhìn đổi cỡ thì gọi fn ngay rồi gọi lại sau 150, 400, 900 ms (lúc cỡ thật đã ổn), và kéo trang về góc trên trái.
const ds = new Set();
let hen = [];
function chay() { for (const fn of ds) { try { fn(); } catch { /* một nơi lỗi không chặn nơi khác */ } } }
function bao() {
  for (const t of hen) clearTimeout(t);
  chay();
  hen = [150, 400, 900].map(ms => setTimeout(() => { if (scrollX || scrollY) scrollTo(0, 0); chay(); }, ms));
}
if (typeof window !== 'undefined') {
  addEventListener('resize', bao);
  addEventListener('orientationchange', bao);
  window.visualViewport?.addEventListener('resize', bao);
  screen.orientation?.addEventListener?.('change', bao);
}
// fn chạy mỗi lần màn đổi cỡ / xoay (kể cả các lần gọi lại muộn). Trả hàm bỏ đăng ký.
export function onXoay(fn) { ds.add(fn); return () => ds.delete(fn); }
