const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Checks whether the given string is a valid email address.
 */
export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

/**
 * Strips spaces, punctuation, and leading country code (`+91` / `91` / `0`)
 * to normalize mobile numbers to a canonical 10-digit Indian number where applicable.
 */
export function normalizePhone(raw: string | null | undefined): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

/**
 * Generates an easy-to-remember unique student login username from the student's
 * first name + Student ID (e.g., "Ananya Patil" + "1042" -> "ananya1042").
 */
export function toStudentUsername(fullName: string, studentId: string): string {
  const firstWord =
    fullName
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z]/g, '') || 'sakhi';
  const cleanId = studentId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return `${firstWord}${cleanId || '1001'}`;
}

/**
 * Converts a student username or clean ID into the deterministic Firebase Auth
 * synthetic email (`<username>@student.sakhicare.in`).
 */
export function studentUsernameToEmail(usernameOrId: string): string {
  const clean = usernameOrId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
  return `${clean || 'student'}@student.sakhicare.in`;
}

/**
 * Generates a deterministic/simple 6-character initial PIN (Firebase Auth requires >= 6 chars).
 * Uses the last 4 digits of guardian phone + 2 digits when available, or student ID padded cleanly.
 */
export function generateDefaultStudentPin(
  guardianContact: string,
  studentId: string,
): string {
  const phoneDigits = normalizePhone(guardianContact);
  if (phoneDigits.length >= 6) {
    return phoneDigits.slice(-6);
  }
  const idDigits = studentId.replace(/\D/g, '');
  return `${phoneDigits}${idDigits}246810`.slice(0, 6);
}
