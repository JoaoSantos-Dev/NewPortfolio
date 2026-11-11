import { getLanguage, onLanguageChange, updateMetadata } from '../../assets/js/site.js';
import { copy, translateBlog, postCard, withTimeout } from './ui.js';
const grid = document.getElementById('postsGrid');
const statePanel = document.getElementById('feedState');
const stateTitle = document.getElementById('stateTitle');
const stateText = document.getElementById('stateText');
const status = document.getElementById('feedStatus');
const retry = document.getElementById('retryPosts');
const more = document.getElementById('loadMore');
const filter = document.getElementById('categoryFilter');
let posts = [];
let cursor = null;
let hasMore = false;
let view = 'loading';
let repository;
let moduleFailed = false;
let requestSequence = 0;
function renderState() {
    const t = copy();
    statePanel.hidden = view === 'ready';
    grid.hidden = view !== 'ready';
    retry.hidden = view !== 'error';
    more.hidden = view !== 'ready' || !hasMore;
    const emptyPrefix = filter.value ? 'categoryEmpty' : 'empty';
    const prefix = view === 'empty' ? emptyPrefix : view;
    stateTitle.textContent = t[`${prefix}Title`] || '';
    stateText.textContent = t[`${prefix}Text`] || '';
}
function renderLanguage() {
    translateBlog();
    updateMetadata({ title: copy().blogTitle, description: copy().blogDescription, url: 'https://joaoricardo.dev/blog/' });
    grid.replaceChildren(...posts.map(postCard));
    renderState();
    if (view === 'loading') status.textContent = copy().loadingTitle;
    else if (status.classList.contains('feed-status')) status.textContent = copy().moreError;
}
async function load(append = false) {
    const sequence = ++requestSequence;
    const previousLength = posts.length;
    const category = filter.value;
    const after = append ? cursor : null;
    const retryHadFocus = document.activeElement === retry;
    if (!append) { view = 'loading'; posts = []; cursor = null; renderState(); }
    more.disabled = true;
    grid.setAttribute('aria-busy', 'true');
    status.className = 'sr-only';
    status.textContent = copy().loadingTitle;
    try {
        const result = await withTimeout((async () => {
            if (!repository) {
                try { repository = await import('./posts.js'); }
                catch (error) { moduleFailed = true; throw error; }
            }
            return repository.getPublishedPosts({ category, cursor: after });
        })());
        if (sequence !== requestSequence) return;
        posts = append ? [...posts, ...result.posts] : result.posts;
        cursor = result.cursor;
        hasMore = result.hasMore;
        view = posts.length ? 'ready' : 'empty';
        if (append) grid.append(...result.posts.map(postCard));
        else grid.replaceChildren(...posts.map(postCard));
        renderState();
        status.textContent = view === 'ready' ? `${posts.length} ${getLanguage() === 'pt' ? 'publicações carregadas.' : 'publications loaded.'}` : stateTitle.textContent;
        if (append && result.posts.length) grid.children[previousLength]?.querySelector('h3 a')?.focus();
        if (retryHadFocus) {
            if (posts.length) grid.querySelector('h3 a')?.focus();
            else { stateTitle.tabIndex = -1; stateTitle.focus(); }
        }
    } catch (error) {
        if (sequence !== requestSequence) return;
        if (append) { status.className = 'feed-status'; status.textContent = copy().moreError; }
        else { view = 'error'; renderState(); status.textContent = copy().errorTitle; }
        if (retryHadFocus) retry.focus();
        console.warn('Blog read failed:', error.code || error.message);
    } finally {
        if (sequence === requestSequence) {
            more.disabled = false;
            grid.setAttribute('aria-busy', 'false');
        }
    }
}
filter.addEventListener('change', () => load());
retry.addEventListener('click', () => moduleFailed ? location.reload() : load());
more.addEventListener('click', () => load(true));
onLanguageChange(renderLanguage);
renderLanguage();
load();
