import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp
} from "firebase/firestore";

/**
 * Paste your Firebase Web App config below to enable live cloud Firestore sync
 * for Staff Notifications & Customer Messages.
 * Until configured, the app automatically falls back to the Node.js backend store!
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ""
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let db = null;
if (isFirebaseConfigured) {
  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
  } catch (err) {
    console.warn("Firebase init skipped:", err.message);
  }
}

export async function saveMessageToFirebase(payload) {
  if (!db) return false;
  try {
    await addDoc(collection(db, "salon_messages"), {
      ...payload,
      createdAt: serverTimestamp()
    });
    return true;
  } catch {
    return false;
  }
}

export async function saveStaffNotificationToFirebase(payload) {
  if (!db) return false;
  try {
    await addDoc(collection(db, "staff_notifications"), {
      ...payload,
      read: false,
      createdAt: serverTimestamp()
    });
    return true;
  } catch {
    return false;
  }
}

export function subscribeStaffNotifications(staffId, onData) {
  if (!db) return () => {};
  try {
    const q = query(
      collection(db, "staff_notifications"),
      where("staffId", "in", [staffId, "all"]),
      orderBy("createdAt", "desc")
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          createdAt: d.data().createdAt?.toDate
            ? d.data().createdAt.toDate().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })
            : "Just now"
        }));
        onData(list);
      },
      () => {}
    );
  } catch {
    return () => {};
  }
}
