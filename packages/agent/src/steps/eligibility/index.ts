// Step 4. Appendix A filter: the ten binding conditions, applied verbatim; no score can offset a failure.
// [ASM §AppA] [ASM §5.2]
import type { Atom, CaseRow, Eligibility, Fail, ProductRow } from '@biz/contracts';
import { AGRI, HARD, HKD, INV_OK, num } from '../values.ts';

/** Is the product's funding source present in this case? [ASM §AppA-9] */
function hasSource(c: CaseRow, src: string): boolean {
  const t = c.loai_tsbd;
  const tsVal = num(c.gia_tri_tsbd_vnd) > 0;
  if (src === 'han_muc_hien_huu') return num(c.han_muc_chua_dung_vnd) > 0;
  if (src === 'khoan_phai_thu' || src === 'chuoi_cung_ung') return num(c.cong_no_xac_nhan_vnd) > 0;
  if (src === 'don_hang') return num(c.chi_phi_don_hang_vnd) > 0;
  if (src === 'chung_tu_xuat') return num(c.chung_tu_xuat_vnd) > 0;
  if (src === 'san_tmdt') return num(c.doanh_thu_san_cho_ve_vnd) > 0;
  if (src === 'tsbd_cung') return tsVal && HARD.includes(t);
  if (src === 'hang_ton_hoac_tsbd') return tsVal && INV_OK.includes(t);
  if (src === 'nong_san') return tsVal && AGRI.includes(t);
  return true;
}

/** The two fails that put a product outside the case's advisory scope [ASM §AppA-1] [ASM §5.1]. */
export const SCOPE_FAILS = ['Ngoài phạm vi tư vấn thị trường', 'Ngoài phạm vi chỉ VPBank'] as const;

/** One scope test for rank, scope and the trace: a product outside the advisory scope is not shown at all. */
export const outOfScope = (e: { fails: readonly Fail[] }) =>
  e.fails.some((f) => f.code === '§AppA-1' && (SCOPE_FAILS as readonly string[]).includes(f.text));

// [ASM §AppA] ten binding conditions, applied verbatim. Lists every failing condition.
export function appA(c: CaseRow, p: ProductRow): Fail[] {
  const fails: Fail[] = [];
  const add = (code: Fail['code'], text: string) => fails.push({ code, text });
  const scope = c.pham_vi_tu_van;
  const isHKD = c.loai_hinh === HKD;
  // [ASM §AppA-1] advisory scope [ASM §5.1] and segment
  if (scope === 'thi_truong' && p.pham_vi === 'tu_van_vpbank') add('§AppA-1', SCOPE_FAILS[0]);
  if (scope === 'chi_vpbank' && p.nha_cung_cap !== 'VPBank') add('§AppA-1', SCOPE_FAILS[1]);
  if (p.doi_tuong === 'doanh_nghiep' && isHKD) add('§AppA-1', 'Sản phẩm chỉ dành cho doanh nghiệp');
  if (p.doi_tuong === 'ho_kinh_doanh' && !isHKD) add('§AppA-1', 'Sản phẩm chỉ dành cho hộ kinh doanh');
  // [ASM §AppA-2] CIC group and overdue debt
  const cic = num(c.nhom_no_cic);
  if (cic > num(p.cic_toi_da)) add('§AppA-2', 'Nhóm nợ CIC ' + cic + ' vượt trần ' + p.cic_toi_da);
  if (num(c.no_qua_han) === 1) add('§AppA-2', 'Đang có nợ quá hạn');
  // [ASM §AppA-3] time in operation; [ASM §AppA-4] revenue; [ASM §AppA-5] industry
  if (num(c.so_thang_hoat_dong) < num(p.so_thang_hoat_dong_toi_thieu) || num(c.so_nam_hoat_dong) < num(p.so_nam_hoat_dong_toi_thieu)) add('§AppA-3', 'Chưa đủ thời gian hoạt động');
  if (num(c.doanh_thu_12_thang_vnd) < num(p.doanh_thu_toi_thieu_vnd)) add('§AppA-4', 'Doanh thu 12 tháng dưới mức tối thiểu');
  if (p.nganh_ap_dung !== 'all' && !p.nganh_ap_dung.split('|').includes(c.ma_nganh)) add('§AppA-5', 'Ngành không áp dụng');
  // [ASM §AppA-6] e-invoicing, main bank; [ASM §AppA-7] supply-chain programme
  if (p.ma_san_pham === 'P-VPB-OD-HDDT' && num(c.co_hoa_don_dien_tu) === 0) add('§AppA-6', 'Chưa dùng hóa đơn điện tử');
  if (p.ma_san_pham === 'P-VPB-LIMIT' && c.ngan_hang_chinh !== 'VPBank') add('§AppA-6', 'Ngân hàng chính không phải VPBank');
  if (num(p.yeu_cau_chuong_trinh_scf) === 1 && num(c.co_chuong_trinh_chuoi) === 0) add('§AppA-7', 'Bên mua chưa mở chương trình chuỗi');
  // [ASM §AppA-8] collateral required but not held
  const t = c.loai_tsbd;
  if (p.yeu_cau_tsbd === 'cung' && !HARD.includes(t)) add('§AppA-8', 'Thiếu tài sản bảo đảm cứng');
  if (p.yeu_cau_tsbd === 'hang_ton' && !INV_OK.includes(t)) add('§AppA-8', 'Không có hàng tồn hoặc tài sản sản phẩm nhận');
  if (p.yeu_cau_tsbd === 'dat_nong_nghiep' && !AGRI.includes(t)) add('§AppA-8', 'Không có tài sản nông nghiệp');
  // [ASM §AppA-9] no matching funding source; unsecured products not considered while marketplace revenue is pending
  const src = p.nguon_tai_san;
  if (!hasSource(c, src)) add('§AppA-9', 'Không có nguồn tài trợ khớp sản phẩm');
  if ((src === 'tin_chap' || src === 'tin_chap_co_dieu_kien') && num(c.doanh_thu_san_cho_ve_vnd) > 0) add('§AppA-9', 'Doanh thu sàn đang chờ về: không xét tín chấp');
  // [ASM §AppA-10] unsecured revolving needs collateral or inventory, or CIC 1 and revenue from 20 tỷ
  if (p.ma_san_pham === 'P-VPB-REV') {
    const hasAsset = INV_OK.includes(t);
    const strong = cic === 1 && num(c.doanh_thu_12_thang_vnd) >= 20e9;
    if (!hasAsset && !strong) add('§AppA-10', 'Vay tuần hoàn tín chấp cần TSBĐ/hàng tồn, hoặc CIC 1 và doanh thu từ 20 tỷ');
  }
  return fails;
}

/** Every product with every condition it fails; excluded products keep their reasons. */
export function eligibility(c: CaseRow, products: readonly ProductRow[]): Eligibility {
  return products.map((p) => {
    const fails = appA(c, p);
    return { id: p.ma_san_pham, eligible: fails.length === 0, fails };
  });
}

export const atom: Atom<Eligibility> = {
  name: 'eligibility',
  run: ({ data }) => eligibility(data.case, data.products),
};
