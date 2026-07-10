// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getFirestore, collection, addDoc, setDoc, doc, getDoc } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAdmuE3jEExA_bAcmL80DPaZ2W-8b9E1QU",
  authDomain: "dashboardinsights-a6b2c.firebaseapp.com",
  projectId: "dashboardinsights-a6b2c",
  storageBucket: "dashboardinsights-a6b2c.firebasestorage.app",
  messagingSenderId: "941372098964",
  appId: "1:941372098964:web:48d4cf5e62578719dca781",
  measurementId: "G-LHLZ8RBECC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const storage = getStorage(app);
const db = getFirestore(app);
export const auth = getAuth(app);
export { db, addDoc, collection, doc, setDoc, getDoc };