import { getLanguage, applyTranslations, safeURL } from '../../assets/js/site.js';
export const CATEGORIES = ['gamedev', 'devlog', 'gameplay', 'ai', 'architecture'];
export const COPY = {
    pt: {
        blogBy: 'Blog de João Ricardo', blogTitle: 'Blog | João Ricardo — Game Development', blogDescription: 'Devlogs, Unity e C#, sistemas de gameplay e experimentos no desenvolvimento de jogos de João Ricardo.',
        blogIntro: 'Bastidores do código e dos jogos.', blogLead: 'Devlogs, sistemas de gameplay e o que aprendo desenvolvendo.',
        postsHeading: 'Publicações', categoryLabel: 'Categoria', allCategories: 'Todas as categorias',
        gamedev: 'Game Development', devlog: 'Devlogs', gameplay: 'Gameplay Programming', ai: 'IA aplicada a jogos', architecture: 'Arquitetura & otimização',
        loadingTitle: 'Carregando publicações', loadingText: 'Buscando os artigos mais recentes.',
        emptyTitle: 'As primeiras publicações vêm aí.', emptyText: 'Ainda não há artigos publicados. Este espaço vai reunir devlogs, experimentos e aprendizados.',
        categoryEmptyTitle: 'Nenhum artigo nesta categoria.', categoryEmptyText: 'Explore as outras categorias ou volte em breve.',
        errorTitle: 'Não foi possível carregar as publicações.', errorText: 'Tente novamente em instantes.',
        retry: 'Tentar novamente', loadMore: 'Carregar mais', noCover: 'Artigo sem capa', readPost: 'Ler artigo',
        articleLoading: 'Carregando artigo', articleLoadingText: 'Preparando a leitura.', backBlog: 'Todas as publicações',
        notFoundTitle: 'Artigo não encontrado', notFoundText: 'Ele pode ter sido removido ou ainda não estar publicado.',
        articleErrorTitle: 'Não foi possível carregar este artigo.', articleErrorText: 'Tente novamente ou veja as outras publicações.',
        author: 'Por João Ricardo', updated: 'Atualizado em', contentPending: 'O conteúdo deste artigo ainda não foi adicionado.',
        loaded: 'Publicações carregadas.', articleLoaded: 'Artigo carregado.', moreError: 'Não foi possível carregar mais artigos. Tente novamente.',
        articleCoverLabel: 'Capa e autor da publicação', aboutPost: 'Sobre esta publicação', editorLink: 'Escrever', noScript: 'Ative o JavaScript para carregar as publicações do blog.'
    },
    en: {
        blogBy: 'João Ricardo’s blog', blogTitle: 'Blog | João Ricardo — Game Development', blogDescription: 'Devlogs, Unity and C#, gameplay systems and João Ricardo’s game development experiments.',
        blogIntro: 'Behind the code and the games.', blogLead: 'Devlogs, gameplay systems and what I learn building games.',
        postsHeading: 'Publications', categoryLabel: 'Category', allCategories: 'All categories',
        gamedev: 'Game Development', devlog: 'Devlogs', gameplay: 'Gameplay Programming', ai: 'AI for games', architecture: 'Architecture & optimization',
        loadingTitle: 'Loading publications', loadingText: 'Fetching the latest articles.',
        emptyTitle: 'The first posts are on their way.', emptyText: 'No articles have been published yet. This space will bring together devlogs, experiments and lessons learned.',
        categoryEmptyTitle: 'No articles in this category.', categoryEmptyText: 'Explore other categories or check back soon.',
        errorTitle: 'Unable to load publications.', errorText: 'Please try again shortly.',
        retry: 'Try again', loadMore: 'Load more', noCover: 'Article without a cover', readPost: 'Read article',
        articleLoading: 'Loading article', articleLoadingText: 'Preparing your reading.', backBlog: 'All publications',
        notFoundTitle: 'Article not found', notFoundText: 'It may have been removed or may not be published yet.',
        articleErrorTitle: 'Unable to load this article.', articleErrorText: 'Try again or explore the other publications.',
        author: 'By João Ricardo', updated: 'Updated on', contentPending: 'The content of this article has not been added yet.',
        loaded: 'Publications loaded.', articleLoaded: 'Article loaded.', moreError: 'Unable to load more articles. Please try again.',
        articleCoverLabel: 'Publication cover and author', aboutPost: 'About this post', editorLink: 'Write', noScript: 'Enable JavaScript to load blog publications.'
    }
};
export const copy = () => COPY[getLanguage()];
export function translateBlog() { applyTranslations(copy()); }
export function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}
export function formatDate(value, language = getLanguage()) {
    return new Intl.DateTimeFormat(language === 'pt' ? 'pt-BR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(value);
}
export function categoryLabel(category) { return copy()[category] || category; }
export function cover(post, className = 'post-cover') {
    const wrapper = element('div', className);
    const source = safeURL(post.coverImage, { image: true });
    function fallback() { wrapper.replaceChildren(element('span', 'cover-fallback', copy().noCover)); }
    if (source) {
        const image = element('img');
        image.src = source;
        image.alt = post.coverAlt || '';
        image.loading = 'lazy';
        image.width = 960;
        image.height = 540;
        image.addEventListener('error', fallback, { once: true });
        wrapper.append(image);
    } else fallback();
    return wrapper;
}
export function postCard(post) {
    const item = element('li');
    const article = element('article', 'post-card');
    article.lang = post.language === 'en' ? 'en' : 'pt-BR';
    const content = element('div', 'post-card-content');
    const metadata = element('div', 'post-meta');
    const category = element('span', 'post-category', categoryLabel(post.category));
    category.lang = getLanguage();
    const time = element('time', '', formatDate(post.publishedAt));
    time.dateTime = post.publishedAt.toISOString();
    metadata.append(category, time);
    const title = element('h3');
    const link = element('a', '', post.title);
    const url = new URL('post.html', document.baseURI);
    url.searchParams.set('slug', post.slug);
    link.href = url.href;
    title.append(link);
    const excerpt = element('p', 'post-excerpt', post.excerpt);
    const tags = element('div', 'tags');
    tags.append(...post.tags.slice(0, 4).map((tag) => element('span', '', tag)));
    content.append(metadata, title, excerpt, tags);
    article.append(cover(post), content);
    item.append(article);
    return item;
}
export async function withTimeout(operation, milliseconds = 12000) {
    let timer;
    try {
        return await Promise.race([operation, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('request-timeout')), milliseconds); })]);
    } finally { clearTimeout(timer); }
}

