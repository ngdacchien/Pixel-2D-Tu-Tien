"""Trang phục bảng thứ hai (chủ dự án 21/11/2026 10:17: bảng ảnh GPT 4×4 16 nhân vật chibi nền trắng, khoanh ba người #3 #6 #16,
"làm thêm 3 bộ này"; "làm ảnh tĩnh trước"). Đánh số nối tiếp bộ 16 trang phục đầu: 17, 18, 19.
Khác bảng đầu: ảnh JPEG nền trắng có nét bút khoanh (net_but.py xoá), nhân vật chỉ vẽ tới hông (không có chân).
1. Xoá nét bút, bỏ nền trắng (ai_import.remove_bg), bỏ quầng trắng JPEG quanh mép, chia ô theo khe trong suốt.
2. Thu về cỡ điểm game cùng cỡ đầu với bộ đầu: K chọn để mặt rộng như mặt nhân vật bảng đầu (K = 0,145 so với 0,164 của bảng đầu,
   vì bảng này vẽ người to hơn trong ô). Gom màu, giữ mắt, viền mực như trang_phuc_moi.py.
Ra: tinh/NN.png (ảnh tới hông, làm nguồn cho SpriteCook vẽ đủ người), xem/NN-goc.png, ds.json (ghi thêm, không ghi đè).
Chạy: python3 -I tools/art/trang_phuc_2.py"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
from ai_import import remove_bg, shrink, quantize, outline
from quai_tinh import drop_specks, auto_masks, paint_small
from net_but import net_but
from thu_cuoi_moi import vien_jpeg, le_canh

D = Path(__file__).resolve().parent / 'nguon' / 'ai' / 'trang-phuc-moi'
K = 0.145
COLORS = 24
CHON = {3: (17, 'Nguyệt hoa tiên tử'), 6: (18, 'Lang thủ bạch phát'), 16: (19, 'Lộc giác tiên cơ')}   # ô bảng → (số bộ, tên tả tạm)


def main():
    a, nb = net_but(np.array(Image.open(D / 'goc-2.jpg').convert('RGB')))
    H, W = a.shape[:2]
    cw, ch = W / 4, H / 4
    ds = json.load(open(D / 'ds.json', encoding='utf-8'))
    ds['ds'] = [d for d in ds['ds'] if d['n'] not in [v[0] for v in CHON.values()]]
    for o, (n, ten) in CHON.items():
        r, c = (o - 1) // 4, (o - 1) % 4
        x0, y0, x1, y1 = int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch)
        cell = np.dstack([a[y0:y1, x0:x1], np.full((y1 - y0, x1 - x0), 255)]).astype(np.uint8)
        cell[0, 0, :3] = 252
        cl = le_canh(vien_jpeg(remove_bg(cell, 40)))
        cl = drop_specks(cl, 0.002)
        ys, xs = np.nonzero(cl[..., 3] > 0)
        cl = cl[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        th = max(12, round(cl.shape[0] * K))
        q = quantize(shrink(cl, th), COLORS)
        for em in auto_masks(cl): paint_small(q, cl, em, th)
        out = outline(q)
        oy, ox = np.nonzero(out[..., 3]); out = out[oy.min():oy.max() + 1, ox.min():ox.max() + 1]
        Image.fromarray(out, 'RGBA').save(D / 'tinh' / f'{n:02d}.png')
        g = Image.fromarray(cl, 'RGBA'); s = 180 / g.height
        g.resize((round(g.width * s), 180), Image.LANCZOS).save(D / 'xem' / f'{n:02d}-goc.png')
        ds['ds'].append({'n': n, 'ten': ten, 'w': int(out.shape[1]), 'h': int(out.shape[0]), 'bang': 2, 'o': o, 'toi_hong': True})
        print(n, ten, out.shape[1], 'x', out.shape[0])
    ds['k2'] = K
    json.dump(ds, open(D / 'ds.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('nét bút', nb)


if __name__ == '__main__':
    main()
