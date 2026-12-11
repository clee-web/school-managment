import { CategoryCode, SchoolItemKind, SchoolType } from '../types/school';

export interface GradeOption {
  code: string;
  label: string;
}

export interface CurriculumConfig {
  type: SchoolType;
  label: string;
  shortBadge: string;
  description: string;
  defaultStandard: string;
  standards: string[];
  defaultTerm: string;
  defaultClass: string;
  classSuggestions: string[];
  rollLabel: string;
  rubricLegend: string;
  categories: Record<CategoryCode, { wing: string; defaultCampus: string }>;
  subjects: string[];
  gradeOptions: GradeOption[];
  sampleStudents: { name: string; rollNo: string; color: string; guardian: string }[];
  sampleFees: { title: string; amount: number; status: 'due' | 'paid' }[];
  sampleAcademics: {
    kind: SchoolItemKind;
    title: string;
    subtitle: string;
    dateLabel: string;
    status: string;
  }[];
}

export const CURRICULUM_CONFIGS: Record<SchoolType, CurriculumConfig> = {
  cbc_private: {
    type: 'cbc_private',
    label: 'Private / Normal School (Kenya CBC)',
    shortBadge: 'Kenya CBC Standard',
    description:
      'Built on the Kenyan Competency-Based Curriculum (MoE) across Pre-Primary, Primary, Junior School (JSS), and Senior pathways with EE/ME/AE/BE rubrics.',
    defaultStandard: 'Kenya CBC (MoE Competency-Based)',
    standards: [
      'Kenya CBC (MoE Competency-Based)',
      'Kenya CBC + KNEC KPSEA / KJSEA',
    ],
    defaultTerm: 'Term 1 · 2026',
    defaultClass: 'Grade 8 - Junior School',
    classSuggestions: [
      'PP1 - Pre-Primary',
      'PP2 - Pre-Primary',
      'Grade 3 - Lower Primary',
      'Grade 6 - Upper Primary',
      'Grade 8 - Junior School',
      'Grade 10 - Senior School',
    ],
    rollLabel: 'NEMIS / Adm No.',
    rubricLegend:
      'Kenya CBC Rubric: EE (Exceeding) · ME (Meeting) · AE (Approaching) · BE (Below Expectations)',
    categories: {
      A: {
        wing: 'Pre-Primary & Lower Primary (PP1–Grade 3)',
        defaultCampus: 'Main Heritage Campus',
      },
      B: {
        wing: 'Upper Primary & Junior School (Grade 4–9)',
        defaultCampus: 'Central Academic Campus',
      },
      C: {
        wing: 'Senior School Pathways (Grade 10–12)',
        defaultCampus: 'Lakeside Senior Campus',
      },
    },
    subjects: [
      'Mathematics',
      'Integrated Science',
      'English & Literacy',
      'Kiswahili Lugha',
      'Agriculture & Nutrition',
      'Pre-Technical Studies',
      'Social Studies & CRE',
    ],
    gradeOptions: [
      { code: 'EE · 88%', label: 'EE · Exceeding Expectations (80–100%)' },
      { code: 'ME · 72%', label: 'ME · Meeting Expectations (60–79%)' },
      { code: 'AE · 54%', label: 'AE · Approaching Expectations (40–59%)' },
      { code: 'BE · 35%', label: 'BE · Below Expectations (0–39%)' },
    ],
    sampleStudents: [
      { name: 'Amani Ochieng', rollNo: 'NEM-101', color: 'bg-blue-600', guardian: 'Grace Ochieng' },
      { name: 'Wanjiku Kamau', rollNo: 'NEM-102', color: 'bg-emerald-600', guardian: 'Peter Kamau' },
      { name: 'Brian Kiprop', rollNo: 'NEM-103', color: 'bg-rose-600', guardian: 'Joyce Kiprop' },
      { name: 'Faith Mutua', rollNo: 'NEM-104', color: 'bg-indigo-600', guardian: 'David Mutua' },
      { name: 'Ethan Otieno', rollNo: 'NEM-105', color: 'bg-amber-600', guardian: 'Beatrice Otieno' },
      { name: 'Zuri Mwangi', rollNo: 'NEM-106', color: 'bg-teal-600', guardian: 'Samuel Mwangi' },
    ],
    sampleFees: [
      { title: 'Term 1 Tuition Fee', amount: 18500, status: 'due' },
      { title: 'CBC Practical & Portfolio Fee', amount: 3500, status: 'paid' },
      { title: 'School Transport Fee', amount: 4500, status: 'due' },
      { title: 'KJSEA Assessment Levy', amount: 1500, status: 'due' },
    ],
    sampleAcademics: [
      {
        kind: 'exam',
        title: 'Integrated Science · Strand 3',
        subtitle: 'CBC Practical Lab & Inquiry Rubric',
        dateLabel: 'Term 1 · 2026',
        status: 'EE · 89%',
      },
      {
        kind: 'exam',
        title: 'Mathematics · Junior School',
        subtitle: 'Algebra, Geometry & Problem Solving',
        dateLabel: 'Term 1 · 2026',
        status: 'ME · 76%',
      },
      {
        kind: 'exam',
        title: 'Kiswahili Lugha na Insha',
        subtitle: 'Ufahamu na Mawasiliano Bora',
        dateLabel: 'Term 1 · 2026',
        status: 'EE · 86%',
      },
      {
        kind: 'homework',
        title: 'Pre-Technical Studies Project',
        subtitle: 'Design a community water filter prototype',
        dateLabel: 'Due Friday',
        status: 'CBC Portfolio',
      },
      {
        kind: 'notice',
        title: 'CBC Portfolio & Parents Academic Clinic',
        subtitle: 'Review learner competency rubrics with class facilitators',
        dateLabel: '18 Dec, 2026',
        status: 'Upcoming',
      },
      {
        kind: 'notice',
        title: 'Term Fee M-Pesa Clearance Reminder',
        subtitle: 'Settle pending balances via Paybill before midterm break',
        dateLabel: '05 Jan, 2027',
        status: 'Important',
      },
    ],
  },
  international: {
    type: 'international',
    label: 'International School',
    shortBadge: 'International Standard',
    description:
      'Follows international Cambridge IGCSE / IB Continuum year groups (Years 1–13), percentage and A*–C / IB 1–7 grade bands, and global term reporting.',
    defaultStandard: 'Cambridge International (IGCSE / A-Level)',
    standards: [
      'Cambridge International (IGCSE / A-Level)',
      'IB Continuum (PYP / MYP / DP)',
      'British National Curriculum (UK)',
    ],
    defaultTerm: 'Autumn Term · 2026',
    defaultClass: 'Year 8 - Cambridge',
    classSuggestions: [
      'Year 1 - Early Years',
      'Year 4 - Prep',
      'Year 6 - Key Stage 2',
      'Year 8 - Cambridge',
      'Year 10 - IGCSE',
      'Year 12 - IB Diploma',
    ],
    rollLabel: 'Student ID',
    rubricLegend:
      'International Scale: A* (90%+) · A (80–89%) · B (70–79%) · C (60–69%) · IB Level 1–7',
    categories: {
      A: {
        wing: 'Early Years & Key Stage 1 (Years 1–3)',
        defaultCampus: 'Main Heritage Campus',
      },
      B: {
        wing: 'Prep & Key Stage 2–3 (Years 4–8)',
        defaultCampus: 'Central Academic Campus',
      },
      C: {
        wing: 'IGCSE & IB Sixth Form (Years 9–13)',
        defaultCampus: 'Lakeside Senior Campus',
      },
    },
    subjects: [
      'Mathematics Extended',
      'Coordinated Sciences',
      'English Literature',
      'Global Perspectives',
      'Computer Science',
      'Modern Languages',
    ],
    gradeOptions: [
      { code: 'A* · 93%', label: 'A* · Distinction (90–100%)' },
      { code: 'A · 85%', label: 'A · High Merit (80–89%)' },
      { code: 'B · 74%', label: 'B · Merit (70–79%)' },
      { code: 'C · 65%', label: 'C · Credit (60–69%)' },
      { code: 'IB 7/7', label: 'IB Level 7 · Excellent' },
      { code: 'IB 6/7', label: 'IB Level 6 · Very Good' },
    ],
    sampleStudents: [
      { name: 'Liam Patel', rollNo: 'INT-201', color: 'bg-blue-600', guardian: 'Priya Patel' },
      { name: 'Maya Chen', rollNo: 'INT-202', color: 'bg-emerald-600', guardian: 'David Chen' },
      { name: 'Noah Osei', rollNo: 'INT-203', color: 'bg-rose-600', guardian: 'Kofi Osei' },
      { name: 'Sofia Rossi', rollNo: 'INT-204', color: 'bg-indigo-600', guardian: 'Elena Rossi' },
      { name: 'Zayn Hassan', rollNo: 'INT-205', color: 'bg-amber-600', guardian: 'Omar Hassan' },
      { name: 'Chloe Meyer', rollNo: 'INT-206', color: 'bg-teal-600', guardian: 'Claire Meyer' },
    ],
    sampleFees: [
      { title: 'Autumn Term Tuition Fee', amount: 145000, status: 'due' },
      { title: 'STEM & Robotics Lab Levy', amount: 18000, status: 'paid' },
      { title: 'School Coach Transport', amount: 22000, status: 'due' },
      { title: 'Cambridge Checkpoint / IGCSE Entry', amount: 15000, status: 'due' },
    ],
    sampleAcademics: [
      {
        kind: 'exam',
        title: 'Mathematics Extended (0580)',
        subtitle: 'Cambridge Key Stage 3 Assessment',
        dateLabel: 'Autumn Term · 2026',
        status: 'A* · 92%',
      },
      {
        kind: 'exam',
        title: 'Coordinated Sciences',
        subtitle: 'Lab Practical & Structured Paper',
        dateLabel: 'Autumn Term · 2026',
        status: 'A · 86%',
      },
      {
        kind: 'exam',
        title: 'Global Perspectives',
        subtitle: 'Research Essay & Presentation',
        dateLabel: 'Autumn Term · 2026',
        status: 'IB 6/7',
      },
      {
        kind: 'homework',
        title: 'English Literature Essay',
        subtitle: 'Comparative analysis draft (800 words)',
        dateLabel: 'Due Friday',
        status: 'Cambridge KS3',
      },
      {
        kind: 'notice',
        title: 'International Science & Robotics Expo',
        subtitle: 'Student STEM showcases at the Main Auditorium',
        dateLabel: '18 Dec, 2026',
        status: 'Upcoming',
      },
      {
        kind: 'notice',
        title: 'Term Fee Settlement Notice',
        subtitle: 'Clear outstanding term dues via M-Pesa or Bank Transfer',
        dateLabel: '05 Jan, 2027',
        status: 'Important',
      },
    ],
  },
};

export function getCurriculumConfig(schoolType?: SchoolType | null): CurriculumConfig {
  return CURRICULUM_CONFIGS[schoolType === 'international' ? 'international' : 'cbc_private'];
}
