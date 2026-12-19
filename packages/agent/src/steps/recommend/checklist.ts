// Document checklist: the case's 5 common documents plus the team's per-product list (4. DATA_MAPPING section 9).
// Each item says whether the bank gets it itself or the customer submits it. [ASM §AppC-N6] [ASM §6.2-Recommend]
import { byLang, nameOf, type CaseData, type CaseRow, type Recommendation } from '@biz/contracts';
import type { TracedEval } from '../feasibility/index.ts';
import { ownRows } from '../values.ts';

export type DocItem = Recommendation['docs'][number];

type Docs = Record<string, [name: string, who: string][]>;
const T = byLang({
  en: {
    docs: {
      han_muc_san_co: [],
      thau_chi: [['Collateral papers (if any)', 'Submitted by the business; the bank values the asset']],
      vay_von_luu_dong: [['Collateral papers (if any)', 'Submitted by the business; the bank values the asset']],
      bao_thanh_toan: [['Invoices for the receivables', 'The bank checks the e-invoices'], ["The buyer's confirmation of the amount owed", 'Signed by the buyer']],
      tai_tro_don_hang: [['Signed contract or order', 'Submitted by the business'], ['Quote or contract of the supplier to be paid', 'Submitted by the business']],
      tai_tro_chuoi: [["The buyer's confirmation that the business is in its programme", 'The buyer and the bank']],
      xuat_khau: [['Export documents; contract or L/C', 'Submitted by the business']],
      nong_nghiep: [['Land or farm storage papers; crop plan', 'Submitted by the business']],
      tmdt: [['Marketplace report of revenue awaiting settlement', 'Downloaded by the business from the marketplace']],
      fintech: [],
    } as Docs,
    who: {
      dk_kd: 'Submitted by the business', dk_hkd: 'Submitted by the business', uy_quyen_cic: 'Signed by the business; the bank runs the CIC check itself',
      to_khai_thue: 'Submitted by the business', sao_ke: 'The bank gets this itself if the account is held there', bctc: 'Submitted by the business',
    } as Record<string, string>,
    submits: 'Submitted by the business',
    common: 'Common',
    own: 'Product-specific (assumption)',
    ownSrc: '4. DATA_MAPPING section 9',
    plan: 'Plan for using the funds',
    planWho: 'The business; Bizziz drafts it',
  },
  vi: {
    docs: {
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
    } as Docs,
    who: {
      dk_kd: 'Khách nộp', dk_hkd: 'Khách nộp', uy_quyen_cic: 'Khách ký; ngân hàng tự tra CIC', to_khai_thue: 'Khách nộp',
      sao_ke: 'Ngân hàng tự lấy nếu mở tài khoản tại đó', bctc: 'Khách nộp',
    } as Record<string, string>,
    submits: 'Khách nộp',
    common: 'Chung',
    own: 'Riêng (ASSUMPTION)',
    ownSrc: '4. DATA_MAPPING mục 9',
    plan: 'Phương án sử dụng vốn',
    planWho: 'Khách; Bizziz soạn nháp',
  },
});

/** One of the case's common documents of credit_file_items (not a product's own), in either language. */
export const isCommon = (d: Pick<DocItem, 'src'>) => d.src.startsWith('credit_file_items');

export function checklist(c: CaseRow, d: CaseData, prod: TracedEval | null): DocItem[] {
  const t = T();
  const items: DocItem[] = ownRows(c, d.docs).map((r) => ({
    name: nameOf('doc', r.ma_ho_so, r.ten_ho_so), have: r.trang_thai === 'co_san', who: t.who[r.ma_ho_so] || t.submits, kind: t.common,
    src: 'credit_file_items (' + r.ma_ho_so + ')',
  }));
  if (prod) {
    items.push({ name: t.plan, have: false, who: t.planWho, kind: t.own, src: t.ownSrc });
    for (const [name, who] of t.docs[prod.group] || []) items.push({ name, have: false, who, kind: t.own, src: t.ownSrc });
  }
  return items;
}
