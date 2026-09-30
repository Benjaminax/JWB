import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCwASYa46fE8TQU--h73aZiQohmJqlV1rk",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "jwb-core.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "jwb-core",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "jwb-core.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "683856349595",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:683856349595:web:bb25d71506857e0c41b93e",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-FP31JNKG2G"
};

// Initialize Firebase app safely (prevent duplicate app initialization)
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Analytics if supported in the browser environment
export const initAnalytics = async () => {
  if (typeof window !== "undefined" && await isSupported()) {
    return getAnalytics(app);
  }
  return null;
};
