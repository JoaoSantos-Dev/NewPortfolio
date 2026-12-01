import { safeURL } from '../../assets/js/site.js';
import { normalizeMedia, mediaFigure, parseMedia } from './media.js';
import { renderMarkdown } from './ui.js';
const tag = (name, text) => { const node = document.createElement(name); if (text !== undefined) node.textContent = text; return node; };
const PALETTE = ['#e9eff4', '#b6c7d5', '#79c8f5', '#a3be71', '#ffb4a8'];
// Keep a small, explicit data format. No HTML from Firestore ever enters the DOM.
export function cleanDelta(input) {
    const ops = [];
    if (!Array.isArray(input?.ops) || input.ops.length > 5000) throw new Error('invalid-content');
    for (const op of input.ops) {
        let insert;
        if (typeof op.insert === 'string') insert = op.insert;
        else if (op.insert?.media) { const media = normalizeMedia(op.insert.media); if (media) insert = { media }; }
        else if (op.insert?.image || op.insert?.video) {
            const media = parseMedia(op.insert.image || op.insert.video, op.insert.image ? 'image' : 'video');
            if (media) insert = { media };
        } else if (op.insert?.divider === true) insert = { divider: true };
        if (insert === undefined || insert === '') continue;
        const a = op.attributes || {}, attributes = {};
        for (const key of ['bold', 'italic', 'underline', 'strike', 'code', 'blockquote']) if (a[key] === true) attributes[key] = true;
        if (a['code-block']) attributes['code-block'] = true;
        if ([1, 2, 3].includes(a.header)) attributes.header = a.header;
        if (['ordered', 'bullet'].includes(a.list)) attributes.list = a.list;
        if (['center', 'right', 'justify'].includes(a.align)) attributes.align = a.align;
        if (Number.isInteger(a.indent) && a.indent >= 1 && a.indent <= 5) attributes.indent = a.indent;
        if (['sub', 'super'].includes(a.script)) attributes.script = a.script;
        if (['small', 'large', 'huge'].includes(a.size)) attributes.size = a.size;
        if (a.font === 'monospace') attributes.font = a.font;
        if (PALETTE.includes(a.color?.toLowerCase())) attributes.color = a.color.toLowerCase();
        const link = safeURL(a.link); if (link) attributes.link = link;
        ops.push({ insert, ...(Object.keys(attributes).length ? { attributes } : {}) });
    }
    if (JSON.stringify(ops).length > 700000) throw new Error('content-too-large');
    if (!ops.length || typeof ops.at(-1).insert !== 'string' || !ops.at(-1).insert.endsWith('\n')) ops.push({ insert: '\n' });
    return { ops };
}
function inline(text, attributes = {}) {
    let result = document.createTextNode(text);
    for (const [key, name] of [['bold', 'strong'], ['italic', 'em'], ['underline', 'u'], ['strike', 's'], ['code', 'code']]) {
        if (attributes[key]) { const wrapper = tag(name); wrapper.append(result); result = wrapper; }
    }
    if (attributes.script) { const wrapper = tag(attributes.script === 'sub' ? 'sub' : 'sup'); wrapper.append(result); result = wrapper; }
    if (attributes.color || attributes.size || attributes.font) {
        const span = tag('span'); if (attributes.color) span.style.color = attributes.color;
        if (attributes.size) span.classList.add(`text-${attributes.size}`);
        if (attributes.font) span.classList.add('text-monospace'); span.append(result); result = span;
    }
    if (attributes.link) { const a = tag('a'); a.href = attributes.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(result); result = a; }
    return result;
}
export function renderDelta(input, target, options = {}) {
    let delta;
    try { delta = cleanDelta(input); } catch { target.replaceChildren(tag('p', options.language === 'en' ? 'This article could not be displayed.' : 'Não foi possível exibir o conteúdo deste artigo.')); return; }
    target.replaceChildren();
    let line = document.createDocumentFragment(), lineText = '', lists = [], code = null, afterEmbed = false;
    function flush(a = {}) {
        if (a['code-block']) {
            lists = [];
            if (!code) { const pre = tag('pre'); code = tag('code'); pre.append(code); target.append(pre); }
            code.append(document.createTextNode(`${lineText}\n`));
        } else {
            code = null;
            let block;
            if (a.list) {
                const depth = Math.min(a.indent || 0, lists.length);
                lists = lists.slice(0, depth + 1);
                if (!lists[depth] || lists[depth].type !== a.list) {
                    const list = tag(a.list === 'ordered' ? 'ol' : 'ul');
                    const parent = depth ? lists[depth - 1]?.node.lastElementChild : target;
                    (parent || target).append(list); lists[depth] = { type: a.list, node: list };
                }
                block = tag('li'); lists[depth].node.append(block);
            } else {
                lists = [];
                block = tag(a.header ? `h${a.header + 1}` : a.blockquote ? 'blockquote' : 'p');
                if (a.indent) block.style.marginInlineStart = `${a.indent}rem`;
                if (a.align) block.classList.add(`align-${a.align}`);
                if (!(afterEmbed && !lineText && !line.childNodes.length)) target.append(block);
            }
            if (line.childNodes.length) block.append(line); else block.append(tag('br'));
        }
        line = document.createDocumentFragment(); lineText = ''; afterEmbed = false;
    }
    for (const op of delta.ops) {
        if (typeof op.insert !== 'string') {
            if (line.childNodes.length) flush();
            lists = []; code = null;
            if (op.insert.media) { const figure = mediaFigure(op.insert.media, options); if (figure) target.append(figure); }
            if (op.insert.divider) target.append(tag('hr'));
            afterEmbed = true; continue;
        }
        const pieces = op.insert.split('\n');
        pieces.forEach((piece, index) => {
            if (piece) { line.append(inline(piece, op.attributes)); lineText += piece; }
            if (index < pieces.length - 1) flush(op.attributes);
        });
    }
    if (line.childNodes.length) flush();
}
export function renderContent(post, target) {
    if (post.contentFormat === 'delta-v1' && post.contentDelta) renderDelta(post.contentDelta, target, { language: post.language });
    else renderMarkdown(post.content || '', target);
}
export function plainText(delta) { return delta.ops.map(op => typeof op.insert === 'string' ? op.insert : op.insert.media?.caption || '').join('').trim(); }
export function legacyDelta(content) {
    // Convert the existing supported Markdown through its safe DOM renderer, never raw HTML.
    const holder = tag('div'); renderMarkdown(content || '', holder);
    for (const heading of holder.querySelectorAll('h2,h3,h4')) {
        const replacement = tag(`h${Number(heading.tagName.slice(1)) - 1}`); replacement.append(...heading.childNodes); heading.replaceWith(replacement);
    }
    return holder;
}
