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
  apiKey: "AIzaSyDDM5IBPosSSDsFhcIOenZ9v9vMfw1uGYA",
  authDomain: "floor-management-7f9d2.firebaseapp.com",
  projectId: "floor-management-7f9d2",
  storageBucket: "floor-management-7f9d2.firebasestorage.app",
  messagingSenderId: "141024093965",
  appId: "1:141024093965:web:c02f16d0d6036ce9313244"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const storage = getStorage(app);
const db = getFirestore(app);
export const auth = getAuth(app);
export { storage, db, addDoc, collection, doc, setDoc, getDoc };