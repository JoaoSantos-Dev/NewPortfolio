import { renderContent } from './content.js';
import { onLanguageChange, updateMetadata, safeURL } from '../../assets/js/site.js';
import { copy, translateBlog, categoryLabel, formatDate, cover, element, withTimeout } from './ui.js';
const article = document.getElementById('article');
const statePanel = document.getElementById('postState');
const stateTitle = document.getElementById('postStateTitle');
const stateText = document.getElementById('postStateText');
const status = document.getElementById('postStatus');
const retry = document.getElementById('retryPost');
const slug = new URLSearchParams(location.search).get('slug') || '';
let post = null;
let view = 'loading';
let moduleFailed = false;
function render() {
    translateBlog();
    const t = copy();
    article.hidden = view !== 'ready';
    statePanel.hidden = view === 'ready';
    retry.hidden = view !== 'error';
    const prefix = view === 'notFound' ? 'notFound' : view === 'error' ? 'articleError' : 'articleLoading';
    stateTitle.textContent = t[`${prefix}Title`] || t.articleLoading;
    stateText.textContent = t[`${prefix}Text`] || t.articleLoadingText;
    if (view !== 'ready') {
        updateMetadata({ title: `${stateTitle.textContent} | João Ricardo`, description: stateText.textContent, noindex: true });
        return;
    }
    article.lang = post.language === 'en' ? 'en' : 'pt-BR';
    document.getElementById('articleTitle').textContent = post.title;
    document.getElementById('articleExcerpt').textContent = post.excerpt;
    document.getElementById('articleCategory').textContent = categoryLabel(post.category);
    const time = document.getElementById('articleDate');
    time.textContent = formatDate(post.publishedAt, post.language);
    time.dateTime = post.publishedAt.toISOString();
    const updated = document.getElementById('articleUpdated');
    updated.hidden = !post.updatedAt || post.updatedAt <= post.publishedAt;
    if (!updated.hidden) updated.textContent = `${post.language === 'pt' ? 'Atualizado em' : 'Updated on'} ${formatDate(post.updatedAt, post.language)}`;
    const tags = document.getElementById('articleTags');
    tags.replaceChildren(...post.tags.map((tag) => element('span', '', tag)));
    const image = document.getElementById('articleCover');
    image.hidden = !safeURL(post.coverImage, { image: true });
    image.replaceChildren(...(image.hidden ? [] : [cover(post, 'article-cover-image')]));
    renderContent(post, document.getElementById('articleContent'));
    const url = new URL('https://joaoricardo.dev/blog/post.html');
    url.searchParams.set('slug', post.slug);
    const coverURL = safeURL(post.coverImage, { image: true, base: 'https://joaoricardo.dev/blog/' });
    updateMetadata({ title: `${post.title} | João Ricardo`, description: post.excerpt || post.title, url: url.href, type: 'article', noindex: false, image: coverURL || 'https://joaoricardo.dev/assets/images/mercado-de-bairro/banner.webp' });
    let schema = document.getElementById('articleSchema');
    if (!schema) { schema = element('script'); schema.type = 'application/ld+json'; schema.id = 'articleSchema'; document.head.append(schema); }
    schema.textContent = JSON.stringify({
        '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt,
        datePublished: post.publishedAt.toISOString(), dateModified: (post.updatedAt && post.updatedAt > post.publishedAt ? post.updatedAt : post.publishedAt).toISOString(),
        author: { '@type': 'Person', name: 'João Ricardo', url: 'https://joaoricardo.dev/' },
        mainEntityOfPage: url.href, inLanguage: post.language === 'pt' ? 'pt-BR' : 'en', ...(coverURL ? { image: coverURL } : {})
    });
}
async function load() {
    const retryHadFocus = document.activeElement === retry;
    view = 'loading';
    render();
    status.textContent = copy().articleLoading;
    article.setAttribute('aria-busy', 'true');
    try {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) { view = 'notFound'; return; }
        post = await withTimeout((async () => {
            let repository;
            try { repository = await import('./posts.js'); } catch (error) { moduleFailed = true; throw error; }
            return repository.getPublishedPost(slug);
        })());
        view = post ? 'ready' : 'notFound';
    } catch (error) {
        view = 'error';
        console.warn('Article read failed:', error.code || error.message);
    } finally {
        render();
        article.setAttribute('aria-busy', 'false');
        status.textContent = view === 'ready' ? copy().articleLoaded : stateTitle.textContent;
        if (retryHadFocus) {
            const destination = view === 'ready' ? document.getElementById('articleTitle') : view === 'error' ? retry : stateTitle;
            if (destination !== retry) destination.tabIndex = -1;
            destination.focus();
        }
    }
}
retry.addEventListener('click', () => moduleFailed ? location.reload() : load());
onLanguageChange(render);
load();
