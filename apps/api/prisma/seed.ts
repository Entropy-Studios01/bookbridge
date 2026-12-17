import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  {
    slug: 'engineering',
    name: 'Engineering & Tech',
    description: 'B.Tech, GATE, computer science, and core engineering textbooks',
    sortOrder: 1,
  },
  {
    slug: 'competitive-exams',
    name: 'Competitive Exams',
    description: 'UPSC, JEE, NEET, SSC, Banking, and state entrance preparation',
    sortOrder: 2,
  },
  {
    slug: 'school-textbooks',
    name: 'School Textbooks',
    description: 'CBSE, ICSE, NCERT, and State Board books for classes 1 to 12',
    sortOrder: 3,
  },
  {
    slug: 'medical-science',
    name: 'Medical & Life Sciences',
    description: 'MBBS, Nursing, Pharmacy, and pure sciences',
    sortOrder: 4,
  },
  {
    slug: 'commerce-management',
    name: 'Commerce & Management',
    description: 'CA, B.Com, MBA, Economics, and Finance',
    sortOrder: 5,
  },
  {
    slug: 'literature-fiction',
    name: 'Literature & Non-Fiction',
    description: 'Indian writing, world classics, biographies, and general reading',
    sortOrder: 6,
  },
];

const DEFAULT_COLLEGES = [
  {
    name: 'Savitribai Phule Pune University',
    shortName: 'SPPU',
    city: 'Pune',
    state: 'Maharashtra',
    domain: 'unipune.ac.in',
    verified: true,
  },
  {
    name: 'Indian Institute of Technology Bombay',
    shortName: 'IIT Bombay',
    city: 'Mumbai',
    state: 'Maharashtra',
    domain: 'iitb.ac.in',
    verified: true,
  },
  {
    name: 'University of Delhi',
    shortName: 'DU',
    city: 'New Delhi',
    state: 'Delhi',
    domain: 'du.ac.in',
    verified: true,
  },
  {
    name: 'Anna University',
    shortName: 'AU',
    city: 'Chennai',
    state: 'Tamil Nadu',
    domain: 'annauniv.edu',
    verified: true,
  },
  {
    name: 'Bengaluru City University',
    shortName: 'BCU',
    city: 'Bengaluru',
    state: 'Karnataka',
    domain: 'bcu.ac.in',
    verified: true,
  },
];

async function main() {
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.bookCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
  }

  for (const college of DEFAULT_COLLEGES) {
    await prisma.college.upsert({
      where: { name: college.name },
      update: {
        shortName: college.shortName,
        city: college.city,
        state: college.state,
        domain: college.domain,
        verified: college.verified,
      },
      create: college,
    });
  }

  console.log(
    `Seeded ${DEFAULT_CATEGORIES.length} book categories and ${DEFAULT_COLLEGES.length} colleges.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
