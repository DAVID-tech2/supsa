import { parse } from 'csv-parse/sync';

export interface ParsedStudentRow {
  registrationNumber: string;
  fullName: string;
  program: string;
  yearOfStudy: string;
  classGroup: string;
  email?: string;
  phone?: string;
  membershipVerified: boolean;
  subscriptionStatus: 'paid' | 'unpaid';
}

export interface CsvImportValidationResult {
  validRows: ParsedStudentRow[];
  duplicates: Array<{ rowNumber: number; registrationNumber: string; reason: string }>;
  incompleteRows: Array<{ rowNumber: number; raw: Record<string, string>; reason: string }>;
}

export interface CsvImportOptions {
  defaultYearOfStudy?: string;
  defaultProgram?: string;
}

function normalizeYearOfStudy(rawValue: string | undefined, fallback: string): string {
  const val = (rawValue || '').trim();
  if (!val) return fallback;
  const digitMatch = val.match(/^(?:year\s*|yr\s*|y)?([1-5])$/i);
  if (digitMatch) {
    return `Year ${digitMatch[1]}`;
  }
  return val;
}

export function parseAndValidateStudentCsv(
  csvText: string,
  existingRegNumbers: Set<string>,
  options?: CsvImportOptions
): CsvImportValidationResult {
  const records = parse(csvText, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Array<Record<string, string>>;

  const validRows: ParsedStudentRow[] = [];
  const duplicates: CsvImportValidationResult['duplicates'] = [];
  const incompleteRows: CsvImportValidationResult['incompleteRows'] = [];
  const seenInCsv = new Set<string>();
  const defaultYear = normalizeYearOfStudy(options?.defaultYearOfStudy, 'Year 1');
  const defaultProgram = options?.defaultProgram?.trim() || 'Bachelor of Pharmacy';

  records.forEach((raw, idx) => {
    const rowNumber = idx + 2; // 1-indexed + header row
    // Flexible header normalization
    const norm: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      norm[k.toLowerCase().replace(/[^a-z0-9]/g, '')] = (v || '').trim();
    }

    const regNo =
      norm.registrationnumber ||
      norm.regno ||
      norm.regnumber ||
      norm.studentid ||
      '';
    const fullName = norm.fullname || norm.name || norm.studentname || '';
    const program = norm.program || norm.course || defaultProgram;
    const yearOfStudy = normalizeYearOfStudy(norm.yearofstudy || norm.year, defaultYear);
    const classGroup = norm.classgroup || norm.class || yearOfStudy;
    const email = norm.email || undefined;
    const phone = norm.phone || norm.phonenumber || undefined;
    const verifiedRaw = (norm.membershipverified || norm.verified || 'true').toLowerCase();
    const subRaw = (norm.subscriptionstatus || norm.subscription || 'unpaid').toLowerCase();

    if (!regNo || !fullName) {
      incompleteRows.push({
        rowNumber,
        raw,
        reason: !regNo
          ? 'Missing registrationNumber'
          : 'Missing fullName',
      });
      return;
    }

    const upperReg = regNo.toUpperCase();
    if (seenInCsv.has(upperReg)) {
      duplicates.push({
        rowNumber,
        registrationNumber: regNo,
        reason: 'Duplicate registration number within CSV file',
      });
      return;
    }
    if (existingRegNumbers.has(upperReg)) {
      duplicates.push({
        rowNumber,
        registrationNumber: regNo,
        reason: 'Student registration number already exists in database',
      });
      return;
    }

    seenInCsv.add(upperReg);
    validRows.push({
      registrationNumber: regNo,
      fullName,
      program,
      yearOfStudy,
      classGroup,
      email,
      phone,
      membershipVerified: verifiedRaw === 'true' || verifiedRaw === 'yes' || verifiedRaw === 'verified' || verifiedRaw === '1',
      subscriptionStatus: subRaw === 'paid' ? 'paid' : 'unpaid',
    });
  });

  return { validRows, duplicates, incompleteRows };
}
