export interface UserSummary {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  accountType: "PERSONAL" | "INSTITUTION";
  isTeacher: boolean;
  isVerified: boolean;
  country: string | null;
}

export interface TeacherProfile {
  headline: string | null;
  specializations: string[];
  teachingModes: string[];
  teachingLanguages: string[];
  ageGroups: string[];
  isFree: boolean;
  priceMin: number | null;
  priceMax: number | null;
  currency: string | null;
  experienceYears: number | null;
  qualifications: string | null;
  availability: string | null;
  isVerified: boolean;
}

export interface InstitutionProfile {
  address: string | null;
  website: string | null;
  socialLinks: Record<string, string> | null;
  programs: string | null;
  registrationInfo: string | null;
  isVerified: boolean;
}

export interface Me extends UserSummary {
  email: string;
  emailVerified: boolean;
  messagePrivacy: "EVERYONE" | "FOLLOWING" | "NOBODY";
  role: "USER" | "MODERATOR" | "ADMIN";
  bio: string | null;
  coverUrl: string | null;
  city: string | null;
  gender: "MALE" | "FEMALE" | null;
  languages: string[];
  interests: string[];
  locale: "ar" | "en";
  isPrivate: boolean;
  contactEmail: string | null;
  contactPhone: string | null;
  showContact: boolean;
  teacherProfile: TeacherProfile | null;
  institutionProfile: InstitutionProfile | null;
  notificationPrefs: NotificationPrefs | null;
  /** False for accounts created with Google that never chose a password. */
  hasPassword: boolean;
  googleLinked: boolean;
}

export interface NotificationPrefs {
  social: boolean; reviews: boolean; teaching: boolean; email: boolean;
  push: boolean; messages: boolean; announcements: boolean;
}

export interface Reputation {
  score: number;
  completeness: number;
  engagement: { likesReceived: number; posts: number };
  recitation: { communityAverage: number | null; communityCount: number; teacherAverage: number | null; teacherCount: number };
  reviews: { average: number | null; count: number };
}

export interface Profile extends Omit<Me, "notificationPrefs" | "email" | "emailVerified" | "messagePrivacy" | "hasPassword" | "googleLinked"> {
  createdAt: string;
  stats: { followers: number; following: number; posts: number };
  /** A private account whose posts this viewer can't see (not following / signed out). */
  postsLocked?: boolean;
  isFollowing: boolean;
  reputation: Reputation;
  canMessage: boolean;
  messageBlockedReason: string | null;
}

export type PostType = "TEXT" | "RECITATION" | "AUDIO" | "VIDEO" | "IMAGE" | "ACHIEVEMENT" | "ANNOUNCEMENT" | "TEACHING_AD" | "COMPETITION";

export interface Post {
  id: string;
  author: UserSummary;
  type: PostType;
  content: string;
  mediaUrl: string | null;
  mediaKind: "AUDIO" | "VIDEO" | "IMAGE" | null;
  /** Several photos (2–10); mediaUrl is the first. */
  images?: string[];
  surahNumber: number | null;
  ayahFrom: number | null;
  ayahTo: number | null;
  visibility: "PUBLIC" | "FOLLOWERS" | "PRIVATE";
  evaluationEnabled: boolean;
  likeCount: number;
  commentCount: number;
  evaluationCount: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  evaluatedByMe?: boolean;
  createdAt: string;
  /** Set on COMPETITION posts. */
  competition?: Competition | null;
}

