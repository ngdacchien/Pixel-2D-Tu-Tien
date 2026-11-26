-- Thùng linh khí theo tầng đang ở; giữ mốc quà tu vi (chủ dự án 26/11/2026 23:4x, bảng chọn "Vá + hạ tài khoản đó",
-- "Sửa cả máy khách và máy chủ").
--
-- 1) Lỗ hổng: mọi tài khoản mới có sẵn thùng 500 000 linh khí (v_tran tối thiểu 500 000; p2d_lk_dau cho lần lưu đầu 500 000 + 90/giây
--    tuổi tài khoản). Luyện Khí tầng 1 → Kim Đan tầng 2 chỉ cần khoảng 530 000 linh khí thật, nên bản game tự sửa nhảy thẳng lên
--    Kim Đan ở lần lưu thứ hai. Nay thùng = 8 lần linh khí thật của tầng đang ở, tối thiểu 60 000 (đủ bế quan 8 giờ ở Trúc Cơ), tối đa 500 000
--    (từ Trúc Cơ tầng 9 trở lên y như cũ); lần lưu đầu 60 000 + 90/giây tuổi. Tốc hồi thùng (v_toc) không đổi nên người chơi thật không chậm lại.
--    Cờ linh_khi chỉ ghi khi vượt quá max(linh khí gốc một tầng, 60 000): uống đan / ăn món một lúc ở tầng thấp không bị ghi cờ oan.
-- 2) #370: ma tu bị diệt tụt tầng, máy khách cũ đặt lại giftAt thấp hơn nên lên lại tầng đó nhận quà tu vi lần nữa (p2d_mien_tran cho
--    Linh Thạch theo giftAt tăng). Nay trong cùng mùa giftAt không bao giờ giảm (máy chủ giữ mốc cao nhất). Đổi mùa (data.mua tăng) và
--    máy chủ tự ghi (p2d.lk_tru) thì cho giảm.
-- Thay đúng từng đoạn trong định nghĩa đang chạy; đoạn cũ phải có đúng một lần, không thì dừng (không đè lên bản tab khác vừa đổi).

do $$
declare
  d text; n int;
  procedure_note text;
begin
  -- p2d_kiem_linh_khi
  d := pg_get_functiondef('public.p2d_kiem_linh_khi()'::regprocedure);
  n := (length(d) - length(replace(d, 'v_tran  numeric := greatest(500000, v_can * 8);', ''))) / length('v_tran  numeric := greatest(500000, v_can * 8);');
  if n <> 1 then raise exception 'p2d_kiem_linh_khi: đoạn v_tran có % lần, cần 1', n; end if;
  d := replace(d, 'v_tran  numeric := greatest(500000, v_can * 8);',
    'v_tran  numeric := greatest(60000, least(500000, public.p2d_lk_can_that(greatest(v_r, 0) * 9 + greatest(v_l, 1) - 1) * 8), v_can * 8);   -- 20261126090000: thùng theo tầng đang ở');
  n := (length(d) - length(replace(d, 'if v_tang - v_xo > v_can then', ''))) / length('if v_tang - v_xo > v_can then');
  if n <> 1 then raise exception 'p2d_kiem_linh_khi: đoạn ghi cờ có % lần, cần 1', n; end if;
  d := replace(d, 'if v_tang - v_xo > v_can then', 'if v_tang - v_xo > greatest(v_can, 60000) then');
  execute d;

  -- p2d_lk_dau (lần lưu đầu)
  d := pg_get_functiondef('public.p2d_lk_dau()'::regprocedure);
  n := (length(d) - length(replace(d, 'v_cho := 500000 + 90 *', ''))) / length('v_cho := 500000 + 90 *');
  if n <> 1 then raise exception 'p2d_lk_dau: đoạn v_cho có % lần, cần 1', n; end if;
  d := replace(d, 'v_cho := 500000 + 90 *', 'v_cho := 60000 + 90 *');
  n := (length(d) - length(replace(d, 'new.qi_xo := least(500000, v_cho - v_tong);', ''))) / length('new.qi_xo := least(500000, v_cho - v_tong);');
  if n <> 1 then raise exception 'p2d_lk_dau: đoạn qi_xo có % lần, cần 1', n; end if;
  d := replace(d, 'new.qi_xo := least(500000, v_cho - v_tong);', 'new.qi_xo := least(60000, v_cho - v_tong);');
  execute d;
end $$;

-- 2) Giữ mốc quà tu vi
create or replace function public.p2d_giu_gift()
returns trigger language plpgsql security definer set search_path to '' as $$
declare
  v_cu numeric := public.p2d_ky_so(old.data -> 'giftAt');
  v_moi numeric := public.p2d_ky_so(new.data -> 'giftAt');
begin
  if current_setting('p2d.lk_tru', true) = '1' then return new; end if;
  if coalesce(public.p2d_ky_so(new.data -> 'mua'), 0) > coalesce(public.p2d_ky_so(old.data -> 'mua'), 0) then return new; end if;
  if v_cu is not null and (v_moi is null or v_moi < v_cu) then
    new.data := jsonb_set(new.data, '{giftAt}', to_jsonb(v_cu::int));
  end if;
  return new;
end $$;
revoke all on function public.p2d_giu_gift() from public, anon, authenticated;

drop trigger if exists p2d_giu_gift on public.p2d_nhan_vat;
create trigger p2d_giu_gift before update of data on public.p2d_nhan_vat for each row execute function public.p2d_giu_gift();

-- Tự kiểm
do $$
declare d text := pg_get_functiondef('public.p2d_kiem_linh_khi()'::regprocedure); e text := pg_get_functiondef('public.p2d_lk_dau()'::regprocedure);
begin
  if position('20261126090000' in d) = 0 or position('greatest(v_can, 60000)' in d) = 0 then raise exception 'tự kiểm: p2d_kiem_linh_khi chưa đổi'; end if;
  if position('60000 + 90 *' in e) = 0 then raise exception 'tự kiểm: p2d_lk_dau chưa đổi'; end if;
  if not exists (select 1 from pg_trigger where tgname = 'p2d_giu_gift' and tgrelid = 'public.p2d_nhan_vat'::regclass) then raise exception 'tự kiểm: thiếu trigger'; end if;
end $$;
