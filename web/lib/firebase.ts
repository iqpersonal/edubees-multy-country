import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyBKkygRusgr6Xk-SMboDPPxExpKoNOVlS4",
    authDomain: "talimi-fb960.firebaseapp.com",
    projectId: "talimi-fb960",
    storageBucket: "talimi-fb960.firebasestorage.app",
    messagingSenderId: "889206457686",
    appId: "1:889206457686:web:0a983c52cad0a5bd5242f7",
    measurementId: "G-7Z7477P791"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

let analytics;
if (typeof window !== 'undefined') {
    isSupported().then((supported) => {
        if (supported) {
            analytics = getAnalytics(app);
        }
    });
}

export { app, db, auth, analytics };
