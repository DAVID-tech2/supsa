export const BPHARM_TAXONOMY: Record<string, string[]> = {
  'Basic Biomedical Sciences': [
    'Human Anatomy & Histology',
    'Human Physiology',
    'Medical Biochemistry & Molecular Biology',
    'Pathophysiology & Pathology',
  ],
  'Pharmaceutical & Medicinal Chemistry': [
    'General, Organic & Physical Chemistry',
    'Medicinal Chemistry',
    'Pharmaceutical Analysis & Quality Control',
  ],
  'Pharmaceutics & Pharmaceutical Technology': [
    'Physical Pharmaceutics',
    'Dosage Form Design & Dispensing',
    'Biopharmaceutics & Pharmacokinetics',
    'Industrial Pharmacy & Manufacturing',
    'Pharmaceutical Engineering',
  ],
  'Pharmacology & Toxicology': [
    'General & Autonomic Pharmacology',
    'Systemic Pharmacology',
    'Chemotherapy & Antimicrobials',
    'Toxicology & Forensic Pharmacy',
  ],
  'Pharmacognosy & Complementary Medicine': [
    'General Pharmacognosy & Phytochemistry',
    'Medicinal Plants & Ethnopharmacology',
    'Nutraceuticals & Complementary Therapies',
  ],
  'Pharmaceutical Microbiology & Immunology': [
    'General Microbiology & Parasitology',
    'Immunology & Vaccines',
    'Sterile Products & Aseptic Technique',
  ],
  'Clinical Pharmacy & Pharmacy Practice': [
    'Pharmacotherapeutics',
    'Clinical Pharmacokinetics & TDM',
    'Hospital & Community Pharmacy Practice',
    'Primary Health Care & Public Health Pharmacy',
  ],
  'Pharmacy Management, Law & Research': [
    'Forensic Pharmacy, Ethics & Drug Laws (NDA/PSU)',
    'Pharmaceutical Supply Chain & Logistics',
    'Pharmacoeconomics & Health Policy',
    'Biostatistics & Research Methodology',
  ],
};

export const BPHARM_CATEGORIES = Object.keys(BPHARM_TAXONOMY);

export const RESOURCE_TYPES = [
  'Textbook / Reference',
  'Past Paper',
  'Lecture Notes',
  'National Guideline / Formulary',
] as const;

export type ResourceTypeOption = (typeof RESOURCE_TYPES)[number];

export const ACADEMIC_YEARS = [
  'Year 1',
  'Year 2',
  'Year 3',
  'Year 4',
  'Year 5',
  'General / All Years',
] as const;

export const SEMESTERS = ['Semester I', 'Semester II', 'N/A'] as const;

export function getSubtopicsForCategory(category: string): string[] {
  return BPHARM_TAXONOMY[category] || [];
}

export function getResourceTypeBadgeClass(resourceType?: string): string {
  switch (resourceType) {
    case 'Past Paper':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Textbook / Reference':
      return 'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]';
    case 'National Guideline / Formulary':
      return 'bg-emerald-50 text-[#16A34A] border-emerald-200';
    case 'Lecture Notes':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

