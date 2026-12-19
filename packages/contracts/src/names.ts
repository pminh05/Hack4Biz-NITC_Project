// English names for the dataset's own Vietnamese values that reach a screen or an LLM prompt: product, provider,
// document, industry, province, legal form, collateral, rate basis and status codes. In Vietnamese the dataset's
// own text is used, so `nameOf(kind, key, datasetText)` gives that text back.
import { lang } from './lang.ts';

const PRODUCTS: Record<string, string> = {
  'P-EXIST': 'Draw on your existing working capital line',
  'P-VCB-OD': 'Secured overdraft',
  'P-TCB-OD': 'Unsecured cash-flow overdraft',
  'P-MB-WC': 'Secured short-term working capital loan',
  'P-VPB-REV': 'Revolving working capital loan',
  'P-BIDV-FACT': 'Domestic factoring',
  'P-ACB-INV': 'Invoice discounting',
  'P-BIDV-PO': 'Pre-shipment contract financing',
  'P-CTG-SCF': 'Buyer-led supply chain financing',
  'P-STB-EXP': 'Export document discounting',
  'P-AGR-SEA': 'Seasonal farm loan',
  'P-TPB-ECOM': 'Marketplace seller revenue advance',
  'P-NV-FAST': 'Fast unsecured small loan',
  'P-VLH-INV': 'Invoice advance through a platform',
  'P-VPB-LIMIT': 'Draw on your existing VPBank line',
  'P-VPB-OD-TSBD': 'VPBank secured overdraft',
  'P-VPB-OD-HDDT': 'VPBank e-invoice overdraft',
  'P-VPB-FACT': 'VPBank domestic factoring',
  'P-VPB-PO': 'VPBank order financing',
  'P-VPB-SCF': 'VPBank supply chain financing',
  'P-VPB-EXP': 'VPBank export document discounting',
  'P-VPB-AGR': 'VPBank seasonal farm loan',
  'P-VPB-ECOM': 'VPBank marketplace seller advance',
  'P-VPB-GROW': 'VPBank Grow 500 digital credit line',
  'P-VPB-HKD': 'VPBank household business working capital loan',
};

const PROVIDERS: Record<string, string> = {
  'Ngân hàng đang cấp hạn mức': 'Your current lender',
  'NhanhVon (tổ chức giả lập)': 'NhanhVon (simulated lender)',
  'VonLinhHoat (tổ chức giả lập)': 'VonLinhHoat (simulated lender)',
};

const DOCS: Record<string, string> = {
  dk_kd: 'Business registration certificate',
  dk_hkd: 'Household business registration certificate',
  uy_quyen_cic: 'CIC credit check authorisation',
  to_khai_thue: 'Tax returns for the last 12 months',
  sao_ke: 'Bank statements for the last 12 months',
  bctc: 'Latest annual financial statements and interim figures',
};

const INDUSTRIES: Record<string, string> = {
  'Chế biến thực phẩm': 'Food processing',
  'Phân phối dược phẩm': 'Pharmaceutical distribution',
  'Logistics và vận tải': 'Logistics and transport',
  'Phân phối hàng tiêu dùng': 'Consumer goods distribution',
  'Bao bì và nhựa': 'Packaging and plastics',
  'Ẩm thực và đồ uống': 'Food and beverage',
  'Nông sản và chế biến': 'Farm produce and processing',
  'Xây dựng và MEP': 'Construction and MEP',
  'Cơ khí chế tạo': 'Mechanical engineering',
  'Gỗ và nội thất': 'Wood and furniture',
  'Bán lẻ trên sàn thương mại điện tử': 'E-commerce marketplace retail',
  'Dịch vụ B2B': 'B2B services',
  'Dệt may gia công': 'Garment contract manufacturing',
};

const PROVINCES: Record<string, string> = {
  'Bình Dương': 'Binh Duong',
  'Thành phố Hồ Chí Minh': 'Ho Chi Minh City',
  'Bắc Ninh': 'Bac Ninh',
  'Hà Nội': 'Hanoi',
  'Đà Nẵng': 'Da Nang',
  'Đồng Nai': 'Dong Nai',
  'Quảng Ninh': 'Quang Ninh',
  'Đồng Tháp': 'Dong Thap',
  'Long An': 'Long An',
  'Khánh Hòa': 'Khanh Hoa',
  'Hưng Yên': 'Hung Yen',
  'An Giang': 'An Giang',
  'Hải Phòng': 'Hai Phong',
  'Lâm Đồng': 'Lam Dong',
  'Cần Thơ': 'Can Tho',
};

const LEGAL_FORMS: Record<string, string> = {
  'TNHH MTV': 'Single-member LLC',
  TNHH: 'LLC',
  CP: 'Joint-stock company',
  DNTN: 'Sole proprietorship',
  'Hộ kinh doanh': 'Household business',
};

const COLLATERAL: Record<string, string> = {
  khong: 'none',
  bat_dong_san: 'real estate',
  hang_ton: 'inventory',
  kho_nong_san: 'farm produce in storage',
  dat_nong_nghiep: 'farmland',
  may_moc: 'machinery',
};

const RATE_BASIS: Record<string, string> = {
  cong_khai: 'published',
  mot_phan_cong_khai: 'partly published, the bank must confirm',
  theo_han_muc_da_cap: 'as on your existing line',
  minh_hoa: 'illustrative, the bank must confirm',
};

const STATUS: Record<string, string> = {
  chua_den_han: 'not yet due',
  qua_han: 'overdue',
  da_thu: 'collected',
  da_tra: 'paid',
  da_ky_chua_giao: 'signed, not yet delivered',
  co_san: 'on file',
  thieu: 'missing',
};

const PARTNER_TYPES: Record<string, string> = {
  sieu_thi: 'supermarket',
  doanh_nghiep_fdi: 'foreign-invested company',
  nha_nhap_khau: 'importer',
  nha_may: 'factory',
  dai_ly_sme: 'SME distributor',
  san_tmdt: 'e-commerce marketplace',
  nguyen_lieu: 'raw materials',
  bao_bi: 'packaging',
  thuong_mai: 'trading',
};

export const NAMES_EN = {
  product: PRODUCTS,
  provider: PROVIDERS,
  doc: DOCS,
  industry: INDUSTRIES,
  province: PROVINCES,
  legalForm: LEGAL_FORMS,
  collateral: COLLATERAL,
  rateBasis: RATE_BASIS,
  status: STATUS,
  partnerType: PARTNER_TYPES,
} as const;

export type NameKind = keyof typeof NAMES_EN;

/**
 * A dataset value in the language in force. `key` is the id or code (product id, document code, status code) or,
 * for industry, province, provider and legal form, the dataset's Vietnamese text itself. In Vietnamese, or for a
 * key with no English name, `datasetText` (default: the key) comes back unchanged.
 */
export function nameOf(kind: NameKind, key: string | null | undefined, datasetText?: string | null): string {
  const own = datasetText ?? key ?? '';
  if (lang() !== 'en' || !key) return own;
  return NAMES_EN[kind][key] ?? own;
}
