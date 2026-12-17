// Look of every export, from the Vona tokens (ref/prototype/vona/tokens.json, light theme "Giấy").
// Headings take Iris, the logo and link colour; Vona's `primary` (#26241F) is the near-black button fill, used for text.
export const BRAND = '6043D4'; // iris
export const TEXT = '23221F'; // text
export const MUTED = '625E57'; // text-muted
export const BORDER = 'DEDAD2'; // border
export const HEADER_FILL = 'ECE9FB'; // iris-subtle: table headers
export const CODE_FILL = 'F2F0EB'; // bg: code blocks
export const MARK = 'FFE600'; // blanks and unknown variables, yellow everywhere
/** Arial: full Vietnamese diacritics and present on the judges' machines. */
export const FONT = 'Arial';
export const CODE_FONT = 'Consolas';

// Submission PDFs (final/), design system "Biziness", section Print > "Tài liệu A4":
// https://claude.ai/artifact/GLBSL3DJFmoKZT2yFUmgZ8 — Arial stands in for Inter and Plex Mono. Newsreader when installed,
// else Cambria: Windows' Georgia has no glyph for "ồ", "ế" and Chromium then draws the marks apart ("Luô`ng").
export const HEADING_FONT = "Newsreader, Cambria, 'Times New Roman'";
export const HAIRLINE = 'D2CDC3'; // hairline: frames around diagrams, the header rule
export const SURFACE = 'FAF9F6'; // surface: quotes
export const ACCENT = 'F4BF4F'; // accent (Saffron): the one dot per page
export const BLANK_FILL = 'FBF0D6'; // saffron-100: a blank left in a submission
