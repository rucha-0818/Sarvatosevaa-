// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore"; // ✅ Add this line
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyB0Oq3gxNzHc_Va-1euR5T_Jl7ca8czcCI",
  authDomain: "sarvatosevaa-46bcf.firebaseapp.com",
  projectId: "sarvatosevaa-46bcf",
  storageBucket: "sarvatosevaa-46bcf.firebasestorage.app",
  messagingSenderId: "498357101167",
  appId: "1:498357101167:web:24ed952a6e70ef6ffca39a",
  measurementId: "G-DETKPN5E2J"
};



const app = initializeApp(firebaseConfig);

// ✅ Initialize Auth and Firestore

export const db = getFirestore(app); // ✅ Export Firestore

export const auth = getAuth(app);