// Deliberately small Markdown subset. No raw HTML and no innerHTML, even for trusted authors.
function inline(text) {
    const fragment = document.createDocumentFragment();
    const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\[([^\]\n]+)\]\(([^\s)]+)\))/g;
    let cursor = 0;
    for (const match of text.matchAll(pattern)) {
        fragment.append(document.createTextNode(text.slice(cursor, match.index)));
        const token = match[0];
        if (token.startsWith('`')) fragment.append(element('code', '', token.slice(1, -1)));
        else if (token.startsWith('**')) fragment.append(element('strong', '', token.slice(2, -2)));
        else {
            const url = safeURL(match[3]);
            if (url) {
                const link = element('a', '', match[2]);
                link.href = url;
                if (new URL(url).origin !== location.origin) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
                fragment.append(link);
            } else fragment.append(document.createTextNode(token));
        }
        cursor = match.index + token.length;
    }
    fragment.append(document.createTextNode(text.slice(cursor)));
    return fragment;
}
export function renderMarkdown(source, container) {
    container.replaceChildren();
    if (!source.trim()) { container.append(element('p', 'material-note', copy().contentPending)); return; }
    const lines = source.replace(/\r\n?/g, '\n').split('\n');
    let paragraph = [];
    let list = null;
    let code = null;
    let language = '';
    function flushParagraph() {
        if (!paragraph.length) return;
        const p = element('p'); p.append(inline(paragraph.join(' '))); container.append(p); paragraph = [];
    }
    function flushCode() {
        const pre = element('pre');
        const node = element('code', '', code.join('\n'));
        if (language) node.dataset.language = language;
        pre.append(node); container.append(pre); code = null;
    }
    for (const line of lines) {
        if (/^\s*```/.test(line)) {
            flushParagraph(); list = null;
            if (code !== null) flushCode();
            else { code = []; language = line.trim().slice(3).replace(/[^a-z0-9+#-]/gi, '').slice(0, 20); }
            continue;
        }
        if (code !== null) { code.push(line); continue; }
        if (!line.trim()) { flushParagraph(); list = null; continue; }
        const heading = /^(#{1,4})\s+(.+)$/.exec(line);
        const bullet = /^\s*(?:([-*])|\d+\.)\s+(.+)$/.exec(line);
        if (heading) {
            flushParagraph(); list = null;
            const h = element(`h${Math.max(2, heading[1].length)}`); h.append(inline(heading[2])); container.append(h);
        } else if (bullet) {
            flushParagraph();
            const type = bullet[1] ? 'UL' : 'OL';
            if (!list || list.tagName !== type) { list = element(type.toLowerCase()); container.append(list); }
            const item = element('li'); item.append(inline(bullet[2])); list.append(item);
        } else if (line.startsWith('> ')) {
            flushParagraph(); list = null;
            const quote = element('blockquote'); quote.append(inline(line.slice(2))); container.append(quote);
        } else { list = null; paragraph.push(line.trim()); }
    }
    if (code !== null) flushCode();
    flushParagraph();
}