/** A Quran competition (published as a COMPETITION post). */
export interface Competition {
  id: string;
  postId: string;
  creatorId: string;
  title: string;
  description: string;
  scope: "WHOLE" | "JUZ" | "SURAHS" | "ANY";
  juz: number[];
  surahs: number[];
  mode: "ONLINE" | "IN_PERSON" | "BOTH";
  location: string | null;
  country: string | null;
  city: string | null;
  mapUrl: string | null;
  /** Only for the organizer and accepted participants, on the competition page. */
  onlineLink: string | null;
  hasOnlineLink: boolean;
  startsAt: string;
  joinDeadline: string;
  maxParticipants: number | null;
  joinPolicy: "OPEN" | "APPROVAL";
  followersOnly: boolean;
  ageMin: number | null;
  ageMax: number | null;
  requiredInfo: Array<"FULL_NAME" | "AGE" | "COUNTRY" | "CITY" | "PHONE">;
  prizes: string | null;
  reminderDays: number | null;
  status: "OPEN" | "CANCELLED" | "FINISHED";
  approvedCount: number;
  phase: "OPEN" | "FULL" | "CLOSED" | "STARTED" | "FINISHED" | "CANCELLED";
  myStatus: "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN" | "REMOVED" | null;
  followsCreator: boolean;
  winners: Array<{ rank: number; note: string | null; user: UserSummary }>;
}

export interface Comment {
  id: string;
  author: UserSummary;
  content: string;
  parentId: string | null;
  createdAt: string;
}

export interface Evaluation {
  id: string;
  evaluator: UserSummary;
  pronunciation: number;
  tajweed: number;
  makharij: number;
  fluency: number;
  memorization: number;
  overall: number;
  comment: string | null;
  isTeacherReview: boolean;
  createdAt: string;
}

export interface Page<T> {
  data: T[];
  nextCursor: string | null;
}

export interface Surah {
  number: number;
  nameAr: string;
  nameTranslit: string;
  nameEn: string;
  ayahs: number;
}

export interface Notification {
  id: string;
  type: string;
  actor: UserSummary | null;
  entityId: string | null;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface Opportunity {
  id: string;
  author: UserSummary;
  type: string;
  title: string;
  description: string;
  isFree: boolean;
  isOnline: boolean;
  country: string | null;
  city: string | null;
  language: string | null;
  ageGroup: string | null;
  contactInfo: string | null;
  startsAt: string | null;
  createdAt: string;
}

export interface Review {
  id: string;
  author: UserSummary;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  description: string | null;
  _count?: { enrollments: number };
}

export interface Enrollment {
  id: string;
  studentId: string | null;
  student?: UserSummary | null;
  teacher?: UserSummary;
  studentName: string;
  guardianName: string | null;
  guardianContact: string | null;
  groupId: string | null;
  group: Group | null;
  status: "INVITED" | "ACTIVE" | "DECLINED" | "REMOVED";
  memorizationTarget: string | null;
  privateNotes?: string | null;
  joinedAt: string | null;
  guardianUser?: UserSummary | null;
  guardianStatus?: "NONE" | "INVITED" | "LINKED" | "DECLINED";
}

export interface Lesson {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
  durationMin: number;
  recurrence: "NONE" | "WEEKLY";
  location: string | null;
  onlineUrl: string | null;
  groupId: string | null;
  group: Group | null;
  enrollmentId: string | null;
  enrollment: { id: string; studentName: string } | null;
  status: "SCHEDULED" | "DONE" | "CANCELLED";
}

export interface Assessment {
  id: string;
  type: "DAILY" | "WEEKLY" | "MONTHLY";
  date: string;
  memorization: number | null;
  recitation: number | null;
  tajweed: number | null;
  revision: number | null;
  commitment: number | null;
  comment: string | null;
}

export interface Progress {
  id: string;
  kind: "NEW" | "REVISION";
  surahNumber: number;
  ayahFrom: number;
  ayahTo: number;
  date: string;
  note: string | null;
}

export interface Certificate {
  id: string;
  refNumber: string;
  issuer?: UserSummary;
  recipientName: string;
  type: string;
  title: string;
  description: string;
  issuedAt: string;
  revoked: boolean;
}

export interface MonthlyReport {
  month: string;
  student: { id: string; name: string; group: string | null; target: string | null };
  teacher: UserSummary;
  memorization: { newAyahs: number; revisedAyahs: number; entries: Array<Progress & { surahName: string; surahNameEn: string }> };
  assessments: { count: number; averages: Record<string, number | null>; comments: Array<{ date: string; comment: string }> };
  attendance: { PRESENT: number; ABSENT: number; LATE: number; EXCUSED: number; total: number; rate: number | null };
  studentOfMonth: boolean;
  recommendations: string[];
}
