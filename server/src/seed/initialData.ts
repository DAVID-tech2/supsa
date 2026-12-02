import crypto from 'node:crypto';
import type {
  HomepageSettings,
  LeadershipMember,
  NewsArticle,
  Permission,
  PharmifyDocument,
  SiteStatistics,
  UserRecord,
} from '../types/index.js';
import { getDocument, listCollection, setDocument } from '../services/dataStore.js';
import { indexPharmifyDocument } from '../services/ragService.js';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export const ALL_PERMISSIONS: Permission[] = [
  'manage_members',
  'manage_leadership',
  'manage_finance',
  'manage_timetables',
  'manage_library',
  'manage_announcements',
  'manage_events',
  'manage_blog',
  'manage_news',
  'manage_documents',
  'manage_elections',
  'view_election_results',
  'manage_settings',
  'view_audit_logs',
  'manage_pharmify',
];

const INITIAL_HOMEPAGE: HomepageSettings = {
  id: 'homepage',
  logoUrl: '/assets/brand/supsa-logo.jpg',
  heroSlides: [
    {
      id: 'slide-1',
      imageUrl: '/assets/hero/hero-1.jpg',
      title: 'Seeta University Pharmacy Students Association',
      description:
        'Uniting, representing, and empowering future pharmacists through academic excellence and community health service.',
      ctaLabel: 'Learn More About SUPSA',
      ctaLink: '/about',
      order: 1,
    },
    {
      id: 'slide-2',
      imageUrl: '/assets/hero/hero-2.jpg',
      title: 'Community Health & Medical Outreach',
      description:
        'Partnering with local health teams to extend pharmaceutical care and public health education to communities.',
      ctaLabel: 'Explore Events',
      ctaLink: '/events',
      order: 2,
    },
    {
      id: 'slide-3',
      imageUrl: '/assets/hero/hero-3.jpg',
      title: 'Unity, Solidarity & Student Engagement',
      description:
        'Building strong peer collaboration and leadership among Bachelor of Pharmacy students at Seeta University.',
      ctaLabel: 'Meet Our Leadership',
      ctaLink: '/leadership',
      order: 3,
    },
    {
      id: 'slide-4',
      imageUrl: '/assets/hero/hero-4.jpg',
      title: 'Academic & Professional Development',
      description:
        'Supporting rigorous pharmacy training, shared study resources, and professional preparedness.',
      ctaLabel: 'Academic Resources',
      ctaLink: '/resources',
      order: 4,
    },
    {
      id: 'slide-5',
      imageUrl: '/assets/hero/hero-5.jpg',
      title: 'Student Leadership in Action',
      description:
        'Representing pharmacy student voices and coordinating academic and welfare initiatives across Seeta University.',
      ctaLabel: 'Member Portal',
      ctaLink: '/login',
      order: 5,
    },
  ],
  motto: 'Pharmacia Progrediens',
  vision:
    'To be a leading student-led pharmacy association that contributes to the development of competent, ethical, innovative and service-oriented pharmacists.',
  mission:
    'To unite, represent and empower pharmacy students through academic advancement, professional development, advocacy and community engagement, nurturing competent, ethical and socially responsible future pharmacists.',
  coreValues: [
    {
      title: 'Unity and solidarity',
      description:
        'Promoting cohesion and collective responsibility among pharmacy students.',
    },
    {
      title: 'Professionalism',
      description:
        'Upholding the ethical standards and conduct expected of future pharmacists.',
    },
    {
      title: 'Inclusivity and Equity',
      description:
        'Ensuring equal participation and fair treatment of all members.',
    },
  ],
  visionMissionImageUrl: '/assets/about/vision-mission-values.jpg',
  aboutHeading: 'About SUPSA',
  aboutBody:
    'SUPSA is the Pharmacy Students Association of Seeta University. The association represents pharmacy students and promotes academic development, professional growth, ethical conduct, advocacy, and meaningful student engagement.',
  aboutImageUrl: '/assets/about/about-supsa.jpg',
  presidentHeading: "President's Message",
  presidentName: 'Sebuwuufu Denise Zalwango',
  presidentTitle: 'President, SUPSA (Academic Year 2026)',
  presidentPhotoUrl: '/assets/leadership/president-denise.jpg',
  presidentMessage:
    "Official President's message has not yet been uploaded. Authorized executives can update this message and upload the official portrait in Executive Management → Website Content.",
  whatsappPrimary: '+256755517915',
  whatsappSecondary: '+256779871065',
  contactLocation: 'Seeta University, Mukono, Uganda',
  contactEmail: 'supsa1590@gmail.com',
  socialLinks: [],
  galleryImages: [
    {
      id: 'gal-1',
      title: 'Blood Pressure Screening Outreach',
      caption: 'SUPSA students conducting community blood pressure checks during medical outreach.',
      category: 'Outreach',
      imageUrl: '/assets/hero/hero-1.jpg',
      createdAt: '2026-11-29T00:00:00.000Z',
    },
    {
      id: 'gal-2',
      title: 'Community Outreach with VHT',
      caption: 'Pharmacy students collaborating with a Village Health Team (VHT) member.',
      category: 'Outreach',
      imageUrl: '/assets/hero/hero-2.jpg',
      createdAt: '2026-11-29T00:00:00.000Z',
    },
    {
      id: 'gal-3',
      title: 'Pharmacy Students Field Team',
      caption: 'SUPSA members during outreach activities.',
      category: 'Campus & Outreach',
      imageUrl: '/assets/hero/hero-3.jpg',
      createdAt: '2026-11-29T00:00:00.000Z',
    },
    {
      id: 'gal-4',
      title: 'Lecture Session',
      caption: 'Pharmacy students engaged in classroom learning.',
      category: 'Academics',
      imageUrl: '/assets/hero/hero-4.jpg',
      createdAt: '2026-11-29T00:00:00.000Z',
    },
    {
      id: 'gal-5',
      title: 'Student Briefing',
      caption: 'Executive and class representatives addressing pharmacy students.',
      category: 'Leadership',
      imageUrl: '/assets/hero/hero-5.jpg',
      createdAt: '2026-11-29T00:00:00.000Z',
    },
    {
      id: 'gal-6',
      title: 'Class Presentation & Discussion',
      caption: 'Collaborative seminar session in the pharmacy lecture room.',
      category: 'Academics',
      imageUrl: '/assets/gallery/classroom-presentation.jpg',
      createdAt: '2026-11-29T00:00:00.000Z',
    },
    {
      id: 'gal-7',
      title: 'Pharmacy Practical Microscopy',
      caption: 'Seeta University pharmacy students examining specimens during laboratory practicals.',
      category: 'Academics',
      imageUrl: '/assets/gallery/microscopy-lab.jpg',
      createdAt: '2026-12-02T00:00:00.000Z',
    },
    {
      id: 'gal-8',
      title: 'Pharmaceutical Chemistry Laboratory',
      caption: 'Hands-on titration and pharmaceutical laboratory training by SUPSA members.',
      category: 'Academics',
      imageUrl: '/assets/gallery/pharmaceutical-chemistry-lab.jpg',
      createdAt: '2026-12-02T00:00:00.000Z',
    },
    {
      id: 'gal-9',
      title: 'Kojja Health Centre IV Outreach',
      caption: 'SUPSA pharmacy students during community clinical placement at Kojja Health Centre IV.',
      category: 'Outreach',
      imageUrl: '/assets/gallery/kojja-outreach.jpg',
      createdAt: '2026-12-02T00:00:00.000Z',
    },
  ],
  updatedAt: new Date().toISOString(),
};

