import { z } from 'zod';

/** The dataset stores every column as TEXT, so a row is an object of strings. */
function textColumns<const K extends readonly string[]>(keys: K) {
  const shape = Object.fromEntries(keys.map((k) => [k, z.string()]));
  return z.object(shape as { [P in K[number]]: z.ZodString });
}

// [ASM §5.1] market case = neutral adviser on the market catalogue; VPBank case = VPBank only.
export const AdviceScope = z.enum(['thi_truong', 'chi_vpbank']);
export type AdviceScope = z.infer<typeof AdviceScope>;

// [ASM §AppA-8] collateral types the dataset uses.
export const Collateral = z.enum(['khong', 'hang_ton', 'bat_dong_san', 'may_moc', 'dat_nong_nghiep', 'kho_nong_san']);
export type Collateral = z.infer<typeof Collateral>;

// One row of working_capital_cases, exactly the 38 columns of ref/prototype/all_cases.json.
// [ASM §6.4-P4] ten_doanh_nghiep and ma_so_thue_gia_lap are never loaded.
export const CaseRow = textColumns([
  'case_id', 'sme_id', 'ngay_danh_gia', 'loai_hinh', 'ma_nganh', 'nganh', 'tinh_thanh', 'nam_thanh_lap',
  'so_nam_hoat_dong', 'so_thang_hoat_dong', 'pham_vi_tu_van', 'co_hoa_don_dien_tu', 'so_nhan_su',
  'doanh_thu_12_thang_vnd', 'loi_nhuan_gop_pct', 'chi_phi_van_hanh_tren_doanh_thu', 'chi_phi_van_hanh_thang_vnd',
  'ngan_sach_doanh_thu_thang_vnd', 'tien_kha_dung_vnd', 'so_du_so_sach_vnd', 'nhom_no_cic', 'no_qua_han',
  'ngan_hang_chinh', 'du_no_hien_huu_vnd', 'han_muc_tong_vnd', 'han_muc_chua_dung_vnd', 'lai_suat_han_muc_hien_huu',
  'loai_tsbd', 'gia_tri_tsbd_vnd', 'ngay_thu_vu_du_kien', 'cong_no_xac_nhan_vnd', 'doanh_thu_san_cho_ve_vnd',
  'chi_phi_don_hang_vnd', 'chung_tu_xuat_vnd', 'co_chuong_trinh_chuoi', 'co_bo_chung_tu_xuat',
  'so_ngay_co_the_tu_xoay', 'ngay_chi_trong_yeu',
]).extend({ pham_vi_tu_van: AdviceScope, loai_tsbd: Collateral });
export type CaseRow = z.infer<typeof CaseRow>;

// [ASM §AppA-RefCash] B(k) comes only from this table.
export const WeeklyRow = textColumns([
  'sme_id', 'tuan', 'cua_so', 'ngay_bat_dau', 'ngay_ket_thuc', 'so_du_dau_vnd', 'thu_ky_vong_vnd',
  'chi_ky_vong_vnd', 'so_du_cuoi_vnd',
]);
export type WeeklyRow = z.infer<typeof WeeklyRow>;

export const ProductRow = textColumns([
  'ma_san_pham', 'nha_cung_cap', 'nhom', 'ten_san_pham', 'mo_ta', 'lai_suat_nam_toi_thieu', 'lai_suat_nam_toi_da',
  'phi_khoan_vay_pct', 'so_ngay_giai_ngan', 'ky_han_toi_da_ngay', 'han_muc_toi_da_vnd', 'ty_le_ung_truoc',
  'nguon_tai_san', 'cic_toi_da', 'so_nam_hoat_dong_toi_thieu', 'doanh_thu_toi_thieu_vnd', 'yeu_cau_tsbd',
  'nganh_ap_dung', 'yeu_cau_chuong_trinh_scf', 'pham_vi', 'doi_tuong', 'so_thang_hoat_dong_toi_thieu',
  'co_so_lai_suat', 'lai_suat_thang_cong_khai', 'url_tham_chieu', 'ghi_chu_nguon', 'bieu_phi',
]);
export type ProductRow = z.infer<typeof ProductRow>;

// [ASM §6.4-P4] names are dropped; customer_code / supplier_code are the masked labels (KH-01, NCC-01).
export const ArRow = textColumns([
  'invoice_id', 'sme_id', 'customer_id', 'customer_code', 'phan_loai_khach', 'ngay_hoa_don', 'han_thanh_toan',
  'ngay_thu_du_kien', 'gia_tri_vnd', 'da_thu_vnd', 'con_lai_vnd', 'trang_thai', 'xac_nhan_cong_no', 'ngoai_te',
  'bo_chung_tu_xuat', 'gia_tri_ngoai_te', 'ty_gia_quy_doi',
]);
export type ArRow = z.infer<typeof ArRow>;

export const ApRow = textColumns([
  'bill_id', 'sme_id', 'supplier_id', 'supplier_code', 'ngay_hoa_don', 'han_thanh_toan', 'gia_tri_vnd',
  'da_tra_vnd', 'con_lai_vnd', 'trang_thai',
]);
export type ApRow = z.infer<typeof ApRow>;

export const OrderRow = textColumns([
  'order_id', 'sme_id', 'customer_code', 'phan_loai_khach', 'ngay_ky', 'ngay_giao_du_kien', 'ngay_thu_tien_du_kien',
  'gia_tri_hop_dong_vnd', 'chi_phi_thuc_hien_vnd', 'da_tam_ung_vnd', 'trang_thai', 'ngoai_te', 'ty_gia_quy_doi',
  'la_nguon_tai_tro_don_hang',
]);
export type OrderRow = z.infer<typeof OrderRow>;

/** credit_file_items: the 5 common documents, co_san or thieu. */
export const DocRow = textColumns(['sme_id', 'ma_ho_so', 'ten_ho_so', 'trang_thai']);
export type DocRow = z.infer<typeof DocRow>;

export const MonthlyRow = textColumns([
  'sme_id', 'thang', 'doanh_thu_vnd', 'gia_von_vnd', 'chi_phi_van_hanh_vnd', 'ebitda_vnd',
]);
export type MonthlyRow = z.infer<typeof MonthlyRow>;

// Everything the engine reads for one case. [ASM §Crit-Penalty] one case per load.
export const CaseData = z.object({
  case: CaseRow,
  weekly: z.array(WeeklyRow),
  products: z.array(ProductRow),
  ar: z.array(ArRow),
  ap: z.array(ApRow),
  orders: z.array(OrderRow),
  docs: z.array(DocRow),
  monthly: z.array(MonthlyRow),
});
export type CaseData = z.infer<typeof CaseData>;

/** Dataset facts for a case list or queue row (no app state, no names). */
export const CaseSummary = CaseRow.pick({
  case_id: true,
  sme_id: true,
  loai_hinh: true,
  ma_nganh: true,
  nganh: true,
  tinh_thanh: true,
  pham_vi_tu_van: true,
});
export type CaseSummary = z.infer<typeof CaseSummary>;
