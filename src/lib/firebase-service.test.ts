import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "firebase/auth";
import { analyzeUrl } from "@/lib/scan/analyze";

const mocks = vi.hoisted(() => ({
  auth: { currentUser: null as { uid: string } | null },
  db: {},
  createUserWithEmailAndPassword: vi.fn(),
  GoogleAuthProvider: class GoogleAuthProvider {},
  onAuthStateChanged: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  addDoc: vi.fn(),
  collection: vi.fn((...args: unknown[]) => ({ kind: "collection", args })),
  deleteDoc: vi.fn(),
  doc: vi.fn((...args: unknown[]) => ({ kind: "document", args })),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  limit: vi.fn((count: number) => ({ kind: "limit", count })),
  orderBy: vi.fn((field: string, direction: string) => ({ kind: "orderBy", field, direction })),
  query: vi.fn((...args: unknown[]) => ({ kind: "query", args })),
  serverTimestamp: vi.fn(() => "server timestamp"),
  setDoc: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword,
  GoogleAuthProvider: mocks.GoogleAuthProvider,
  onAuthStateChanged: mocks.onAuthStateChanged,
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  signInWithPopup: mocks.signInWithPopup,
  signOut: mocks.signOut,
  updateProfile: mocks.updateProfile,
}));

vi.mock("firebase/firestore", () => ({
  addDoc: mocks.addDoc,
  collection: mocks.collection,
  deleteDoc: mocks.deleteDoc,
  doc: mocks.doc,
  getDoc: mocks.getDoc,
  getDocs: mocks.getDocs,
  limit: mocks.limit,
  orderBy: mocks.orderBy,
  query: mocks.query,
  serverTimestamp: mocks.serverTimestamp,
  setDoc: mocks.setDoc,
}));

vi.mock("../../firebase", () => ({ auth: mocks.auth, db: mocks.db }));

const { deleteUserScan, getUserScans, registerWithEmail, saveUserScan, signInWithEmail, signInWithGoogle } =
  await import("@/lib/firebase-service");

describe("Firebase account and scan operations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.currentUser = null;
    mocks.getDoc.mockResolvedValue({ exists: () => false });
    mocks.setDoc.mockResolvedValue(undefined);
  });

  it("creates a profile after email registration and supports both sign-in methods", async () => {
    const user = {
      uid: "user-a",
      email: "person@example.com",
      displayName: "Person",
      photoURL: null,
    } as User;
    mocks.createUserWithEmailAndPassword.mockResolvedValue({ user });
    mocks.updateProfile.mockResolvedValue(undefined);

    await registerWithEmail(" person@example.com ", "secure-password", "Person");

    expect(mocks.createUserWithEmailAndPassword).toHaveBeenCalledWith(
      mocks.auth,
      "person@example.com",
      "secure-password",
    );
    expect(mocks.doc).toHaveBeenCalledWith(mocks.db, "users", "user-a");
    expect(mocks.setDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ uid: "user-a", email: "person@example.com", displayName: "Person" }),
      { merge: true },
    );

    mocks.signInWithEmailAndPassword.mockResolvedValue({ user });
    await signInWithEmail("person@example.com", "secure-password");
    expect(mocks.signInWithEmailAndPassword).toHaveBeenCalledWith(
      mocks.auth,
      "person@example.com",
      "secure-password",
    );

    mocks.signInWithPopup.mockResolvedValue({ user });
    await signInWithGoogle();
    expect(mocks.signInWithPopup).toHaveBeenCalledWith(mocks.auth, expect.any(mocks.GoogleAuthProvider));
  });

  it("saves scans only for the signed-in UID under that user's scans collection", async () => {
    const report = analyzeUrl("https://example.com");
    mocks.auth.currentUser = { uid: "user-a" };
    mocks.addDoc.mockResolvedValue({ id: "scan-a" });

    await expect(saveUserScan("user-a", report)).resolves.toBe("scan-a");
    expect(mocks.collection).toHaveBeenCalledWith(mocks.db, "users", "user-a", "scans");
    expect(mocks.addDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ userId: "user-a", url: report.normalized, report }),
    );

    await expect(saveUserScan("user-b", report)).rejects.toThrow("You must be signed in");
  });

  it("reads and deletes scans only from the signed-in user's collection", async () => {
    const createdAt = { toDate: () => new Date("2026-01-01T00:00:00Z") };
    const report = analyzeUrl("https://example.com");
    mocks.auth.currentUser = { uid: "user-a" };
    mocks.getDocs.mockResolvedValue({
      docs: [{ id: "scan-a", data: () => ({ userId: "user-a", report, createdAt }) }],
    });

    const scans = await getUserScans("user-a");
    expect(scans).toEqual([{ id: "scan-a", userId: "user-a", report, createdAt }]);
    expect(mocks.collection).toHaveBeenCalledWith(mocks.db, "users", "user-a", "scans");
    expect(mocks.orderBy).toHaveBeenCalledWith("createdAt", "desc");
    expect(mocks.limit).toHaveBeenCalledWith(100);

    await deleteUserScan("user-a", "scan-a");
    expect(mocks.doc).toHaveBeenCalledWith(mocks.db, "users", "user-a", "scans", "scan-a");
    expect(mocks.deleteDoc).toHaveBeenCalledWith(expect.anything());
    await expect(getUserScans("user-b")).rejects.toThrow("You must be signed in");
    await expect(deleteUserScan("user-b", "scan-a")).rejects.toThrow("You must be signed in");
  });
});