import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getMessaging } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: "AIzaSyACA199w71BCP7QeeYHIO96NCXUeCiUYbo",
  authDomain: "medication-management-ap-9d40d.firebaseapp.com",
  projectId: "medication-management-ap-9d40d",
  storageBucket: "medication-management-ap-9d40d.firebasestorage.app",
  messagingSenderId: "112930178241",
  appId: "1:112930178241:web:10f1a716b81d1bcfc10040",
  measurementId: "G-D29G85GG9Q"
};

// Firebase初期化
const app = initializeApp(firebaseConfig);

// 認証、Firestore、メッセージングの初期化
export const auth = getAuth(app);
export const db = getFirestore(app);
export const messaging = getMessaging(app);

// 開発環境でのデバッグ用（本番環境では削除）
if (process.env.NODE_ENV === 'development') {
  console.log('Firebase initialized with config:', firebaseConfig);
}

export default app;
