// Document checklist: the case's 5 common documents plus the team's per-product list (4. DATA_MAPPING section 9).
// Each item says whether the bank gets it itself or the customer submits it. [ASM §AppC-N6] [ASM §6.2-Recommend]
import type { CaseData, CaseRow, Recommendation } from '@biz/contracts';
import type { TracedEval } from '../feasibility/index.ts';
import { ownRows } from '../values.ts';

export type DocItem = Recommendation['docs'][number];

const DOCS: Record<string, [name: string, who: string][]> = {
  han_muc_san_co: [],
  thau_chi: [['Giấy tờ tài sản bảo đảm (nếu có)', 'Khách nộp; ngân hàng định giá']],
  vay_von_luu_dong: [['Giấy tờ tài sản bảo đảm (nếu có)', 'Khách nộp; ngân hàng định giá']],
  bao_thanh_toan: [['Hóa đơn của khoản phải thu', 'Ngân hàng tra hóa đơn điện tử'], ['Xác nhận công nợ của bên mua', 'Bên mua ký']],
  tai_tro_don_hang: [['Hợp đồng hoặc đơn hàng đã ký', 'Khách nộp'], ['Báo giá hoặc hợp đồng nhà cung cấp nhận tiền', 'Khách nộp']],
  tai_tro_chuoi: [['Xác nhận tham gia chương trình của bên mua', 'Bên mua, ngân hàng']],
  xuat_khau: [['Bộ chứng từ xuất khẩu; hợp đồng hoặc L/C', 'Khách nộp']],
  nong_nghiep: [['Giấy tờ đất hoặc kho nông sản; kế hoạch vụ', 'Khách nộp']],
  tmdt: [['Báo cáo doanh thu chờ đối soát từ sàn', 'Khách tải từ sàn']],
  fintech: [],
};
const WHO: Record<string, string> = {
  dk_kd: 'Khách nộp', dk_hkd: 'Khách nộp', uy_quyen_cic: 'Khách ký; ngân hàng tự tra CIC', to_khai_thue: 'Khách nộp',
  sao_ke: 'Ngân hàng tự lấy nếu mở tài khoản tại đó', bctc: 'Khách nộp',
};
const OWN = 'Riêng (ASSUMPTION)';
const OWN_SRC = '4. DATA_MAPPING mục 9';

export function checklist(c: CaseRow, d: CaseData, prod: TracedEval | null): DocItem[] {
  const items: DocItem[] = ownRows(c, d.docs).map((r) => ({
    name: r.ten_ho_so, have: r.trang_thai === 'co_san', who: WHO[r.ma_ho_so] || 'Khách nộp', kind: 'Chung', src: 'credit_file_items (' + r.ma_ho_so + ')',
  }));
  if (prod) {
    items.push({ name: 'Phương án sử dụng vốn', have: false, who: 'Khách; Bizziz soạn nháp', kind: OWN, src: OWN_SRC });
    for (const [name, who] of DOCS[prod.group] || []) items.push({ name, have: false, who, kind: OWN, src: OWN_SRC });
  }
  return items;
}
