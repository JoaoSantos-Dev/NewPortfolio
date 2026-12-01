import { getLanguage, onLanguageChange, safeURL } from '../../assets/js/site.js';
import { translateBlog, categoryLabel, cover, element, withTimeout } from './ui.js';
import { cleanDelta, renderDelta, plainText, legacyDelta } from './content.js';
import { parseMedia, normalizeMedia, mediaFigure } from './media.js';
import { EDITOR_COPY } from './editor-copy.js';
const $ = id => document.getElementById(id);
const t = key => EDITOR_COPY[getLanguage()][key] || key;
const Quill = window.Quill;
if (!Quill) throw new Error('The local editor library could not load.');
const BlockEmbed = Quill.import('blots/block/embed');
const Delta = Quill.import('delta');
class MediaBlot extends BlockEmbed {
    static blotName = 'media'; static tagName = 'div'; static className = 'editor-media';
    static create(value) {
        const node = super.create(); const media = normalizeMedia(value);
        node.setAttribute('contenteditable', 'false'); node.dataset.media = JSON.stringify(media);
        const figure = mediaFigure(media); if (figure) node.append(figure);
        const actions = element('div', 'editor-media-actions');
        for (const [action, key] of [['edit', 'editMedia'], ['remove', 'removeMedia']]) {
            const button = element('button', '', t(key)); button.type = 'button'; button.dataset.mediaAction = action;
            button.dataset.editorI18n = key; actions.append(button);
        }
        node.append(actions); return node;
    }
    static value(node) { try { return normalizeMedia(JSON.parse(node.dataset.media)); } catch { return null; } }
}
class DividerBlot extends BlockEmbed {
    static blotName = 'divider'; static tagName = 'hr'; static className = 'editor-divider';
    static value() { return true; }
}
Quill.register(MediaBlot); Quill.register(DividerBlot);
let range = { index: 0, length: 0 }, mediaMode = '', editingMedia = null;
const editor = new Quill('#richText', {
    theme: null,
    placeholder: t('writingPlaceholder'),
    formats: ['bold','italic','underline','strike','code','code-block','blockquote','header','list','indent','align','size','color','link','media','divider'],
    modules: { toolbar: { container: '#toolbar', handlers: { link: () => openLink() } }, history: { delay: 800, maxStack: 150, userOnly: true } }
});
editor.root.setAttribute('role', 'textbox'); editor.root.setAttribute('aria-multiline', 'true');
editor.root.setAttribute('spellcheck', 'true');
let repository = null, user = null, authorized = false, busy = false, dirty = false, hydrating = false, previewing = false;
let records = [], current = null, slugTouched = false, mutation = 0, localTimer = null, authSequence = 0;
let authView = 'signedOut', managerView = 'managerSignedOut', statusKey = '', statusError = false;
const LOCAL_KEY = 'joao-blog-editor-draft-v1', BACKUP_KEY = LOCAL_KEY + '-recovery';
const fieldIDs = ['postTitle','postExcerpt','postSlug','postCategory','postTags','postLanguage','postCover','postCoverAlt'];
let recovery = null;
try {
    const last = localStorage.getItem(LOCAL_KEY), backup = localStorage.getItem(BACKUP_KEY);
    if (!backup && last) localStorage.setItem(BACKUP_KEY, last);
    recovery = JSON.parse(backup || last || 'null');
} catch { /* Writing and explicit draft download still work with blocked storage. */ }
$('recovery').hidden = !recovery;
function message(key, error = false) { statusKey = key; statusError = error; $('saveStatus').textContent = t(key); $('saveStatus').classList.toggle('is-error', error); }
function showAuth(key) { authView = key; $('authStatus').textContent = t(key); $('authStatus').classList.toggle('is-error', ['unauthorized','authFailed','loginFailed','accessDenied','popupBlocked'].includes(key)); }
function controls() {
    for (const id of ['saveDraft','publishPost','unpublishPost','deletePost','refreshPosts']) $(id).disabled = !authorized || busy;
    for (const id of ['newPost','restoreLocal','importDraft','logout']) if ($(id)) $(id).disabled = busy;
    $('saveDraft').hidden = current?.status === 'published';
    $('publishPost').textContent = t(current?.status === 'published' ? 'update' : 'publish');
    $('unpublishPost').hidden = current?.status !== 'published';
    $('deletePost').hidden = !current?.id;
    $('viewPublished').hidden = current?.status !== 'published';
    $('viewPublished').href = current?.slug ? `post.html?slug=${encodeURIComponent(current.slug)}` : '#';
    $('postStateLabel').textContent = t(current?.status === 'published' ? 'published' : current?.id ? 'draft' : 'newDraft');
    $('previewToggle').textContent = t(previewing ? 'edit' : 'preview');
    $('previewToggle').setAttribute('aria-pressed', String(previewing));
    $('writingFields').hidden = previewing; $('preview').hidden = !previewing;
    $('login').hidden = !!user; $('logout').hidden = !user;
    $('accountName').textContent = user?.email || '';
    $('wordCount').textContent = `${editor.getText().trim().split(/\s+/).filter(Boolean).length} ${t('words')}`;
}
function translations() {
    translateBlog();
    for (const node of document.querySelectorAll('[data-editor-i18n]')) node.textContent = t(node.dataset.editorI18n);
    for (const node of document.querySelectorAll('[data-editor-label]')) { node.setAttribute('aria-label', t(node.dataset.editorLabel)); node.title = t(node.dataset.editorLabel); }
    for (const node of document.querySelectorAll('[data-editor-placeholder]')) node.placeholder = t(node.dataset.editorPlaceholder);
    editor.root.dataset.placeholder = t('writingPlaceholder'); editor.root.setAttribute('aria-label', t('writingPlaceholder'));
    $('richText').setAttribute('aria-label', t('editorTitle'));
    document.title = `${t('editorTitle')} | João Ricardo`;
    showAuth(authView); if (statusKey) message(statusKey, statusError);
    renderList(); controls(); if (previewing) preview();
    renderSetup();
}
const slugify = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0,120).replace(/-$/,'');
function snapshot() {
    return { title: $('postTitle').value.trim(), slug: $('postSlug').value.trim(), excerpt: $('postExcerpt').value.trim(),
        coverImage: $('postCover').value.trim(), coverAlt: $('postCoverAlt').value.trim(), category: $('postCategory').value,
        tags: $('postTags').value.split(',').map(tag => tag.trim()).filter(Boolean), language: $('postLanguage').value,
        contentFormat: 'delta-v1', contentDelta: cleanDelta(editor.getContents()) };
}
function persistLocal() {
    clearTimeout(localTimer);
    try {
        const draft = { format: 'joao-blog-draft-v1', savedAt: new Date().toISOString(), data: snapshot(), source: current ? { id: current.id, status: current.status, slug: current.slug, previousVersion: current.previousVersion ?? repository?.postVersion(current) ?? null } : null };
        localStorage.setItem(LOCAL_KEY, JSON.stringify(draft));
        if (dirty && !busy) message('localSaved');
    } catch { if (dirty) message('localFailed', true); }
}
function changed() {
    if (hydrating) return;
    dirty = true; mutation++; controls();
    message('unsaved'); clearTimeout(localTimer); localTimer = setTimeout(persistLocal, 600);
}
function renderList() {
    const needle = $('postSearch').value.toLocaleLowerCase(); const filter = $('postFilter').value;
    const matching = records.filter(post => (filter === 'all' || post.status === filter) && (post.title || '').toLocaleLowerCase().includes(needle));
    const list = $('managedPosts'); list.replaceChildren();
    for (const post of matching) {
        const li = element('li'), button = element('button', '', post.title || t('untitled')); button.type = 'button';
        if (post.id === current?.id) button.setAttribute('aria-current','true');
        button.append(element('small', '', t(post.status === 'published' ? 'published' : 'draft')));
        button.disabled = busy; button.addEventListener('click', () => openPost(post)); li.append(button); list.append(li);
    }
    $('managerStatus').textContent = managerView === 'ready' ? (matching.length ? `${matching.length} ${t('listReady')}` : t(records.length ? 'noMatches' : 'noPosts')) : t(managerView);
}
async function refresh() {
    if (!authorized || busy) return;
    const sequence = authSequence; managerView = 'loading'; renderList();
    try { const loaded = await withTimeout(repository.listPosts()); if (sequence !== authSequence) return; records = loaded; managerView = 'ready'; }
    catch { if (sequence !== authSequence) return; managerView = 'listFailed'; }
    renderList();
}
function confirmAction(title, text) {
    const dialog = $('confirmDialog'); $('confirmTitle').textContent = t(title); $('confirmText').textContent = t(text);
    dialog.returnValue = 'cancel'; dialog.showModal(); $('confirmCancel').focus();
    return new Promise(resolve => dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true }));
}
$('confirmCancel').addEventListener('click', () => $('confirmDialog').close('cancel'));
$('confirmAccept').addEventListener('click', () => $('confirmDialog').close('yes'));
async function canReplace() { return !dirty || await confirmAction('leaveTitle', 'leaveText'); }
function fill(data, delta, source = null) {
    hydrating = true; current = source; slugTouched = !!data.slug;
    const values = { postTitle: data.title || '', postExcerpt: data.excerpt || '', postSlug: data.slug || '', postCategory: data.category || 'gamedev', postTags: Array.isArray(data.tags) ? data.tags.join(', ') : '', postLanguage: data.language === 'en' ? 'en' : 'pt', postCover: data.coverImage || '', postCoverAlt: data.coverAlt || '' };
    for (const [id, value] of Object.entries(values)) $(id).value = value;
    editor.setContents(delta, 'silent'); editor.history.clear(); range = { index: 0, length: 0 };
    hydrating = false; dirty = false; previewing = false; mutation++; controls(); renderList();
    $('slugHint').textContent = `post.html?slug=${$('postSlug').value}`;
}
async function openPost(post) {
    if (busy || !await canReplace()) return;
    try {
        const delta = post.contentFormat === 'delta-v1' ? cleanDelta(post.contentDelta) : cleanDelta(editor.clipboard.convert({ html: legacyDelta(post.content).innerHTML }));
        fill(post, delta, { ...post, previousVersion: repository.postVersion(post) });
        message(post.contentFormat === 'delta-v1' ? 'loaded' : 'legacy');
        $('postTitle').focus();
    } catch (error) { message(error.message in EDITOR_COPY.pt ? error.message : 'invalid-content', true); }
}
async function newPost() {
    if (!await canReplace()) return;
    fill({ language: getLanguage() }, { ops: [{ insert: '\n' }] }); message('');
    try { localStorage.removeItem(LOCAL_KEY); } catch { /* Optional local cache. */ }
    $('postTitle').focus();
}
function validation(data, status) {
    if (status === 'published' && !data.title) return ['invalidTitle','postTitle'];
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug) || data.slug.length > 120) return ['invalidSlug','postSlug'];
    if (data.coverImage && (!/^https?:\/\//i.test(data.coverImage) || !safeURL(data.coverImage, { image: true }))) return ['invalidCover','postCover'];
    if (data.tags.length > 12 || data.tags.some(tag => tag.length > 64)) return ['invalidTags','postTags'];
    if (status === 'published' && !plainText(data.contentDelta) && !data.contentDelta.ops.some(op => op.insert.media)) return ['invalidContent', 'richText'];
    return null;
}
function focusField(id) { if ($(id).closest('details')) $('postSettings').open = true; if (id === 'richText') editor.focus(); else $(id).focus(); }
async function save(status, unpublishing = false) {
    if (!authorized || busy) { message('loginRequired', true); return; }
    let data;
    try { data = snapshot(); } catch (error) { message(error.message, true); return; }
    if (!data.slug) data.slug = slugify(data.title) || `rascunho-${crypto.randomUUID().slice(0,8)}`;
    $('postSlug').value = data.slug;
    const invalid = validation(data, status); if (invalid) { message(invalid[0], true); focusField(invalid[1]); return; }
    if (unpublishing) { if (!await confirmAction('unpublishTitle','unpublishText')) return; }
    else if (status === 'published' && !await confirmAction(current?.status === 'published' ? 'updateTitle' : 'publishTitle', current?.status === 'published' ? 'updateText' : 'publishText')) return;
    data.title ||= t('untitled'); data.content = plainText(data.contentDelta).slice(0,250000); data.status = status;
    const atSave = mutation;
    busy = true; message('saving'); controls(); renderList(); persistLocal();
    try {
        const saved = await repository.savePost({ id: current?.id, data, previousVersion: current?.previousVersion ?? repository.postVersion(current) });
        current = { ...saved, previousVersion: repository.postVersion(saved) };
        records = [saved, ...records.filter(post => post.id !== saved.id)];
        dirty = mutation !== atSave;
        if (!dirty) { clearTimeout(localTimer); try { localStorage.removeItem(LOCAL_KEY); } catch { /* No cache required. */ } }
        else persistLocal();
        message(dirty ? 'unsaved' : unpublishing ? 'savedUnpublished' : status === 'published' ? 'savedPublished' : 'savedDraft');
    } catch (error) { persistLocal(); message(error.message in EDITOR_COPY.pt ? error.message : error.code === 'permission-denied' ? 'accessDenied' : 'saveFailed', true); }
    finally { busy = false; controls(); renderList(); }
}
function preview() {
    try {
        const data = snapshot(); $('previewTitle').textContent = data.title || t('untitled'); $('previewExcerpt').textContent = data.excerpt;
        $('previewCategory').textContent = categoryLabel(data.category); $('preview').lang = data.language === 'en' ? 'en' : 'pt-BR';
        renderDelta(data.contentDelta, $('previewContent'), { language: data.language });
        $('previewCover').replaceChildren(...(safeURL(data.coverImage, { image:true }) ? [cover(data,'article-cover-image')] : []));
    } catch (error) { message(error.message, true); }
}
function openMedia(mode, index = null) {
    mediaMode = mode; editingMedia = index;
    let data = null;
    if (index !== null) data = editor.getContents(index, 1).ops[0]?.insert?.media;
    $('mediaURL').value = data?.url || ''; $('mediaAlt').value = data?.alt || ''; $('mediaCaption').value = data?.caption || '';
    $('mediaError').textContent = ''; $('removeMedia').hidden = index === null;
    $('mediaDialog').showModal(); $('mediaURL').focus();
}
function insertMedia(media, index = null) {
    const selection = range || { index: editor.getLength() - 1, length: 0 };
    const at = index ?? Math.min(selection.index, editor.getLength() - 1);
    editor.history.cutoff();
    const change = new Delta().retain(at).delete(index === null ? selection.length : 1).insert({ media });
    if (index === null) change.insert('\n');
    editor.updateContents(change, 'user'); editor.setSelection(Math.min(at + 2, editor.getLength() - 1), 0, 'silent'); editor.history.cutoff();
}
function openLink() {
    $('linkText').value = editor.getText(range.index, range.length); $('linkURL').value = editor.getFormat(range.index, range.length).link || '';
    $('linkError').textContent = ''; $('linkDialog').showModal(); ($('linkText').value ? $('linkURL') : $('linkText')).focus();
}
editor.on('selection-change', value => {
    if (value) range = value;
    for (const select of $('toolbar').querySelectorAll('select')) if (select.selectedIndex < 0) select.value = '';
});
editor.on('text-change', (_delta, _previous, source) => { if (source === 'user') changed(); });
for (const id of fieldIDs) $(id).addEventListener('input', () => {
    if (id === 'postSlug') slugTouched = true;
    if (id === 'postTitle' && !slugTouched) $('postSlug').value = slugify($('postTitle').value);
    $('slugHint').textContent = `post.html?slug=${$('postSlug').value}`; changed();
});
$('newPost').addEventListener('click', newPost);
$('postSearch').addEventListener('input', renderList); $('postFilter').addEventListener('change', renderList);
$('refreshPosts').addEventListener('click', refresh);
$('saveDraft').addEventListener('click', () => save('draft'));
$('publishPost').addEventListener('click', () => save('published'));
$('unpublishPost').addEventListener('click', () => save('draft', true));
$('deletePost').addEventListener('click', async () => {
    if (!authorized || busy || !current || !await confirmAction('deleteTitle','deleteText')) return;
    busy = true; $('writingFields').inert = true; editor.enable(false); controls(); renderList();
    try {
        await repository.deletePost(current); records = records.filter(post => post.id !== current.id);
        fill({}, { ops:[{insert:'\n'}] }); clearTimeout(localTimer);
        try { localStorage.removeItem(LOCAL_KEY); } catch { /* Optional cache. */ } message('deleted');
    } catch (error) { message(error.message in EDITOR_COPY.pt ? error.message : 'deletedFailed', true); }
    finally { busy = false; $('writingFields').inert = false; editor.enable(true); controls(); renderList(); if (!current) $('postTitle').focus(); }
});
$('previewToggle').addEventListener('click', () => { previewing = !previewing; if (previewing) preview(); controls(); });
$('insertImage').addEventListener('click', () => openMedia('image'));
$('insertVideo').addEventListener('click', () => openMedia('video'));
$('insertDivider').addEventListener('click', () => { const at = range.index; editor.updateContents(new Delta().retain(at).delete(range.length).insert({ divider: true }).insert('\n'), 'user'); editor.setSelection(at + 2,0); });
$('undo').addEventListener('click', () => editor.history.undo()); $('redo').addEventListener('click', () => editor.history.redo());
$('cancelMedia').addEventListener('click', () => $('mediaDialog').close());
$('mediaForm').addEventListener('submit', event => {
    event.preventDefault(); const media = parseMedia({ url: $('mediaURL').value, alt: $('mediaAlt').value, caption: $('mediaCaption').value }, mediaMode);
    if (!media) { $('mediaError').textContent = t('invalidMedia'); $('mediaURL').focus(); return; }
    insertMedia(media, editingMedia); $('mediaDialog').close(); editor.focus();
});
$('removeMedia').addEventListener('click', () => { editor.deleteText(editingMedia, 1, 'user'); $('mediaDialog').close(); editor.focus(); });
editor.root.addEventListener('click', event => {
    const button = event.target.closest('[data-media-action]'); if (!button) return;
    const blot = Quill.find(button.closest('.editor-media')); if (!blot) return;
    const at = editor.getIndex(blot);
    if (button.dataset.mediaAction === 'remove') editor.deleteText(at,1,'user');
    else { const media = MediaBlot.value(blot.domNode); openMedia(['image','gif'].includes(media?.type) ? 'image' : 'video', at); }
});
$('cancelLink').addEventListener('click', () => $('linkDialog').close());
$('linkForm').addEventListener('submit', event => {
    event.preventDefault(); const href = safeURL($('linkURL').value);
    if (!href || !/^https?:/.test(href)) { $('linkError').textContent = t('invalidLink'); return; }
    editor.updateContents(new Delta().retain(range.index).delete(range.length).insert($('linkText').value, {link: href}), 'user');
    editor.setSelection(range.index + $('linkText').value.length, 0, 'silent'); $('linkDialog').close(); editor.focus();
});
// Capture before Quill's clipboard handler. Media-only URLs become embeds; rich text stays editable.
editor.root.addEventListener('paste', event => {
    const transfer = event.clipboardData; if (!transfer) return;
    if (transfer.files.length) { event.preventDefault(); event.stopImmediatePropagation(); message('filePaste', true); return; }
    const value = transfer.getData('text/plain').trim(); const media = parseMedia(value);
    if (media) { event.preventDefault(); event.stopImmediatePropagation(); insertMedia(media); }
}, true);
editor.root.addEventListener('drop', event => {
    if (event.dataTransfer?.files.length) { event.preventDefault(); event.stopImmediatePropagation(); message('filePaste', true); }
}, true);
editor.clipboard.addMatcher('IMG', node => { const media = parseMedia({url:node.getAttribute('src'),alt:node.getAttribute('alt')},'image'); return media ? new Delta().insert({media}) : new Delta(); });
editor.clipboard.addMatcher('IFRAME', node => { const media = parseMedia(node.getAttribute('src')); return media && ['youtube','vimeo'].includes(media.type) ? new Delta().insert({media}) : new Delta(); });
editor.root.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openLink(); }
});
document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); if (authorized) save(current?.status === 'published' ? 'published' : 'draft'); else persistLocal(); }
});
function recoverData(draft) {
    if (draft?.format !== 'joao-blog-draft-v1' || typeof draft.data?.title !== 'string') throw new Error('invalid-content');
    const data = draft.data; const delta = cleanDelta(data.contentDelta);
    for (const [key,max] of [['title',180],['slug',120],['excerpt',320],['coverImage',4096],['coverAlt',250]]) if (typeof data[key] !== 'string' || data[key].length > max) throw new Error('invalid-content');
    if (!['gamedev','devlog','gameplay','ai','architecture'].includes(data.category) || !['pt','en'].includes(data.language)) throw new Error('invalid-content');
    if (!Array.isArray(data.tags) || data.tags.length > 12 || data.tags.some(tag => typeof tag !== 'string' || tag.length > 64)) throw new Error('invalid-content');
    const source = draft.source?.id && typeof draft.source.id === 'string' ? { id: draft.source.id, slug: draft.source.slug, status: draft.source.status, previousVersion: draft.source.previousVersion } : null;
    fill(data, delta, source); dirty = true; mutation++; persistLocal(); message('restored');
}
$('restoreLocal').addEventListener('click', async () => {
    if (dirty && !await confirmAction('confirmRestore','restoreText')) return;
    try { recoverData(recovery); recovery = null; localStorage.removeItem(BACKUP_KEY); $('recovery').hidden = true; }
    catch { message('recoveryInvalid', true); }
});
$('discardLocal').addEventListener('click', () => { recovery = null; $('recovery').hidden = true; try { localStorage.removeItem(BACKUP_KEY); if (!dirty) localStorage.removeItem(LOCAL_KEY); } catch { /* Optional cache. */ } });
// A portable backup is available even before Firebase has been configured.
const downloadButton = element('button','text-button',t('download')); downloadButton.id = 'downloadDraft'; downloadButton.type='button'; downloadButton.dataset.editorI18n = 'download';
const importButton = element('button','text-button',t('import')); importButton.id = 'importDraft'; importButton.type='button'; importButton.dataset.editorI18n = 'import';
const importInput = element('input'); importInput.type='file'; importInput.accept='.json,application/json'; importInput.hidden=true; importInput.setAttribute('aria-label',t('import'));
$('writingFields').append(downloadButton, importButton, importInput);
downloadButton.addEventListener('click', () => {
    try {
        const draft = { format:'joao-blog-draft-v1', data:snapshot(), source:null };
        const blob = new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob);
        const link=element('a'); link.href=url; link.download=`${slugify(draft.data.title)||'rascunho'}.json`; link.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); message('downloadReady');
    } catch (error) { message(error.message,true); }
});
importButton.addEventListener('click', () => importInput.click());
importInput.addEventListener('change', async () => {
    const file = importInput.files[0]; importInput.value='';
    if (!file || !await canReplace()) return;
    try { if(file.size>1000000)throw new Error(); const draft=JSON.parse(await file.text()); draft.source=null; recoverData(draft); }
    catch { message('importFailed',true); }
});
function renderSetup() {
    $('authorSetup').hidden = !user || authorized || authView === 'checking';
    $('authorSetup').textContent = user && !authorized ? `${t('setup')}\n${user.uid}` : '';
}
async function userChanged(next) {
    const sequence = ++authSequence; user = next; authorized = false; records = []; managerView = 'managerSignedOut'; controls(); renderList();
    if (!user) { showAuth('signedOut'); renderSetup(); return; }
    showAuth('checking'); managerView = 'checking'; renderList(); renderSetup();
    try {
        const allowed = await withTimeout(repository.isAuthor(user)); if (sequence !== authSequence) return;
        authorized = allowed; showAuth(allowed ? 'authorized' : 'unauthorized'); if (!allowed) managerView = 'unauthorized'; controls(); renderSetup(); renderList(); if (allowed) await refresh();
    } catch { if (sequence !== authSequence) return; showAuth('accessDenied'); managerView = 'listFailed'; controls(); renderList(); renderSetup(); }
}
let authLoading = null;
async function connect() {
    if (repository) return repository;
    if (!authLoading) authLoading = withTimeout(import('./author.js')).then(module => { repository = module; repository.observeUser(userChanged); return module; }).catch(error => { authLoading=null; showAuth('authFailed'); throw error; });
    return authLoading;
}
$('login').addEventListener('click', async () => {
    $('login').disabled=true;
    try { const repo=repository || await connect(); await repo.login(); }
    catch (error) { if(error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') showAuth(error.code === 'auth/popup-blocked' ? 'popupBlocked' : 'loginFailed'); }
    finally { $('login').disabled=false; }
});
$('logout').addEventListener('click', async () => { try { await repository.logout(); } catch { showAuth('authFailed'); } });
window.addEventListener('beforeunload', event => { if (dirty || busy) { if(dirty)persistLocal(); event.preventDefault(); event.returnValue=''; } });
document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) persistLocal(); });
onLanguageChange(translations); translations(); connect().catch(() => {});
