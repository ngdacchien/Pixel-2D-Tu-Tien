// Vào game đúng chỗ vừa thoát (chủ dự án 23/11/2026: "nếu game có bản cập nhật mới, gamer sẽ bị đưa về đứng tại Thiên Kiếm Tinh, có cách nào để họ
// đăng nhập lại đúng vào vị trí vừa thoát không"). Trước đây (17/11/2026 02:46) ai có động phủ vào game luôn ở pháp trận Thiên Kiếm Tinh (cave.js
// ensureCave, vẫn là chỗ mặc định). Giờ máy ghi chỗ đứng (bản đồ, toạ độ) vào bộ nhớ máy mỗi nhip_s giây và lúc rời trang; vào lại bằng tài khoản đó
// trên máy đó (tải lại vì bản mới, mất kết nối lâu, tự rời vì treo máy, đăng nhập lại) thì đặt đúng chỗ. Chỉ nhớ tinh cầu ngoài trời và động phủ:
// trong bí cảnh, phó bản, đài, vùng boss thế giới thì giữ chỗ ngoài trời trước khi vào (cổng bí cảnh). Không đổi bản lưu máy chủ: vào bằng máy
// khác thì về chỗ mặc định như cũ. Số ở data/config.json → vi_tri.
import { mapGate } from './map-gate.js';

const KEY = 'p2d-vi-tri';
const C = game => game.data.config.vi_tri || {};

// Bản đồ nhớ chỗ được: tinh cầu ngoài trời hoặc động phủ
export function nhoDuoc(game, id) {
  const d = game.data.maps[id];
  return !!d && !d.rooms?.length && !d.arena && !!(d.planet || id === game.data.home?.map);
}

export function ghiViTri(game) {
  const p = game.player, id = game.map?.id;
  if (C(game).on === false || !game.save || !p || !id || game.traveling || game.trip || game.dangVao || !nhoDuoc(game, id)) return;
  try { localStorage.setItem(KEY, JSON.stringify({ ai: game.owner, map: id, x: Math.round(p.x), y: Math.round(p.y), t: Date.now() })); } catch { /* chế độ riêng tư */ }
}

// Chỗ đã nhớ của đúng tài khoản này, còn hạn, vào được (mở theo tu vi); không có thì null
export function layViTri(game) {
  if (C(game).on === false) return null;
  let r = null;
  try { r = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
  if (!r || r.ai !== game.owner || !nhoDuoc(game, r.map) || !(Date.now() - r.t < (C(game).max_h ?? 720) * 3600e3)) return null;
  try { if (mapGate(game, r.map)) return null; } catch { return null; }
  return r;
}

// Lúc vào game (src/game/game.js): nạp bản đồ đã nhớ rồi đặt nhân vật đúng chỗ (chỗ đó vướng vật thì ô trống gần nhất)
export function viTriVao(game, loadMap) {
  const vt = layViTri(game);
  if (vt) game.save.map = vt.map;
  loadMap(game.save.map, game.save.spawn);
  const p = game.player, M = game.map;
  if (!vt || !p || M?.id !== vt.map || !(vt.x >= 0 && vt.y >= 0 && vt.x < M.w * M.T && vt.y < M.h * M.T)) return;
  let c = { x: vt.x, y: vt.y };
  if (M.blocked(c.x, c.y, p.r || 5)) c = M.freeNear(Math.floor(c.x / M.T), Math.floor(c.y / M.T), 0, p.r || 5) || null;
  if (!c) return;
  p.x = c.x; p.y = c.y;
  game.screen?.snap?.(c.x, c.y);
}

export function startViTri(game) {
  if (C(game).on === false) return;
  setInterval(() => ghiViTri(game), (C(game).nhip_s || 3) * 1000);
  addEventListener('pagehide', () => ghiViTri(game));
  document.addEventListener('visibilitychange', () => { if (document.hidden) ghiViTri(game); });
}
