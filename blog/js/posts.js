import { db, collection, query, where, orderBy, limit, startAfter, getDocsFromServer } from './firebase.js';

export const PAGE_SIZE = 12;
export const validSlug = (slug) => typeof slug === 'string' && slug.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
function date(value) {
    try {
        const parsed = value?.toDate ? value.toDate() : new Date(value);
        return value && Number.isFinite(parsed.getTime()) ? parsed : null;
    } catch { return null; }
}
function string(value, maximum) { return typeof value === 'string' ? value.trim().slice(0, maximum) : ''; }
export function normalizePost(snapshot) {
    const data = snapshot.data();
    // Defensive validation complements (and never replaces) server-side security rules.
    if (data.status !== 'published' || !validSlug(data.slug) || !string(data.title, 180) || !date(data.publishedAt)) return null;
    return {
        id: snapshot.id,
        title: string(data.title, 180),
        slug: data.slug,
        excerpt: string(data.excerpt, 320),
        content: string(data.content, 250000),
        contentFormat: data.contentFormat === 'delta-v1' ? 'delta-v1' : 'markdown',
        contentDelta: data.contentFormat === 'delta-v1' ? data.contentDelta : null,
        coverImage: string(data.coverImage, 4096),
        coverAlt: string(data.coverAlt, 250),
        category: string(data.category, 80) || 'gamedev',
        tags: Array.isArray(data.tags) ? data.tags.filter((tag) => typeof tag === 'string').slice(0, 12).map((tag) => tag.trim().slice(0, 64)).filter(Boolean) : [],
        language: data.language === 'en' ? 'en' : 'pt',
        publishedAt: date(data.publishedAt),
        updatedAt: date(data.updatedAt)
    };
}
export async function getPublishedPosts({ category = '', cursor = null } = {}) {
    const constraints = [where('status', '==', 'published')];
    if (category) constraints.push(where('category', '==', category));
    constraints.push(orderBy('publishedAt', 'desc'));
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(PAGE_SIZE));
    const snapshot = await getDocsFromServer(query(collection(db, 'posts'), ...constraints));
    return {
        posts: snapshot.docs.map(normalizePost).filter(Boolean),
        cursor: snapshot.docs.at(-1) || null,
        hasMore: snapshot.docs.length === PAGE_SIZE
    };
}
export async function getPublishedPost(slug) {
    if (!validSlug(slug)) return null;
    const snapshot = await getDocsFromServer(query(collection(db, 'posts'), where('status', '==', 'published'), where('slug', '==', slug), limit(2)));
    if (snapshot.docs.length > 1) throw new Error('duplicate-slug');
    return snapshot.docs.length ? normalizePost(snapshot.docs[0]) : null;
}
