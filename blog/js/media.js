// Shared by the editor, preview and public reader. Never accepts arbitrary iframe HTML.
import { safeURL, getLanguage } from '../../assets/js/site.js';
const node = (tag, text) => { const result = document.createElement(tag); if (text) result.textContent = text; return result; };
export function parseMedia(value, preferred = '') {
    const raw = typeof value === 'string' ? value : value?.url;
    if (typeof raw !== 'string' || !/^https?:\/\//i.test(raw.trim())) return null;
    const source = safeURL(raw.trim(), { image: true });
    if (!source) return null;
    const url = new URL(source);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    let id;
    if (host === 'youtu.be') id = url.pathname.split('/')[1];
    if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) {
        id = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    }
    let media;
    if (id && /^[\w-]{11}$/.test(id)) media = { type: 'youtube', url: `https://www.youtube-nocookie.com/embed/${id}` };
    else if (['vimeo.com', 'player.vimeo.com'].includes(host)) {
        const match = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);
        if (match) {
            const target = new URL(`https://player.vimeo.com/video/${match[1]}`);
            const hash = url.searchParams.get('h') || match[2];
            if (hash && /^[a-zA-Z0-9]+$/.test(hash)) target.searchParams.set('h', hash);
            media = { type: 'vimeo', url: target.href };
        }
    } else if (/\.(mp4|webm|og[gv])$/i.test(url.pathname)) media = { type: 'video', url: source };
    if (!media && (/\.(png|jpe?g|webp|avif|gif|svg)$/i.test(url.pathname) || preferred === 'image')) {
        media = { type: /\.gif$/i.test(url.pathname) ? 'gif' : 'image', url: source };
    }
    if (!media && preferred === 'video') media = { type: 'video', url: source };
    if (!media) return null;
    media.alt = typeof value?.alt === 'string' ? value.alt.slice(0, 500) : '';
    media.caption = typeof value?.caption === 'string' ? value.caption.slice(0, 500) : '';
    return media;
}
export function normalizeMedia(value) {
    if (typeof value === 'string') return parseMedia(value);
    if (!value || typeof value !== 'object') return null;
    return parseMedia(value, ['image', 'gif'].includes(value.type) ? 'image' : value.type === 'video' ? 'video' : '');
}
export function mediaFigure(value, { language = getLanguage() } = {}) {
    const media = normalizeMedia(value);
    if (!media) return null;
    const pt = language !== 'en';
    const figure = node('figure'); figure.className = 'article-media';
    const frame = node('div'); frame.className = 'media-frame';
    function failed() {
        const message = node('p', pt ? 'Esta mídia não carregou. O endereço precisa ser público e permitir incorporação.' : 'This media could not load. Its address must be public and allow embedding.');
        const link = node('a', pt ? 'Abrir mídia original' : 'Open original media');
        link.href = media.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
        frame.replaceChildren(message, link); frame.classList.add('media-unavailable');
    }
    if (['image', 'gif'].includes(media.type)) {
        const image = node('img'); image.alt = media.alt; image.loading = 'lazy'; image.decoding = 'async';
        image.addEventListener('error', failed, { once: true });
        if (media.type === 'gif') {
            const toggle = node('button'); toggle.type = 'button'; toggle.className = 'media-toggle';
            let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const label = node('span', media.alt || (pt ? 'Animação' : 'Animation')); label.className = 'gif-placeholder';
            function update() {
                toggle.textContent = playing ? (pt ? 'Pausar GIF' : 'Pause GIF') : (pt ? 'Reproduzir GIF' : 'Play GIF');
                toggle.setAttribute('aria-pressed', String(playing));
                if (playing) { image.src = media.url; frame.replaceChildren(image); }
                else { image.removeAttribute('src'); frame.replaceChildren(label); }
            }
            toggle.addEventListener('click', () => { playing = !playing; update(); }); update();
            figure.append(frame, toggle);
        } else { image.src = media.url; frame.append(image); figure.append(frame); }
    } else if (media.type === 'video') {
        const video = node('video'); video.src = media.url; video.controls = true; video.preload = 'metadata'; video.playsInline = true;
        video.setAttribute('aria-label', media.alt || media.caption || (pt ? 'Vídeo do artigo' : 'Article video'));
        video.addEventListener('error', failed, { once: true }); frame.append(video); figure.append(frame);
    } else {
        const embed = node('iframe'); embed.src = media.url; embed.title = media.alt || media.caption || (pt ? 'Vídeo do artigo' : 'Article video');
        embed.loading = 'lazy'; embed.referrerPolicy = 'strict-origin-when-cross-origin';
        embed.allow = 'fullscreen; picture-in-picture; encrypted-media'; embed.allowFullscreen = true;
        embed.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
        frame.classList.add('media-video'); frame.append(embed); figure.append(frame);
    }
    if (media.caption) figure.append(node('figcaption', media.caption));
    return figure;
}
