import { app, db } from './firebase.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js';
import { doc, getDocFromServer, collection, query, where, limit, getDocsFromServer, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js';
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });
export const observeUser = callback => onAuthStateChanged(auth, callback);
export const login = () => signInWithPopup(auth, provider);
export const logout = () => signOut(auth);
export async function isAuthor(user) {
    if (!user) return false;
    const membership = await getDocFromServer(doc(db, 'blogAdmins', user.uid));
    return membership.exists() && membership.data().enabled === true;
}
export async function listPosts() {
    const snapshot = await getDocsFromServer(collection(db, 'posts'));
    return snapshot.docs.map(item => ({ id: item.id, ...item.data() })).sort((a, b) => {
        const stamp = p => (p.updatedAt || p.publishedAt)?.toMillis?.() || 0;
        return stamp(b) - stamp(a);
    });
}
const version = data => data?.updatedAt?.toMillis?.() || null;
export async function savePost({ id, data, previousVersion }) {
    const reference = id ? doc(db, 'posts', id) : doc(collection(db, 'posts'));
    // Also detect slugs in older articles created before the reservation collection existed.
    const duplicates = await getDocsFromServer(query(collection(db, 'posts'), where('slug', '==', data.slug), limit(2)));
    if (duplicates.docs.some(item => item.id !== reference.id)) throw new Error('slug-taken');
    await runTransaction(db, async transaction => {
        const existing = await transaction.get(reference);
        const current = existing.exists() ? existing.data() : null;
        if (id && !current) throw new Error('post-removed');
        if (id && version(current) !== previousVersion) throw new Error('post-conflict');
        const reservation = doc(db, 'postSlugs', data.slug);
        const reserved = await transaction.get(reservation);
        if (reserved.exists() && reserved.data().postId !== reference.id) throw new Error('slug-taken');
        const oldReservation = current?.slug && current.slug !== data.slug ? doc(db, 'postSlugs', current.slug) : null;
        const oldReserved = oldReservation ? await transaction.get(oldReservation) : null;
        transaction.set(reference, {
            ...data,
            createdAt: current?.createdAt || serverTimestamp(),
            publishedAt: data.status === 'published' ? current?.publishedAt || serverTimestamp() : current?.publishedAt || null,
            updatedAt: serverTimestamp()
        });
        transaction.set(reservation, { postId: reference.id });
        if (oldReserved?.exists() && oldReserved.data().postId === reference.id) transaction.delete(oldReservation);
    });
    // Read server timestamps and the committed version, never assume the local clock is authoritative.
    const saved = await getDocFromServer(reference);
    return { id: reference.id, ...saved.data() };
}
export async function deletePost(post) {
    await runTransaction(db, async transaction => {
        const reference = doc(db, 'posts', post.id);
        const snapshot = await transaction.get(reference);
        if (!snapshot.exists()) return;
        if (version(snapshot.data()) !== (post.previousVersion ?? version(post))) throw new Error('post-conflict');
        const reservation = doc(db, 'postSlugs', snapshot.data().slug);
        const reserved = await transaction.get(reservation);
        transaction.delete(reference);
        if (reserved.exists() && reserved.data().postId === post.id) transaction.delete(reservation);
    });
}
export const postVersion = version;