const INITIAL_STATISTICS: SiteStatistics = {
  id: 'statistics',
  members: 125,
  publicResources: 25,
  completedProjects: 13,
  platformAccess: '24/7',
  updatedAt: new Date().toISOString(),
};

const INITIAL_LEADERSHIP: LeadershipMember[] = [
  {
    id: 'exec-1',
    order: 1,
    position: 'President',
    name: 'Sebuwuufu Denise Zalwango',
    academicYear: '2026',
    photoUrl: '/assets/leadership/president-denise.jpg',
    bio: 'Official Executive Member of the Seeta University Pharmacy Students Association (SUPSA), Academic Year 2026.',
    description: 'Leads the Executive Cabinet and represents SUPSA in university and national pharmacy student forums.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-2',
    order: 2,
    position: 'Vice President',
    name: 'Bugosera Andrew',
    academicYear: '2026',
    photoUrl: '',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Supports the President and coordinates internal association committees and student initiatives.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-3',
    order: 3,
    position: 'General Secretary',
    name: 'Ssekimpi Isaiah',
    academicYear: '2026',
    photoUrl: '/assets/leadership/ssekimpi-isaiah.jpg',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Maintains official association records, executive minutes, and member correspondence.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-4',
    order: 4,
    position: 'Assistant General Secretary',
    name: 'Mushabe Fortunate',
    academicYear: '2026',
    photoUrl: '',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Assists the General Secretary in documentation, administrative coordination, and record keeping.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-5',
    order: 5,
    position: 'Academic Affairs Secretary',
    name: 'Golooba Anthony',
    academicYear: '2026',
    photoUrl: '/assets/leadership/golooba-anthony.jpg',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Coordinates academic resources, timetables, seminars, and pharmacy student scholarly support.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-6',
    order: 6,
    position: 'Finance Secretary',
    name: 'Sekabembe Jovin',
    academicYear: '2026',
    photoUrl: '/assets/leadership/sekabembe-jovin.jpg',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Oversees association financial records, annual subscriptions, budgeting, and reporting.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-7',
    order: 7,
    position: 'Gender and Welfare Secretary',
    name: 'Nakawooya Anitah Desire',
    academicYear: '2026',
    photoUrl: '/assets/leadership/nakawooya-anitah.jpg',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Champions inclusivity, equity, and student welfare across the pharmacy student community.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-8',
    order: 8,
    position: 'Health and Sports Secretary',
    name: 'Kasala Joseph',
    academicYear: '2026',
    photoUrl: '/assets/leadership/kasala-joseph.jpg',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Coordinates student health initiatives, medical outreaches, and co-curricular sports activities.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-9',
    order: 9,
    position: 'Publicity and Information Secretary',
    name: 'Kyamulamira Reagan',
    academicYear: '2026',
    photoUrl: '/assets/leadership/kyamulamira-reagan.jpg',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Manages official association communications, announcements, and public outreach channels.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-10',
    order: 10,
    position: 'Projects Secretary',
    name: 'Hiire Yusuf',
    academicYear: '2026',
    photoUrl: '/assets/leadership/hiire-yusuf.jpg',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Plans and leads association projects, community health drives, and partnership initiatives.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'exec-11',
    order: 11,
    position: 'Class Representative',
    name: 'Maaka Ashirafu',
    academicYear: '2026',
    photoUrl: '/assets/leadership/maaka-ashirafu.jpg',
    bio: 'Official Executive Member of SUPSA, Academic Year 2026.',
    description: 'Bridges communication between pharmacy classes and the SUPSA Executive Cabinet.',
    isPublished: true,
    updatedAt: '2026-11-29T00:00:00.000Z',
  },
];

