/**
 * India Post article numbers (UPU S10) and Code 128 barcode rendering.
 *
 * Article number format: 2-letter service prefix + 8-digit serial + check digit
 * + 2-letter country code, e.g. EY477177963IN.
 *
 * The check-digit algorithm below was validated against all 1000 real numbers in
 * the India Post allocation PDF (EY47717796–EY47718795) with zero mismatches.
 */

const S10_WEIGHTS = [8, 6, 4, 2, 3, 5, 9, 7];

/** UPU S10 check digit for an 8-digit serial. */
export function s10CheckDigit(serial8: string): number {
  const sum = serial8
    .split("")
    .reduce((acc, d, i) => acc + Number(d) * S10_WEIGHTS[i], 0);
  const r = 11 - (sum % 11);
  if (r === 10) return 0;
  if (r === 11) return 5;
  return r;
}

/** Build a full article number, e.g. (EY, 47717796, IN) -> EY477177963IN */
export function formatArticleNumber(prefix: string, serial: number, suffix: string): string {
  const serial8 = String(serial).padStart(8, "0");
  return `${prefix}${serial8}${s10CheckDigit(serial8)}${suffix}`;
}

// ─── Code 128 ───
// Self-contained encoder so labels stay a single printable HTML document with no
// external script or image request (they're opened via window.open and also saved
// as .doc, where remote resources would not resolve).

// prettier-ignore
const CODE128_PATTERNS = [
  "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
  "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
  "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
  "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
  "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
  "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
  "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
  "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
  "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
  "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
  "114131","311141","411131","211412","211214","211232","2331112",
];

const START_B = 104;
const STOP = 106;

/**
 * Render `value` as a Code 128B barcode SVG.
 * Width is driven by `moduleWidth` (px per narrow bar) so it scales predictably in print.
 */
export function code128Svg(
  value: string,
  opts: { moduleWidth?: number; height?: number; className?: string } = {}
): string {
  const moduleWidth = opts.moduleWidth ?? 2;
  const height = opts.height ?? 60;

  // Code 128B encodes ASCII 32–126 as (charCode - 32).
  const codes: number[] = [];
  for (const ch of value) {
    const c = ch.charCodeAt(0);
    if (c < 32 || c > 126) continue; // skip anything unencodable rather than emit a corrupt symbol
    codes.push(c - 32);
  }

  // Checksum: start value + sum(value_i * position_i), mod 103.
  let checksum = START_B;
  codes.forEach((c, i) => { checksum += c * (i + 1); });
  checksum %= 103;

  const symbols = [START_B, ...codes, checksum, STOP];

  // Each pattern digit is a run length, alternating bar/space starting with a bar.
  let x = 0;
  let bars = "";
  for (const sym of symbols) {
    const pattern = CODE128_PATTERNS[sym];
    for (let i = 0; i < pattern.length; i++) {
      const run = Number(pattern[i]) * moduleWidth;
      if (i % 2 === 0) {
        bars += `<rect x="${x}" y="0" width="${run}" height="${height}" fill="#000"/>`;
      }
      x += run;
    }
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${height}" ` +
    `viewBox="0 0 ${x} ${height}"${opts.className ? ` class="${opts.className}"` : ""}>` +
    `<rect width="${x}" height="${height}" fill="#fff"/>${bars}</svg>`
  );
}

/** True when a string looks like a valid S10 article number with a correct check digit. */
export function isValidArticleNumber(code: string): boolean {
  const m = /^([A-Z]{2})(\d{8})(\d)([A-Z]{2})$/.exec(code.trim().toUpperCase());
  if (!m) return false;
  return s10CheckDigit(m[2]) === Number(m[3]);
}
