// lib/firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { getFirestore } from "firebase/firestore";


const firebaseConfig = {
  apiKey: "AIzaSyBOr8iNWo1IMd_63D7PjHvgrqr9Sb2wKog",
  authDomain: "tallermotosapp-51ce2.firebaseapp.com",
  projectId: "tallermotosapp-51ce2",
  storageBucket: "tallermotosapp-51ce2.firebasestorage.app",
  messagingSenderId: "G-DMQDQXXW5Y",
  appId: "1:227482043927:web:8f7978120b856e2a827e52",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
onAuthStateChanged(auth, (user) => {
  console.log('USUARIO ACTUAL:', user?.email || 'NINGUNO');
});