const INITIAL_NEWS: NewsArticle[] = [
  {
    id: 'news-psu-418',
    title: 'PSU Congratulates Prof. Barnabas Nawangwe on Appointment as NCHE Chairperson',
    slug: 'psu-congratulates-prof-nawangwe-nche-chairperson',
    excerpt:
      'The Pharmaceutical Society of Uganda (Ref: 418/PSU/2026) extends congratulations to Prof. Barnabas Nawangwe and outlines key priorities for pharmacy training quality.',
    content: `On 25th November 2026, The Pharmaceutical Society of Uganda (PSU) issued an official letter (Ref: 418/PSU/2026) congratulating Prof. Barnabas Nawangwe, Vice Chancellor of Makerere University, on his five-year appointment as Chairperson of the National Council for Higher Education (NCHE).

In the communication signed by PSU Secretary Dr. Lutoti Stephen, PSU highlighted its statutory mandate under Section 22(2) of the Pharmacy and Drugs Act, Cap 309 to supervise pharmacy training and recognise qualifications for registration as pharmacists in Uganda.

Key areas of collaboration outlined with NCHE include:
1. Rigorous Joint NCHE-PSU inspections to assess institutional capacity before accrediting pharmacy programmes or expanding quotas.
2. Strict adherence to approved admission numbers and the one-intake policy for medical-related programmes.
3. Protection of students and parents from unapproved admissions that could render graduates unregistrable.
4. Protection of patients through quality training of health professionals.`,
    category: 'Professional Body Notice',
    featuredImageUrl: '/assets/news/news-2.jpg',
    status: 'published',
    authorName: 'Pharmaceutical Society of Uganda (PSU)',
    publishedAt: '2026-11-25T10:00:00.000Z',
    createdAt: '2026-11-25T10:00:00.000Z',
    updatedAt: '2026-11-25T10:00:00.000Z',
  },
  {
    id: 'news-high-court-order',
    title: 'High Court Administrative Order on PSU Statutory Mandate (Misc. Cause No. 0306 of 2026)',
    slug: 'high-court-administrative-order-psu-mandate-2026',
    excerpt:
      'High Court of Uganda Civil Division issues Administrative Order (HCT-00-CV-MA-0999-2026) upholding PSU operations under the Pharmacy and Drugs Act, Cap 309.',
    content: `On 25th November 2026, the High Court of Uganda Holden at Kampala (Civil Division) issued an Administrative Order in Miscellaneous Application No. HCT-00-CV-MA-0999-2026 arising from Miscellaneous Cause No. 0306 of 2026 (The Pharmaceuticals Society of Uganda vs. The Attorney General).

Presided over by Hon. Justice Simon Peter M. Kinobe (Ag. Judge), the court issued an Administrative Order restraining the Respondent, the Pharmacy Board, Director General of Health Services, Acting Registrar of the Pharmacy Board, Permanent Secretary Ministry of Health, and the Ministry of Health from interfering with or interrupting PSU's operations and mandate under the Pharmacy and Drugs Act, Cap 309 regarding issuance of Annual Practicing Licenses/Certificates to pharmacists in Uganda pending determination of Misc. Cause No. 0306-2026.`,
    category: 'Regulatory Update',
    featuredImageUrl: '/assets/news/news-3.jpg',
    status: 'published',
    authorName: 'SUPSA Publicity & Information',
    publishedAt: '2026-11-25T09:00:00.000Z',
    createdAt: '2026-11-25T09:00:00.000Z',
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'news-psu-416',
    title: 'PSU Public Notice Regarding Entebbe Airport Drug Trafficking Incident',
    slug: 'psu-public-notice-entebbe-airport-incident',
    excerpt:
      'Official PSU statement (Ref: 416/PSU/2026) clarifying registration status, condemning narcotics trafficking, and emphasizing compliance with pharmacy laws.',
    content: `On 19th November 2026, The Pharmaceutical Society of Uganda (PSU) released Public Notice Ref: 416/PSU/2026 addressing a recent drug trafficking sentencing at Entebbe Court.

PSU clarified that the individual sentenced in connection with the incident is NOT a registered pharmacist or member of PSU. Reaffirming its ethical mandate under the Pharmacy and Drugs Act, Cap 309, PSU strongly condemned drug trafficking and reminded both the public and pharmacy trainees to uphold the Narcotics and Psychotropic Substances Control Act and the National Drug Policy and Authority Act.

The notice further called for strengthened oversight over laboratory precursor chemicals such as acetic anhydride, reminding pharmacy students of the profession's motto: "Per medicatum servium" (With medicines We serve).`,
    category: 'Professional Ethics',
    featuredImageUrl: '/assets/news/news-1.jpg',
    status: 'published',
    authorName: 'Pharmaceutical Society of Uganda (PSU)',
    publishedAt: '2026-11-19T12:00:00.000Z',
    createdAt: '2026-11-19T12:00:00.000Z',
    updatedAt: '2026-11-19T12:00:00.000Z',
  },
];

