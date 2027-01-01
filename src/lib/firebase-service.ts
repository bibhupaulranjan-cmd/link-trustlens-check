import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import type { ScanReport } from "@/lib/scan/analyze";
import { auth, db } from "../../firebase";

export interface FirebaseProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface FirebaseScan {
  id: string;
  userId: string;
  url: string;
  host: string;
  score: number;
  verdict: ScanReport["verdict"];
  report: ScanReport;
  createdAt: { toDate: () => Date };
}

function profileFromData(uid: string, data: Record<string, unknown> | undefined): FirebaseProfile {
  return {
    uid,
    email: typeof data?.["email"] === "string" ? data["email"] : null,
    displayName: typeof data?.["displayName"] === "string" ? data["displayName"] : null,
    photoURL: typeof data?.["photoURL"] === "string" ? data["photoURL"] : null,
  };
}

export async function ensureUserProfile(user: User): Promise<FirebaseProfile> {
  const profileRef = doc(db, "users", user.uid);
  const existing = await getDoc(profileRef);
  const previous = existing.exists() ? existing.data() : undefined;

  await setDoc(
    profileRef,
    {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      ...(previous?.["createdAt"] ? {} : { createdAt: serverTimestamp() }),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  const saved = await getDoc(profileRef);
  return profileFromData(user.uid, saved.exists() ? saved.data() : undefined);
}

export function watchFirebaseAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function getCurrentFirebaseUser(): Promise<User | null> {
  if (auth.currentUser) return auth.currentUser;

  return new Promise((resolve) => {
    let unsubscribe = () => {};
    unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        unsubscribe();
        resolve(user);
      },
      () => {
        unsubscribe();
        resolve(null);
      },
    );
  });
}

export async function registerWithEmail(email: string, password: string, displayName: string) {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(credential.user, { displayName: displayName.trim() });
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function signInWithEmail(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function signInWithGoogle() {
  const credential = await signInWithPopup(auth, new GoogleAuthProvider());
  await ensureUserProfile(credential.user);
  return credential.user;
}

export function signOutFirebase() {
  return signOut(auth);
}

function requireCurrentOwner(uid: string) {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error("You must be signed in to access these scans.");
  }
}

export async function saveUserScan(uid: string, report: ScanReport): Promise<string> {
  requireCurrentOwner(uid);
  const scanRef = await addDoc(collection(db, "users", uid, "scans"), {
    userId: uid,
    url: report.normalized,
    host: report.host,
    score: report.score,
    verdict: report.verdict,
    report,
    createdAt: serverTimestamp(),
  });
  return scanRef.id;
}

export async function getUserScans(uid: string): Promise<FirebaseScan[]> {
  requireCurrentOwner(uid);
  const scansQuery = query(collection(db, "users", uid, "scans"), orderBy("createdAt", "desc"), limit(100));
  const snapshot = await getDocs(scansQuery);
  return snapshot.docs.map((scanDoc) => ({ id: scanDoc.id, ...scanDoc.data() }) as FirebaseScan);
}

export async function deleteUserScan(uid: string, scanId: string): Promise<void> {
  requireCurrentOwner(uid);
  await deleteDoc(doc(db, "users", uid, "scans", scanId));
}