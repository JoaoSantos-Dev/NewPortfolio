const STORAGE_KEY = 'joao-portfolio-language';
const COMMON = {
    pt: { skipLink: 'Ir para o conteúdo', navLabel: 'Navegação principal', navProjects: 'Projetos', navWork: 'Trabalhe comigo', navAbout: 'Sobre', navBlog: 'Blog', languageLabel: 'Selecionar idioma', socialLabel: 'Redes' },
    en: { skipLink: 'Skip to content', navLabel: 'Main navigation', navProjects: 'Projects', navWork: 'Work with me', navAbout: 'About', navBlog: 'Blog', languageLabel: 'Select language', socialLabel: 'Profiles' }
};
let language = 'pt';
try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'pt' || saved === 'en') language = saved;
} catch { /* The site remains usable with storage disabled. */ }

// Keys translated here for every page; page scripts leave them alone.
export const SHARED_KEYS = new Set(Object.keys(COMMON.pt));
export const getLanguage = () => language;
export function applyTranslations(copy, scope = document) {
    scope.querySelectorAll('[data-i18n]').forEach((element) => {
        const value = copy[element.dataset.i18n];
        if (typeof value === 'string') element.textContent = value;
    });
    for (const [attribute, dataset] of [['aria-label', 'i18nLabel'], ['alt', 'i18nAlt']]) {
        scope.querySelectorAll(`[data-${dataset === 'i18nLabel' ? 'i18n-label' : 'i18n-alt'}]`).forEach((element) => {
            if (typeof copy[element.dataset[dataset]] === 'string') element.setAttribute(attribute, copy[element.dataset[dataset]]);
        });
    }
}
export function setLanguage(next) {
    if (next !== 'pt' && next !== 'en') return;
    language = next;
    document.documentElement.lang = next === 'pt' ? 'pt-BR' : 'en';
    applyTranslations(COMMON[next]);
    document.querySelectorAll('[data-lang-option]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.langOption === next)));
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* Session-only language selection. */ }
    window.dispatchEvent(new CustomEvent('site:languagechange', { detail: next }));
}
export function onLanguageChange(callback) {
    window.addEventListener('site:languagechange', (event) => callback(event.detail));
}
export function updateMetadata({ title, description, url, image, type = 'website', noindex } = {}) {
    function meta(attribute, name, value) {
        if (value === undefined) return;
        let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
        if (!element) { element = document.createElement('meta'); element.setAttribute(attribute, name); document.head.append(element); }
        element.content = value;
    }
    if (title) { document.title = title; meta('property', 'og:title', title); meta('name', 'twitter:title', title); }
    if (description) { meta('name', 'description', description); meta('property', 'og:description', description); meta('name', 'twitter:description', description); }
    if (url) {
        let canonical = document.head.querySelector('link[rel="canonical"]');
        if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
        canonical.href = url;
        meta('property', 'og:url', url);
    }
    if (image) { meta('property', 'og:image', image); meta('name', 'twitter:image', image); }
    meta('property', 'og:type', type);
    if (typeof noindex === 'boolean') meta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow');
}
export function safeURL(value, { image = false, base = document.baseURI } = {}) {
    if (typeof value !== 'string' || !value.trim() || value.length > 4096) return null;
    try {
        const url = new URL(value.trim(), base);
        const allowed = image ? ['http:', 'https:'] : ['http:', 'https:', 'mailto:'];
        if (!allowed.includes(url.protocol) || url.username || url.password) return null;
        return url.href;
    } catch { return null; }
}

// Header geometry, anchor focus and scrollspy live here, once for every page.
const header = document.querySelector('.site-header');
function measureHeader() {
    if (header) document.documentElement.style.setProperty('--header-height', `${Math.ceil(header.getBoundingClientRect().height)}px`);
}
if (header && 'ResizeObserver' in window) new ResizeObserver(measureHeader).observe(header);
measureHeader();
const navLinks = [...document.querySelectorAll('[data-nav-link]')];
const sections = [...document.querySelectorAll('[data-reading-section]')];
let intent = null;
let frame = null;
function updateNavigation() {
    if (!navLinks.length || !sections.length) return;
    // Nothing is highlighted above the first section (the link hub on the home page).
    let active = null;
    const line = Math.max(header?.getBoundingClientRect().bottom || 0, 0) + 120;
    for (const section of sections) if (section.getBoundingClientRect().top <= line) active = section.id;
    if (intent && window.scrollY > 8) active = intent;
    if (window.scrollY <= 8) active = null;
    navLinks.forEach((link) => {
        const selected = link.hash === `#${active}`;
        link.classList.toggle('active', selected);
        if (selected) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    });
}
function visitAnchor(hash, { focus = true, smooth = true } = {}) {
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target) return;
    measureHeader();
    intent = id;
    if (focus) {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
    }
    target.scrollIntoView({ block: 'start', behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
    updateNavigation();
}
document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const hash = link.getAttribute('href');
    if (hash.length < 2) return;
    let target;
    try { target = document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return; }
    if (!target) return;
    event.preventDefault();
    if (window.location.hash !== hash) history.pushState(null, '', hash);
    visitAnchor(hash);
});
function resumeReading() { intent = null; updateNavigation(); }
window.addEventListener('wheel', resumeReading, { passive: true });
window.addEventListener('touchmove', resumeReading, { passive: true });
window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key) && !document.querySelector('dialog[open]')) resumeReading();
});
window.addEventListener('scroll', () => {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => { updateNavigation(); frame = null; });
}, { passive: true });
window.addEventListener('resize', updateNavigation);
window.addEventListener('hashchange', () => visitAnchor(window.location.hash, { focus: false }));
window.addEventListener('popstate', () => {
    if (window.location.hash) visitAnchor(window.location.hash, { focus: false, smooth: false });
    else { intent = null; updateNavigation(); }
});
window.addEventListener('load', () => {
    if (window.location.hash) visitAnchor(window.location.hash, { focus: false, smooth: false });
});
document.querySelectorAll('[data-lang-option]').forEach((button) => button.addEventListener('click', () => setLanguage(button.dataset.langOption)));
setLanguage(language);
updateNavigation();