export async function ensureInitialSeedData(): Promise<void> {
  // 1. Homepage settings
  const homepage = await getDocument<HomepageSettings>('platformSettings', 'homepage');
  if (!homepage) {
    await setDocument('platformSettings', 'homepage', INITIAL_HOMEPAGE);
  } else {
    // Non-destructively backfill president portrait & newly provided gallery photos if missing
    const existingGalIds = new Set((homepage.galleryImages || []).map((g) => g.id));
    const missingGallery = INITIAL_HOMEPAGE.galleryImages.filter(
      (g) => !existingGalIds.has(g.id)
    );
    const needsPresidentPhoto =
      !homepage.presidentPhotoUrl && Boolean(INITIAL_HOMEPAGE.presidentPhotoUrl);
    const needsMotto =
      !homepage.motto ||
      homepage.motto === 'Motto to be updated via Executive Management.';
    const needsEmail =
      !homepage.contactEmail || homepage.contactEmail === 'supsa.seeta@example.edu';

    if (needsPresidentPhoto || missingGallery.length > 0 || needsMotto || needsEmail) {
      await setDocument('platformSettings', 'homepage', {
        ...homepage,
        presidentPhotoUrl: needsPresidentPhoto
          ? INITIAL_HOMEPAGE.presidentPhotoUrl
          : homepage.presidentPhotoUrl,
        motto: needsMotto ? INITIAL_HOMEPAGE.motto : homepage.motto,
        contactEmail: needsEmail ? INITIAL_HOMEPAGE.contactEmail : homepage.contactEmail,
        galleryImages: [...(homepage.galleryImages || []), ...missingGallery],
      });
    }
  }

  // 2. Site statistics
  const stats = await getDocument<SiteStatistics>('platformSettings', 'statistics');
  if (!stats) {
    await setDocument('platformSettings', 'statistics', INITIAL_STATISTICS);
  }

  // 3. Official 2026 Executive Cabinet
  const existingLeadership = await listCollection<LeadershipMember>('leadership');
  if (existingLeadership.length === 0) {
    for (const member of INITIAL_LEADERSHIP) {
      await setDocument('leadership', member.id, member);
    }
  } else {
    // Backfill newly supplied executive portraits if photoUrl is still empty
    const seedById = new Map(INITIAL_LEADERSHIP.map((m) => [m.id, m]));
    for (const existing of existingLeadership) {
      const seedMatch = seedById.get(existing.id);
      if (seedMatch && seedMatch.photoUrl && !existing.photoUrl) {
        await setDocument('leadership', existing.id, {
          ...existing,
          photoUrl: seedMatch.photoUrl,
        });
      }
    }
  }

  // 4. Official PSU News Documents supplied
  const existingNews = await listCollection<NewsArticle>('news');
  if (existingNews.length === 0) {
    for (const article of INITIAL_NEWS) {
      await setDocument('news', article.id, article);
    }
  }

  // 5. Bootstrap Super Admin (SUPSA-ADMIN-0001) so executive onboarding works immediately
  const existingUsers = await listCollection<UserRecord>('users');
  const hasSuperAdmin = existingUsers.some((u) => u.role === 'super_admin');
  if (!hasSuperAdmin) {
    const now = new Date().toISOString();
    const adminId = 'SUPSA-ADMIN-0001';
    const adminUser: UserRecord = {
      id: 'admin-bootstrap-0001',
      uid: 'admin-bootstrap-0001',
      identifier: adminId,
      email: 'supsa-admin-0001@supsa.seeta.internal',
      fullName: 'SUPSA Executive Administrator',
      role: 'super_admin',
      memberType: 'lecturer',
      permissions: ALL_PERMISSIONS,
      accountStatus: 'active',
      mustChangePassword: true,
      passwordHash: hashPassword(adminId),
      createdAt: now,
      updatedAt: now,
    };
    await setDocument('users', adminUser.id, adminUser);
  }

  // 6. Seed verified public Pharmify RAG knowledge base
  const existingDocs = await listCollection<PharmifyDocument>('pharmifyDocuments');
  if (existingDocs.length === 0) {
    const baseKnowledge: Omit<PharmifyDocument, 'id' | 'createdAt'>[] = [
      {
        title: 'SUPSA Identity, Vision, Mission & Core Values',
        sourceType: 'objectives',
        accessLevel: 'public',
        uploadedByName: 'System Seed',
        rawText: `Seeta University Pharmacy Students Association (SUPSA) is the Pharmacy Students Association of Seeta University. It represents pharmacy students while promoting academic development, professional growth, advocacy, and student engagement.

Vision: ${INITIAL_HOMEPAGE.vision}

Mission: ${INITIAL_HOMEPAGE.mission}

Core Values:
- Unity and solidarity: Promoting cohesion and collective responsibility among pharmacy students.
- Professionalism: Upholding the ethical standards and conduct expected of future pharmacists.
- Inclusivity and Equity: Ensuring equal participation and fair treatment of all members.

WhatsApp Contacts: +256 755 517915 and +256 779 871065.`,
      },
      {
        title: 'SUPSA Official Executive Cabinet Register (Academic Year 2026)',
        sourceType: 'leadership',
        accessLevel: 'public',
        uploadedByName: 'General Secretary (Ssekimpi Isaiah)',
        rawText:
          'SUPSA Official Executive Members Register for Academic Year 2026 (11 members):\n' +
          INITIAL_LEADERSHIP.map((m) => `${m.order}. ${m.position}: ${m.name}`).join('\n'),
      },
      {
        title: 'Pharmaceutical Society of Uganda (PSU) Official Notices (Nov 2026)',
        sourceType: 'announcement',
        accessLevel: 'public',
        uploadedByName: 'System Seed',
        rawText: INITIAL_NEWS.map((n) => `${n.title}\n${n.content}`).join('\n\n'),
      },
    ];

    for (const doc of baseKnowledge) {
      await indexPharmifyDocument(doc);
    }
  }
}
