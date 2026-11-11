import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js';

// Public Web SDK configuration. Permissions belong in firestore.rules, never in this object.
const firebaseConfig = {
    apiKey: 'AIzaSyAHMtBVXoFp5hFO84kVle8Bw5Odb1J6XjE',
    authDomain: 'blog-9b77e.firebaseapp.com',
    projectId: 'blog-9b77e',
    storageBucket: 'blog-9b77e.firebasestorage.app',
    messagingSenderId: '269754576198',
    appId: '1:269754576198:web:2f59da742c6b0b7cb8c947'
};
const appName = 'portfolio-blog';
export const app = getApps().find((candidate) => candidate.name === appName) || initializeApp(firebaseConfig, appName);
export const db = getFirestore(app);
export { collection, query, where, orderBy, limit, startAfter, getDocsFromServer } from 'https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js';
