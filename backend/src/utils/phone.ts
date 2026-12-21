/**
 * Canonical Israeli phone normalizer.
 * Accepts: 05X-XXXXXXX, 05XXXXXXXX, +9725X..., 9725X..., 0XX-XXXXXXX (landline).
 * Returns the canonical local format `05XXXXXXXX` (mobile) / `0XXXXXXXXX` (landline)
 * or null when the input cannot be normalized.
 */
export function normalizeIsraeliPhone(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  let digits = raw.replace(/[\s\-().]/g, '');
  if (digits.startsWith('+972')) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith('972') && digits.length >= 11) digits = `0${digits.slice(3)}`;
  if (!/^\d+$/.test(digits)) return null;
  // Mobile: 05XXXXXXXX (10 digits). Landline: 0XX-XXXXXXX (9-10 digits).
  if (/^05\d{8}$/.test(digits)) return digits;
  if (/^0[2-4|8-9]\d{7,8}$/.test(digits)) return digits;
  return null;
}

/** True for Israeli mobile prefixes (05X). */
export function isIsraeliMobile(phone: string): boolean {
  return /^05\d{8}$/.test(phone);
}

/** Masked display form: 050-0000001 -> ***-***0301 style (last 4 visible). */
export function maskPhone(phone: string): string {
  if (phone.length < 4) return '****';
  return `${'*'.repeat(Math.max(0, phone.length - 4))}${phone.slice(-4)}`;
}
