export interface BookCategoryMeta {
  slug: string;
  title: string;
  subjectFilter: string;
  subtitle: string;
  examples: string;
}

export const BOOK_CATEGORIES: BookCategoryMeta[] = [
  {
    slug: 'engineering',
    title: 'Engineering & Tech',
    subjectFilter: 'Computer Science',
    subtitle: 'B.Tech, GATE, coding & core engineering',
    examples: 'CLRS, Operating Systems, Digital Logic',
  },
  {
    slug: 'competitive-exams',
    title: 'Competitive Exams',
    subjectFilter: 'Competitive Exams',
    subtitle: 'UPSC, JEE, NEET, SSC & Banking prep',
    examples: 'HC Verma, Laxmikanth, NCERT Compendiums',
  },
  {
    slug: 'school-textbooks',
    title: 'School Textbooks',
    subjectFilter: 'Mathematics',
    subtitle: 'CBSE, ICSE & State Board classes 1–12',
    examples: 'RD Sharma, NCERT Science, Reference Guides',
  },
  {
    slug: 'medical-science',
    title: 'Medical & Life Sciences',
    subjectFilter: 'Biology',
    subtitle: 'MBBS, Nursing, Pharmacy & B.Sc.',
    examples: 'BD Chaurasia, Guyton, Trueman Biology',
  },
  {
    slug: 'commerce-finance',
    title: 'Commerce & Management',
    subjectFilter: 'Economics',
    subtitle: 'CA, B.Com, MBA, Accounting & Economics',
    examples: 'T.S. Grewal, Kotler, Indian Economy',
  },
  {
    slug: 'literature-fiction',
    title: 'Literature & Non-Fiction',
    subjectFilter: 'Literature',
    subtitle: 'Indian writing, classics, biographies & self-growth',
    examples: 'Malgudi Days, Wings of Fire, World Classics',
  },
];
