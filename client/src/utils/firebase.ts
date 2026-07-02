import { initializeApp, getApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  writeBatch,
  getDocs,
  limit,
  query,
} from 'firebase/firestore';
import { generateMockRooms } from './mockData';

// Firebase configuration using Vite environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Check if Firebase has been configured with real values
export const isFirebaseConfigured =
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== 'your-api-key-here' &&
  firebaseConfig.projectId &&
  firebaseConfig.projectId !== 'your-project-id-here';

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// Custom prompt to select account on login
googleProvider.setCustomParameters({ prompt: 'select_account' });

// List of email addresses that will be treated as Admin
const ADMIN_EMAILS = [
  'admin@iitbhu.ac.in',
  'admin@itbhu.ac.in',
  'libraryadmin@iitbhu.ac.in',
  // You can add your personal email here for testing as an Admin
  'agarw.aditya.19@gmail.com', // Added based on App Data directory path hint
  'admin@library.com'
];

/**
 * Check if the email address belongs to the IIT BHU institute domain
 */
export const isInstituteEmail = (email: string | null): boolean => {
  if (!email) return false;
  
  if (email.endsWith('@itbhu.ac.in')) {
    return true;
  }
  
  // Allow configured admin emails even if they are not on the institute domain
  if (ADMIN_EMAILS.includes(email.toLowerCase())) {
    return true;
  }

  return false;
};

/**
 * Check if the user has Admin privileges
 */
export const isAdmin = (user: User | null): boolean => {
  if (!user || !user.email) return false;
  return ADMIN_EMAILS.includes(user.email.toLowerCase());
};

/**
 * Sign in with Google Popup
 */
export const signInWithGoogle = async () => {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured. Please update your .env.local file with your Firebase credentials.');
  }
  return signInWithPopup(auth, googleProvider);
};

/**
 * Sign out the current user
 */
export const logOut = async () => {
  return signOut(auth);
};

/**
 * Automatically seeds the Firestore 'seats' collection if it is currently empty.
 * This sets up all rooms, tables, and seats on the first run.
 */
export const initializeSeatsIfEmpty = async () => {
  if (!isFirebaseConfigured) return;

  try {
    const seatsRef = collection(db, 'seats');
    const q = query(seatsRef, limit(1));
    const querySnapshot = await getDocs(q);

    // If there are no seats in the database, seed them
    if (querySnapshot.empty) {
      console.log('Firestore seats collection is empty. Seeding initial room and seat data...');
      const mockRooms = generateMockRooms();
      const batch = writeBatch(db);

      mockRooms.forEach((room) => {
        room.tables.forEach((table) => {
          table.seats.forEach((seat) => {
            // Document ID: r{roomNumber}_t{tableId}_s{seatNumber}
            const docId = `r${seat.roomNumber}_t${seat.tableId.replace(/-/g, '_')}_s${seat.number}`;
            const docRef = doc(db, 'seats', docId);
            
            batch.set(docRef, {
              id: seat.id,
              number: seat.number,
              tableId: seat.tableId,
              tableName: table.name,
              roomNumber: seat.roomNumber,
              isOccupied: seat.isOccupied,
              occupiedAt: seat.occupiedAt || null,
              studentRollNo: null,
              studentName: null,
              studentEmail: null,
            });
          });
        });
      });

      await batch.commit();
      console.log('Successfully seeded all rooms and seats to Firestore!');
    }
  } catch (error) {
    console.error('Error seeding Firestore data:', error);
  }
};

export { auth, db };
