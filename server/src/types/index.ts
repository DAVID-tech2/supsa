export type UserRole = 'student' | 'lecturer' | 'admin' | 'super_admin';
export type MemberType = 'student' | 'lecturer';
export type AccountStatus = 'active' | 'suspended';
export type SubscriptionStatus = 'paid' | 'unpaid';
export type PublishStatus = 'draft' | 'published';

export type Permission =
  | 'manage_members'
  | 'manage_leadership'
  | 'manage_finance'
  | 'manage_timetables'
  | 'manage_library'
  | 'manage_announcements'
  | 'manage_events'
  | 'manage_blog'
  | 'manage_news'
  | 'manage_documents'
  | 'manage_elections'
  | 'view_election_results'
  | 'manage_settings'
  | 'view_audit_logs'
  | 'manage_pharmify';

export interface UserRecord {
  id: string;
  uid: string;
  identifier: string; // Reg No or Lecturer ID
  email: string;
  fullName: string;
  role: UserRole;
  memberType: MemberType;
  permissions: Permission[];
  accountStatus: AccountStatus;
  mustChangePassword: boolean;
  passwordHash?: string;
  photoUrl?: string;
  phone?: string;
  bio?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentRecord {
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
  subscriptionStatus: SubscriptionStatus;
  accountStatus: AccountStatus;
  photoUrl?: string;
  bio?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LecturerRecord {
  id: string;
  uid: string;
  lecturerId: string;
  fullName: string;
  title: string;
  department: string;
  email?: string;
  phone?: string;
  accountStatus: AccountStatus;
  photoUrl?: string;
  bio?: string;
  createdAt: string;
  updatedAt: string;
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
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  audience: 'public' | 'portal' | 'both';
  status: PublishStatus;
  isActiveTicker: boolean;
  imageUrl?: string;
  authorId: string;
  authorName: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  featuredImageUrl?: string;
  status: PublishStatus;
  authorName: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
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
  status: PublishStatus;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssociationEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  imageUrl?: string;
  status: PublishStatus;
  createdAt: string;
  updatedAt: string;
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

export interface TimetableItem {
  id: string;
  title: string;
  description: string;
  academicYear: string;
  semester: string;
  classGroup: string;
  fileUrl: string;
  fileName: string;
  status: PublishStatus;
  uploadedByUid: string;
  uploadedByName: string;
  publishedAt?: string;
  updatedAt: string;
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
  status: PublishStatus;
  visibility?: 'public' | 'members';
  accessLevel?: 'public' | 'members_only';
  uploadedByUid: string;
  uploadedByName: string;
  uploadedAt?: string;
  publishedAt?: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientUid: string; // 'ALL_MEMBERS' | 'STUDENTS' | 'LECTURERS' | specific uid
  title: string;
  message: string;
  type: 'announcement' | 'timetable' | 'library' | 'system';
  relatedId?: string;
  readByUids: string[];
  createdAt: string;
}

export interface FinanceTransaction {
  id: string;
  type: 'subscription' | 'income' | 'expense';
  amount: number; // UGX
  date: string;
  paymentMethod: string;
  reference?: string;
  description: string;
  memberIdentifier?: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt: string;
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

export interface Election {
  id: string;
  title: string;
  description: string;
  opensAt: string;
  closesAt: string;
  status: 'draft' | 'open' | 'closed';
  requireVerified: boolean;
  eligibleYears: string[]; // empty = all verified students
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

export interface ElectionVoterRecord {
  id: string; // `${electionId}_${uid}`
  electionId: string;
  uid: string;
  votedAt: string;
}

export interface ElectionBallot {
  id: string; // random uuid — NEVER linked to uid
  electionId: string;
  choices: Record<string, string>; // positionId -> candidateId
  submittedAt: string;
}

export interface EmailSubscriber {
  id: string;
  email: string;
  consentGiven: boolean;
  subscribedAt: string;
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
  updatedAt: string;
}

export interface SiteStatistics {
  id: 'statistics';
  members: number;
  publicResources: number;
  completedProjects: number;
  platformAccess: string;
  updatedAt: string;
}

export interface PharmifyDocument {
  id: string;
  title: string;
  sourceType: 'constitution' | 'objectives' | 'leadership' | 'announcement' | 'event' | 'resource' | 'document' | 'manual';
  accessLevel: 'public' | 'student' | 'lecturer' | 'admin';
  rawText: string;
  uploadedByName: string;
  createdAt: string;
}

export interface PharmifyChunk {
  id: string;
  documentId: string;
  title: string;
  sourceType: string;
  accessLevel: 'public' | 'student' | 'lecturer' | 'admin';
  chunkIndex: number;
  content: string;
  embedding?: number[];
  keywords: string[];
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
