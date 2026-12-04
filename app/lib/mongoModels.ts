import { Collection, ObjectId } from "mongodb";
import { getDb } from "./mongodb";
import { UserRole } from "./auth";

export interface LoginHistoryEntry {
  timestamp: Date;
  userAgent: string;
  ip: string;
}

export interface BillingEntry {
  id: string;
  plan: string;
  amountInr: number;
  date: Date;
  status: "paid";
}

export interface UserDocument {
  _id?: ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  plan?: "starter" | "pro" | "team";
  monthlyCharsUsed?: number;
  usageResetDate?: Date;
  subscriptionId?: string;
  billingHistory?: BillingEntry[];
  avatarUrl?: string;
  loginHistory?: LoginHistoryEntry[];
  createdAt: Date;
  updatedAt?: Date;
}

export interface UserProjectDocument {
  _id?: ObjectId;
  userId: string;
  fileName: string;
  sourceLang: string;
  targetLang: string;
  sourceData: unknown;
  translatedData: unknown;
  completionPercent: number;
  totalStrings: number;
  createdAt: Date;
}

export async function getUsersCollection(): Promise<Collection<UserDocument>> {
  const db = await getDb();
  const col = db.collection<UserDocument>("users");
  await col.createIndex({ email: 1 }, { unique: true });
  return col;
}

export async function getUserProjectsCollection(): Promise<Collection<UserProjectDocument>> {
  const db = await getDb();
  const col = db.collection<UserProjectDocument>("user_projects");
  await col.createIndex({ userId: 1, createdAt: -1 });
  return col;
}
