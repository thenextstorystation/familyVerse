export type Role = "admin" | "member" | "viewer";
export type Visibility = "family" | "admins" | "hidden";
export type MemberStatus = "active" | "pending" | "rejected";

/** Parameters for the procedurally drawn Pixar-style character. */
export interface AvatarSpec {
  skin: number; // 0-4 skin tone index
  hairStyle: number; // 0-6
  hairColor: number; // 0-5
  glasses?: boolean;
  facialHair?: boolean;
  elder?: boolean;
  child?: boolean;
  /** bump on every "regeneration" so the character visibly changes */
  variant: number;
}

export interface FieldPrivacy {
  phone: Visibility;
  address: Visibility;
  job: Visibility;
}

export interface Member {
  id: string;
  /** Clerk user id, persisted on first successful Clerk sign-in match. */
  clerkUserId?: string;
  fullName: string;
  nickname?: string;
  gender: "male" | "female";
  birthDate: string; // ISO date
  deathDate?: string; // ISO date, set for late members
  anniversary?: string; // wedding date (shared by a couple)
  role: Role;
  status: MemberStatus;
  hometown?: string;
  address?: string;
  jobTitle?: string;
  company?: string;
  phone?: string;
  email?: string;
  bloodGroup?: string;
  bio?: string;
  privacy: FieldPrivacy;
  avatar: AvatarSpec;
  characterStatus: "ready" | "generating";
  regenerationsUsed: number;
  regenerationCap: number;
  joinedAt: string;
}

/** parent: `from` is a parent of `to`. spouse: undirected couple link. */
export type RelationshipType = "parent" | "spouse" | "adopted" | "step";

export interface Relationship {
  id: string;
  from: string;
  to: string;
  type: RelationshipType;
}

export type ReactionKind = "like" | "love" | "laugh";

export interface Comment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface Post {
  id: string;
  author: string;
  pageId?: string;
  text: string;
  createdAt: string;
  reactions: Record<ReactionKind, string[]>;
  comments: Comment[];
}

export interface FamilyPage {
  id: string;
  name: string;
  description: string;
  members: string[];
  hue: number; // cover tint
}

export type RsvpAnswer = "yes" | "no" | "maybe";

export interface Rsvp {
  answer: RsvpAnswer;
  headcount: number;
}

export interface ActivityAssignee {
  memberId: string;
  status: "invited" | "accepted" | "declined";
  reason?: string;
}

export interface ActivityTask {
  id: string;
  label: string;
  done: boolean;
}

export interface Activity {
  id: string;
  title: string;
  description: string;
  timeSlot: string;
  needed: number;
  assignees: ActivityAssignee[];
  tasks: ActivityTask[];
}

export interface ScheduleItem {
  time: string;
  title: string;
  detail?: string;
}

export interface FamilyEvent {
  id: string;
  title: string;
  description: string;
  start: string; // ISO datetime
  location: string;
  mapUrl?: string;
  hue: number; // cover tint
  isGetTogether: boolean;
  fundId?: string;
  rsvps: Record<string, Rsvp>;
  schedule: ScheduleItem[];
  activities: Activity[];
  createdBy: string;
}

export interface PollOption {
  id: string;
  label: string;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  multi: boolean;
  deadline: string; // ISO datetime
  votes: Record<string, string[]>;
  createdBy: string;
}

export type TxnKind = "contribution" | "expense" | "reversal";

export interface Fund {
  id: string;
  name: string;
  purpose: string;
  openingBalance: number;
}

export interface Txn {
  id: string;
  fundId: string;
  kind: TxnKind;
  memberId?: string; // contributor
  payee?: string; // expense payee
  amount: number; // positive; sign derived from kind
  date: string;
  mode?: "UPI" | "cash" | "bank";
  category?: string;
  note?: string;
  recordedBy: string;
  reversesTxnId?: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface AppNotification {
  id: string;
  memberId: string;
  text: string;
  href?: string;
  createdAt: string;
  read: boolean;
}

export interface Invite {
  id: string;
  code: string;
  createdBy: string;
  createdAt: string;
  usedBy?: string; // member id of the sign-up that consumed it
}

/** A member-proposed link that needs an admin's yes/no (req 16). */
export interface RelationshipRequest {
  id: string;
  from: string;
  to: string;
  type: RelationshipType;
  requestedBy: string;
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
}

export interface Album {
  id: string;
  title: string;
  description?: string;
  eventId?: string;
  hue: number;
  createdBy: string;
  createdAt: string;
}

export interface Photo {
  id: string;
  albumId: string;
  /** "seed:<scene>:<n>" renders a generated scene; anything else is a stored upload */
  file: string;
  caption?: string;
  uploadedBy: string;
  createdAt: string;
  tagged: string[];
}

export interface Db {
  members: Member[];
  relationships: Relationship[];
  relRequests: RelationshipRequest[];
  posts: Post[];
  pages: FamilyPage[];
  events: FamilyEvent[];
  polls: Poll[];
  funds: Fund[];
  txns: Txn[];
  audit: AuditEntry[];
  notifications: AppNotification[];
  invites: Invite[];
  albums: Album[];
  photos: Photo[];
}
