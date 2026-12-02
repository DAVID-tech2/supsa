export type UserRole = 'student' | 'lecturer' | 'admin' | 'super_admin';
export type MemberType = 'student' | 'lecturer';

export interface UserProfile {
  id: string;
  uid: string;
  identifier: string;
  email: string;
  fullName: string;
  role: UserRole;
  memberType: MemberType;
  permissions: string[];
  accountStatus: 'active' | 'suspended';
  mustChangePassword: boolean;
  photoUrl?: string;
  phone?: string;
  bio?: string;
}

export interface StudentProfile {
  id: string;
  uid: string;
  registrationNumber: string;
  fullName: string;
  program: string;
  yearOfStudy: string;
  classGroup: string;
  email?: string;
  phone?: string;
  membershipVerified: boolean;
  subscriptionStatus: 'paid' | 'unpaid';
  accountStatus: 'active' | 'suspended';
  photoUrl?: string;
  bio?: string;
}

export interface LecturerProfile {
  id: string;
  uid: string;
  lecturerId: string;
  fullName: string;
  title: string;
  department: string;
  email?: string;
  phone?: string;
  accountStatus: 'active' | 'suspended';
  photoUrl?: string;
  bio?: string;
}

export interface HeroSlide {
  id: string;
  imageUrl: string;
  title: string;
  description: string;
  ctaLabel?: string;
  ctaLink?: string;
  order: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  category: string;
  imageUrl: string;
  createdAt: string;
}

export interface HomepageSettings {
  id: 'homepage';
  logoUrl: string;
  heroSlides: HeroSlide[];
  motto: string;
  vision: string;
  mission: string;
  coreValues: { title: string; description: string }[];
  visionMissionImageUrl: string;
  aboutHeading: string;
  aboutBody: string;
  aboutImageUrl: string;
  presidentHeading: string;
  presidentName: string;
  presidentTitle: string;
  presidentPhotoUrl: string;
  presidentMessage: string;
  whatsappPrimary: string;
  whatsappSecondary: string;
  contactLocation: string;
  contactEmail: string;
  socialLinks: { label: string; url: string }[];
  galleryImages: GalleryItem[];
}

export interface SiteStatistics {
  id: 'statistics';
  members: number;
  publicResources: number;
  completedProjects: number;
  platformAccess: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  audience: 'public' | 'portal' | 'both';
  status: 'draft' | 'published';
  isActiveTicker: boolean;
  imageUrl?: string;
  authorName: string;
  publishedAt?: string;
  createdAt: string;
}

export interface LeadershipMember {
  id: string;
  position: string;
  name: string;
  academicYear: string;
  order: number;
  photoUrl?: string;
  bio: string;
  description: string;
  isPublished: boolean;
}

export interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  featuredImageUrl?: string;
  status: 'draft' | 'published';
  authorName: string;
  publishedAt?: string;
  createdAt: string;
}

export interface BlogArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  featuredImageUrl?: string;
  status: 'draft' | 'published';
  publishedAt?: string;
  createdAt: string;
}

export interface AssociationEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  imageUrl?: string;
  status: 'draft' | 'published';
}

export type ProjectStatus = 'current' | 'completed' | 'future';

export interface AssociationProject {
  id: string;
  title: string;
  description: string;
  category: string;
  status: ProjectStatus;
  committeeMembers: string[];
  leadName?: string;
  startDate?: string;
  targetDate?: string;
  imageUrl?: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicSiteData {
  homepage: HomepageSettings;
  statistics: SiteStatistics;
  tickerAnnouncements: Announcement[];
  latestNews: NewsArticle[];
  featuredBlogs: BlogArticle[];
  upcomingEvents: AssociationEvent[];
  leadershipCount: number;
}

export interface OfficialDocument {
  id: string;
  title: string;
  category: 'constitution' | 'minutes' | 'report' | 'official' | 'academic';
  visibility: 'draft' | 'public' | 'members' | 'executive';
  fileUrl: string;
  fileName: string;
  description: string;
  uploadedByName: string;
  createdAt: string;
}

export interface LibraryResource {
  id: string;
  title: string;
  description: string;
  category: string;
  subtopic?: string;
  resourceType?: string;
  academicYear?: string;
  semester?: string;
  courseUnit: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  fileSize?: string;
  status: 'draft' | 'published';
  visibility?: 'public' | 'members';
  accessLevel?: 'public' | 'members_only';
  locked?: boolean;
  uploadedByUid: string;
  uploadedByName: string;
  uploadedAt?: string;
  publishedAt?: string;
  updatedAt: string;
}

export interface TimetableItem {
  id: string;
  title: string;
  description: string;
  academicYear: string;
  semester: string;
  classGroup: string;
  fileUrl: string;
  fileName: string;
  status: 'draft' | 'published';
  uploadedByUid: string;
  uploadedByName: string;
  publishedAt?: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  title: string;
  message: string;
  type: 'announcement' | 'timetable' | 'library' | 'system';
  relatedId?: string;
  readByUids: string[];
  isRead?: boolean;
  createdAt: string;
}

export interface FinanceTransaction {
  id: string;
  type: 'subscription' | 'income' | 'expense';
  amount: number;
  date: string;
  paymentMethod: string;
  reference?: string;
  description: string;
  memberIdentifier?: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt: string;
}

export interface Election {
  id: string;
  title: string;
  description: string;
  opensAt: string;
  closesAt: string;
  status: 'draft' | 'open' | 'closed';
  requireVerified: boolean;
  eligibleYears: string[];
  resultsPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ElectionPosition {
  id: string;
  electionId: string;
  title: string;
  order: number;
  maxChoices: number;
}

export interface ElectionCandidate {
  id: string;
  electionId: string;
  positionId: string;
  name: string;
  bio: string;
  manifesto?: string;
  photoUrl?: string;
}

export interface PharmifyDocument {
  id: string;
  title: string;
  sourceType:
    | 'constitution'
    | 'objectives'
    | 'leadership'
    | 'announcement'
    | 'event'
    | 'resource'
    | 'document'
    | 'manual';
  accessLevel: 'public' | 'student' | 'lecturer' | 'admin';
  rawText: string;
  uploadedByName: string;
  createdAt: string;
}

export interface AdministrativeLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  timestamp: string;
}

