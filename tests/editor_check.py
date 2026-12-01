"""Visual editor integration QA with local SDK doubles; production Firebase is never contacted."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--base-url',default='http://127.0.0.1:4173')
parser.add_argument('--browser')
parser.add_argument('--axe',required=True)
parser.add_argument('--out',default='/tmp/portfolio-editor-qa')
args=parser.parse_args()
BASE=args.base_url.rstrip('/')
OUT=Path(args.out); OUT.mkdir(parents=True,exist_ok=True)
APP="""export const getApps=()=>window.__apps||=[];export function initializeApp(config,name){const app={name};getApps().push(app);return app;}"""
AUTH="""
export const getAuth=app=>({app});
export class GoogleAuthProvider{setCustomParameters(){}}
const listeners=[];
export function onAuthStateChanged(auth,callback){listeners.push(callback);queueMicrotask(()=>callback(window.__user||null));return ()=>{}}
export async function signInWithPopup(){window.__user={uid:'owner-uid',email:'owner@example.test'};for(const cb of listeners)await cb(window.__user);return {user:window.__user}}
export async function signOut(){window.__user=null;for(const cb of listeners)await cb(null)}
"""
FIRESTORE="""
export const getFirestore=app=>({app});
export const collection=(db,name)=>({path:name});
export function doc(parent,...parts){const path=parts.length?(parent.path?parent.path+'/':'')+parts.join('/'):parent.path+'/new-'+(++window.__serial);return {path,id:path.split('/').at(-1)}}
export const where=(field,op,value)=>({kind:'where',field,value});
export const query=(collection,...constraints)=>({collection,constraints});
export const orderBy=(field,direction)=>({kind:'order',field,direction});
export const limit=count=>({kind:'limit',count});
export const startAfter=cursor=>({kind:'cursor',id:cursor.id});
export const serverTimestamp=()=>({__server:true});
const stamp=value=>({toMillis:()=>new Date(value).getTime(),toDate:()=>new Date(value)});
function snapshot(id,data){return {id,exists:()=>!!data,data:()=>{if(!data)return;const copy=structuredClone(data);for(const key of ['createdAt','publishedAt','updatedAt'])if(copy[key])copy[key]=stamp(copy[key]);return copy}}}
export async function getDocFromServer(ref){
 if(ref.path.startsWith('blogAdmins/'))return snapshot(ref.path.split('/')[1],window.__isAuthor?{enabled:true}:null);
 const id=ref.path.split('/')[1];
 return snapshot(id,ref.path.startsWith('postSlugs/')?window.__slugs[id]:window.__db.find(post=>post.id===id));
}
export async function getDocsFromServer(q){
 if(window.__readFail)throw new Error('network');
 let rows=[...window.__db];
 for(const c of q.constraints||[]){if(c.kind==='where')rows=rows.filter(row=>row[c.field]===c.value);if(c.kind==='order')rows.sort((a,b)=>new Date(b[c.field])-new Date(a[c.field]));if(c.kind==='limit')rows=rows.slice(0,c.count)}
 return {docs:rows.map(row=>snapshot(row.id,row))};
}
export async function runTransaction(db,fn){
 if(window.__writeFail)throw new Error('network');
 const actions=[];await fn({get:getDocFromServer,set:(ref,data)=>actions.push({ref,data}),delete:ref=>actions.push({ref,remove:true})});
 const now=new Date(Date.now()+(++window.__serial)*1000).toISOString();
 for(const {ref,data,remove} of actions){const [collection,id]=ref.path.split('/');let value;
 if(!remove){value={};for(const [key,item]of Object.entries(data)){value[key]=item?.__server?now:typeof item?.toMillis==='function'?new Date(item.toMillis()).toISOString():item}}
 if(collection==='posts'){window.__db=window.__db.filter(post=>post.id!==id);if(!remove)window.__db.push({id,...value})}
 else if(collection==='postSlugs'){if(remove)delete window.__slugs[id];else window.__slugs[id]=value}
 }
 localStorage.setItem('__testDatabase',JSON.stringify(window.__db));
}
"""
with sync_playwright() as p:
    options={'headless':True,'args':['--no-sandbox']}
    if args.browser:options['executable_path']=args.browser
    browser=p.chromium.launch(**options)
    errors=[]; audits={}
    def context(author=True,signed=False,blocked=False):
        ctx=browser.new_context(viewport={'width':1440,'height':1100},reduced_motion='reduce')
        ctx.add_init_script('window.__isAuthor='+json.dumps(author)+';window.__serial=0;window.__slugs={};window.__db=[];try{window.__db=JSON.parse(localStorage.getItem("__testDatabase")||"[]")}catch{};window.__user='+('{uid:"owner-uid",email:"owner@example.test"}' if signed else 'null')+';')
        if blocked:ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}})")
        for name,body in [('app',APP),('auth',AUTH),('firestore',FIRESTORE)]:ctx.route(f'https://www.gstatic.com/firebasejs/13.2.0/firebase-{name}.js',lambda route,request,body=body:route.fulfill(status=200,content_type='application/javascript',body=body))
        ctx.route('https://media.example.test/**',lambda route:route.fulfill(status=200,content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><rect width="960" height="540" fill="#213143"/><text x="80" y="280" fill="#79c8f5" font-size="40">Gameplay / QA local</text></svg>'))
        ctx.route('https://media.example.test/gameplay.mp4',lambda route:route.fulfill(status=200,content_type='video/webm',body=Path('tests/fixtures/media-test.webm').read_bytes()))
        ctx.route('https://www.youtube-nocookie.com/**',lambda route:route.fulfill(status=200,content_type='text/html',body='<html lang="pt"><title>Vídeo de teste</title><body>Vídeo</body></html>'))
        ctx.route('https://player.vimeo.com/**',lambda route:route.fulfill(status=200,content_type='text/html',body='<html lang="pt"><title>Vídeo de teste</title><body>Vídeo</body></html>'))
        return ctx
    def page(ctx,path='/blog/editor.html'):
        tab=ctx.new_page();tab.on('pageerror',lambda error:errors.append(str(error)))
        tab.goto(BASE+path,wait_until='networkidle');tab.wait_for_function('document.fonts.status === "loaded"')
        return tab
    def audit(tab,name):
        tab.add_script_tag(path=args.axe)
        result=tab.evaluate("async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})")
        audits[name]=[{'id':v['id'],'nodes':[{'target':n['target'],'summary':n['failureSummary']}for n in v['nodes']]}for v in result['violations']]
    def paste(tab,value):
        tab.locator('.ql-editor').click()
        tab.evaluate('(text)=>{const data=new DataTransfer();data.setData("text/plain",text);document.querySelector(".ql-editor").dispatchEvent(new ClipboardEvent("paste",{clipboardData:data,bubbles:true,cancelable:true}))}',value)
    def accept(tab):tab.locator('#confirmDialog[open]').wait_for();tab.locator('#confirmAccept').click();tab.locator('#confirmDialog').wait_for(state='hidden')
    def wait_saved(tab,text):
        try:tab.wait_for_function('(text)=>document.getElementById("saveStatus").textContent.includes(text)',arg=text,timeout=7000)
        except Exception:
            print('SAVE DEBUG',tab.locator('#saveStatus').inner_text(),tab.evaluate('JSON.stringify(window.__db)'),errors,flush=True)
            raise
    ctx=context();tab=page(ctx)
    tab.locator('.ql-editor[contenteditable=true]').wait_for()
    assert tab.locator('#publishPost').is_disabled()
    audit(tab,'editor-signed-out')
    # The public renderer accepts only known formatting and safe media, with no raw HTML.
    result=tab.evaluate(r'''async()=>{
      const {renderDelta}=await import('/blog/js/content.js');const root=document.createElement('div');
      renderDelta({ops:[
        {insert:'Seção'},{insert:'\n',attributes:{header:1}},
        {insert:'Um'},{insert:'\n',attributes:{list:'ordered'}},
        {insert:'Interno'},{insert:'\n',attributes:{list:'bullet',indent:1}},
        {insert:'Outro'},{insert:'\n',attributes:{list:'ordered'}},
        {insert:'if (x < 2) Run();'},{insert:'\n',attributes:{'code-block':true}},
        {insert:'<script>window.__xss=1</script>',attributes:{link:'javascript:alert(1)',color:'url(https://evil.test)'}},
        {insert:'\n'},{insert:{media:{type:'youtube',url:'https://evil.test/embed/anything'}}},
        {insert:{media:{type:'image',url:'data:image/svg+xml,<svg onload=alert(1)>'}}},
        {insert:'Link seguro',attributes:{link:'https://firebase.google.com/'}},{insert:'\n'}
      ]},root);
      return {h2:root.querySelector('h2')?.textContent,lists:root.querySelectorAll('ol>li').length,nested:root.querySelectorAll('ol>li>ul>li').length,
        code:root.querySelector('pre code')?.textContent,scripts:root.querySelectorAll('script,img,iframe,video').length,
        links:[...root.querySelectorAll('a')].map(a=>a.href),text:root.textContent};
    }''')
    assert result['h2']=='Seção' and result['lists']==2 and result['nested']==1,result
    assert result['code']=='if (x < 2) Run();\n' and result['scripts']==0,result
    assert result['links']==['https://firebase.google.com/'],result
    assert '<script>window.__xss=1</script>' in result['text']

    tab.locator('#postTitle').fill('Combate no Mercado de Bairro')
    tab.locator('#postExcerpt').fill('Construindo sistemas de gameplay com Unity e C#.')
    tab.locator('.ql-editor').fill('Um sistema que responde ao jogador.')
    tab.locator('.ql-editor').press('Control+a');tab.locator('.ql-bold').click()
    assert tab.locator('.ql-editor strong').count()==1
    tab.locator('.ql-editor').press('Control+End');tab.locator('.ql-editor').press('Enter')
    paste(tab,'https://media.example.test/gameplay.webp')
    assert tab.locator('.editor-media img').count()==1
    assert tab.locator('.ql-editor').inner_text().count('https://media.example.test/gameplay.webp')==0
    paste(tab,'https://youtu.be/OXkWWwrN_L4')
    assert tab.locator('.editor-media iframe').count()==1
    paste(tab,'https://media.example.test/gameplay.gif')
    assert tab.locator('.media-toggle').inner_text()=='Reproduzir GIF'
    tab.locator('.media-toggle').click();assert tab.locator('.editor-media img').count()==2
    tab.locator('.media-toggle').click()
    tab.locator('#insertVideo').click();tab.locator('#mediaURL').fill('https://media.example.test/gameplay.mp4')
    tab.locator('#mediaAlt').fill('Demonstração do combate');tab.locator('#mediaCaption').fill('Teste da movimentação.')
    audit(tab,'media-dialog');tab.locator('#mediaForm button[type=submit]').click()
    assert tab.locator('.editor-media video[controls]').count()==1
    # Edit media and safely reject a script URL.
    tab.locator('.editor-media:has(img) [data-media-action=edit]').first.click();tab.locator('#mediaURL').fill('javascript:alert(1)')
    tab.locator('#mediaForm').evaluate('(form)=>form.dispatchEvent(new SubmitEvent("submit",{bubbles:true,cancelable:true}))')
    assert tab.locator('#mediaError').inner_text()
    tab.locator('#mediaURL').fill('https://media.example.test/gameplay.webp');tab.locator('#mediaAlt').fill('Gameplay de teste');tab.locator('#mediaCaption').fill('Uma interação do protótipo.');tab.locator('#mediaForm button[type=submit]').click()
    # Local binary paste is rejected instead of embedding base64 or uploading.
    tab.evaluate('''()=>{const data=new DataTransfer();data.items.add(new File(['image'],'local.png',{type:'image/png'}));document.querySelector('.ql-editor').dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))}''')
    assert 'Arquivos locais' in tab.locator('#saveStatus').inner_text()
    assert tab.locator('.editor-media').count()==4
    tab.locator('#postSettings summary').click();tab.locator('#postCover').fill('https://media.example.test/cover.webp');tab.locator('#postCoverAlt').fill('Capa de teste');tab.locator('#postTags').fill('Unity, C#, Gameplay')
    tab.locator('#previewToggle').click();assert tab.locator('#previewContent figure').count()==4
    assert tab.locator('#previewContent strong').count()==1
    audit(tab,'preview-desktop');tab.screenshot(path=str(OUT/'preview-desktop.png'),full_page=True)
    tab.locator('#previewToggle').click()
    wait_saved(tab,'Cópia salva')
    # Before any login, no article has been sent to the mock cloud.
    assert tab.evaluate('window.__db.length')==0
    with tab.expect_download() as download:tab.locator('#downloadDraft').click()
    downloaded=download.value;downloaded.save_as(str(OUT/'draft.json'))
    draft=json.loads((OUT/'draft.json').read_text());assert draft['format']=='joao-blog-draft-v1'
    assert any(isinstance(op['insert'],dict) and 'media' in op['insert']for op in draft['data']['contentDelta']['ops'])
    tab.locator('#login').click();tab.wait_for_function('!document.getElementById("publishPost").disabled')
    tab.locator('#saveDraft').click();wait_saved(tab,'Rascunho salvo no blog')
    assert tab.evaluate('window.__db[0].status')=='draft'
    assert tab.locator('#managedPosts button').count()==1
    tab.locator('#publishPost').click();audit(tab,'publish-confirmation');accept(tab);wait_saved(tab,'Publicado.')
    assert tab.evaluate('window.__db[0].status')=='published'
    assert tab.evaluate('window.__db[0].contentFormat')=='delta-v1'
    assert tab.evaluate('window.__db[0].contentDelta.ops.some(op=>op.insert?.media?.url.startsWith("data:"))') is False
    article=page(ctx,'/blog/post.html?slug=combate-no-mercado-de-bairro');article.locator('#article:not([hidden])').wait_for()
    assert article.locator('#articleContent figure').count()==4
    assert article.locator('#articleContent iframe').get_attribute('src')=='https://www.youtube-nocookie.com/embed/OXkWWwrN_L4'
    assert article.locator('#articleContent video').count()==1
    assert article.locator('#articleContent strong').count()==1
    audit(article,'rich-article-desktop')
    article.screenshot(path=str(OUT/'article-desktop.png'),full_page=True)
    for width in [320,390,640,768,1024,1440]:
        for current,name in [(tab,'editor'),(article,'article')]:
            current.set_viewport_size({'width':width,'height':1000})
            assert current.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth'),(name,width,'overflow')
            if width==390:
                current.screenshot(path=str(OUT/f'{name}-mobile.png'),full_page=True);audit(current,name+'-mobile')
    tab.set_viewport_size({'width':1440,'height':1100})
    assert tab.locator('#toolbar select').evaluate_all('(nodes)=>nodes.every(select=>select.selectedIndex>=0)')
    tab.evaluate('document.documentElement.style.fontSize="200%"')
    assert tab.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth'),'editor 200% text overflow'
    tab.evaluate('document.documentElement.style.fontSize=""')
    # Unsaved edits survive a network write failure and a reload.
    tab.locator('#postTitle').fill('Combate revisado');tab.evaluate('window.__writeFail=true')
    tab.locator('#publishPost').click();accept(tab);wait_saved(tab,'Não foi possível salvar')
    assert tab.locator('#postTitle').input_value()=='Combate revisado'
    assert tab.evaluate('window.__db[0].title')=='Combate no Mercado de Bairro'
    tab.evaluate('window.__writeFail=false');tab.locator('#publishPost').click();accept(tab);wait_saved(tab,'Publicado.')
    tab.locator('#unpublishPost').click();accept(tab);wait_saved(tab,'retirada do ar')
    assert tab.evaluate('window.__db[0].status')=='draft'
    # Slug collision and stale-version conflict are surfaced without losing content.
    tab.evaluate('window.__db.push({...window.__db[0],id:"other",slug:"outro-post"})')
    tab.locator('#postSlug').fill('outro-post');tab.locator('#saveDraft').click();wait_saved(tab,'já pertence')
    tab.locator('#postSlug').fill('combate-no-mercado-de-bairro')
    tab.evaluate('window.__db[0].updatedAt=new Date(Date.now()+999999).toISOString()')
    tab.locator('#saveDraft').click();wait_saved(tab,'outra aba')
    tab.locator('#postTitle').fill('Texto recuperável');wait_saved(tab,'Cópia salva')
    tab.on('dialog',lambda dialog:dialog.accept())
    tab.reload(wait_until='networkidle');tab.locator('#restoreLocal').click();wait_saved(tab,'Texto recuperado')
    assert tab.locator('#postTitle').input_value()=='Texto recuperável'
    tab.locator('[data-lang-option=en]').click();assert tab.locator('#previewToggle').inner_text()=='Preview'
    assert tab.locator('.ql-editor').get_attribute('aria-label').startswith('Write here')
    # Signed-in visitors cannot acquire author access merely by logging in.
    outsider=page(context(author=False,signed=True));outsider.wait_for_function('document.getElementById("authStatus").textContent.includes("não está autorizada")')
    assert outsider.locator('#publishPost').is_disabled();assert outsider.locator('#saveDraft').is_disabled();assert 'owner-uid' in outsider.locator('#authorSetup').inner_text()
    audit(outsider,'unauthorized-account')
    # Blocked storage must not prevent writing, inserting media or previewing.
    offline=page(context(blocked=True));offline.locator('#postTitle').fill('Sem storage');offline.locator('.ql-editor').fill('Texto preservado no editor.')
    wait_saved(offline,'Não foi possível guardar');offline.locator('#previewToggle').click();assert offline.locator('#previewContent').inner_text().strip()=='Texto preservado no editor.'
    # Reopening an existing publication and deleting it uses the actual author repository.
    owner=page(ctx);owner.locator('#login').click();owner.wait_for_function('!document.getElementById("refreshPosts").disabled')
    owner.locator('#managedPosts button').filter(has_text='Combate revisado').first.click()
    assert owner.locator('#postTitle').input_value()=='Combate revisado'
    owner.locator('#deletePost').click();accept(owner);wait_saved(owner,'Publication deleted')
    assert owner.locator('#postTitle').input_value()==''
    assert owner.locator('#postTitle').evaluate('(el)=>el===document.activeElement')
    assert not errors,errors
    report={'javascriptErrors':errors,'accessibility':audits}
    (OUT/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
    assert all(not findings for findings in audits.values()),report
    print(json.dumps({'passed':True,'auditedStates':len(audits),'artifacts':str(OUT)},ensure_ascii=False))
    browser.close()
