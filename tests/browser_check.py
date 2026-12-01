"""Local browser QA. CDN SDKs are mocked; the real repository/rendering code is exercised."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--base-url', default='http://127.0.0.1:4173')
parser.add_argument('--browser', help='Optional Chromium executable')
parser.add_argument('--axe', required=True, help='Path to axe-core 4.14.0 axe.min.js')
parser.add_argument('--out', default='/tmp/portfolio-blog-qa')
args = parser.parse_args()
BASE = args.base_url.rstrip('/')
OUT = Path(args.out)
OUT.mkdir(parents=True, exist_ok=True)

APP_SDK = '''
export function getApps(){return window.__apps ||= []}
export function initializeApp(config,name){window.__initializations=(window.__initializations||0)+1;const app={name,config};getApps().push(app);return app}
'''
FIRESTORE_SDK = '''
export const getFirestore=app=>({app});
export const collection=(db,name)=>({name});
export const where=(field,op,value)=>({kind:'where',field,op,value});
export const orderBy=(field,direction)=>({kind:'order',field,direction});
export const limit=count=>({kind:'limit',count});
export const startAfter=cursor=>({kind:'cursor',id:cursor.id});
export const query=(collection,...constraints)=>({collection,constraints});
export async function getDocsFromServer(q){
 window.__queries ||= [];window.__queries.push(q);
 if(window.__hang)return new Promise(()=>{});
 if(window.__fail)throw Object.assign(new Error('denied'),{code:'permission-denied'});
 let rows=[...(window.__fixtures||[])];
 for(const c of q.constraints.filter(c=>c.kind==='where'))rows=rows.filter(row=>row[c.field]===c.value);
 if(q.constraints.some(c=>c.kind==='order'))rows.sort((a,b)=>new Date(b.publishedAt)-new Date(a.publishedAt));
 const cursor=q.constraints.find(c=>c.kind==='cursor');if(cursor)rows=rows.slice(rows.findIndex(row=>row.id===cursor.id)+1);
 const maximum=q.constraints.find(c=>c.kind==='limit');if(maximum)rows=rows.slice(0,maximum.count);
 return {docs:rows.map(row=>({id:row.id,data:()=>({...row,publishedAt:row.publishedAt?{toDate:()=>new Date(row.publishedAt)}:null,updatedAt:row.updatedAt?{toDate:()=>new Date(row.updatedAt)}:null})}))};
}
'''
FIXTURES = [
    {'id':f'post-{i}', 'title':f'Artigo de teste {i}', 'slug':f'artigo-{i}',
     'excerpt':'Resumo usado somente nos testes locais.', 'content':'## Gameplay\n\nTexto com **negrito** e `C#`.\n\n- Um sistema\n- Outro sistema',
     'category':'devlog' if i%2 else 'gameplay','tags':['Unity','C#'], 'status':'published',
     'publishedAt':f'2026-10-{i+1:02d}T12:00:00Z','language':'pt','coverImage':''} for i in range(14)
]
FIXTURES += [{'id':'draft','title':'Rascunho secreto','slug':'rascunho-secreto','status':'draft','category':'devlog','publishedAt':'2026-11-01T12:00:00Z','content':'Não deve chegar à interface.'}]
FIXTURES[0]['title'] = '<img src=x onerror=window.__xss=1>'
FIXTURES[0]['content'] += '\n\n<script>window.__xss=1</script>\n\n[Perigoso](javascript:alert%281%29)\n\n[Outro](data:text/html,x)\n\n[Seguro](https://firebase.google.com/)\n\n```cs\nif (x < 1) Run();\n```'

with sync_playwright() as p:
    launch = {'headless':True,'args':['--no-sandbox']}
    if args.browser: launch['executable_path']=args.browser
    browser=p.chromium.launch(**launch)
    findings={}
    errors=[]
    warnings=[]
    def context(fixtures=None, fail=False, hang=False, blocked=False, js=True):
        ctx=browser.new_context(viewport={'width':1440,'height':1000},reduced_motion='reduce',java_script_enabled=js)
        if js:
            ctx.add_init_script('window.__fixtures='+json.dumps(fixtures if fixtures is not None else FIXTURES)+';window.__fail='+json.dumps(fail)+';window.__hang='+json.dumps(hang)+';')
            if blocked:ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}})")
            ctx.route('https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js',lambda route:route.fulfill(status=200,content_type='application/javascript',body=APP_SDK))
            ctx.route('https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js',lambda route:route.fulfill(status=200,content_type='application/javascript',body=FIRESTORE_SDK))
            ctx.route('https://www.youtube-nocookie.com/**',lambda route:route.fulfill(status=200,content_type='text/html',body='<html lang="pt-BR"><title>Vídeo de teste</title><body>Vídeo</body></html>'))
        return ctx
    def page(ctx,path):
        tab=ctx.new_page()
        tab.on('pageerror',lambda e:errors.append(str(e)))
        tab.goto(BASE+path,wait_until='networkidle')
        tab.evaluate('document.fonts.ready')
        return tab
    def audit(tab,name):
        tab.add_script_tag(path=args.axe)
        result=tab.evaluate("async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})")
        findings[name]=[{'id':v['id'],'nodes':[{'target':n['target'],'summary':n['failureSummary']} for n in v['nodes']]} for v in result['violations']]
    def responsive(tab,name):
        for width in [320,390,640,768,1024,1440]:
            tab.set_viewport_size({'width':width,'height':1000})
            tab.evaluate('window.scrollTo(0,0)')
            assert tab.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), (name,width,'overflow')
            if width in [390,1440]:
                tab.screenshot(path=str(OUT/f'{name}-{width}.png'),full_page=True)
                audit(tab,f'{name}-{width}')
    def closed(tab):tab.wait_for_function('!document.querySelector("dialog").open')

    ctx=context()
    home=page(ctx,'/')
    assert home.locator('.links a.link-card').count()==5 and home.locator('.link-card-soon').count()==1
    assert home.locator('.link-card-featured[href="https://devercore.com/"]').count()==1
    assert home.locator('#projects .project-card').count()==5
    assert home.locator('a[href="https://wa.me/5549991185457"]').count()==1
    assert home.locator('iframe, dialog').count()==0
    assert home.locator('.main-nav a[href="blog/"]').count()==1
    assert home.locator('footer').count()==0
    # On a phone the course link must be visible on the first screen.
    home.set_viewport_size({'width':390,'height':844})
    bottom=home.evaluate('document.querySelector(".links li:nth-child(5) .link-card").getBoundingClientRect().bottom')
    assert bottom<844,('first five product cards must fit on a phone screen',bottom)
    home.set_viewport_size({'width':1280,'height':900})
    for target in ['projects','work','about']:
        home.locator(f'.main-nav a[href="#{target}"]').click()
        home.wait_for_function('(id)=>document.activeElement.id===id',arg=target)
        top=home.evaluate('(id)=>document.getElementById(id).getBoundingClientRect().top',target)
        assert top>=0,(target,top)
    home.locator('[data-lang-option="en"]').click()
    assert home.locator('html').get_attribute('lang')=='en'
    assert home.locator('#work-heading').inner_text()=='Work with me'
    assert home.locator('.hub-role').inner_text()=='Game developer and teacher'
    home.reload(wait_until='networkidle')
    assert home.locator('html').get_attribute('lang')=='en'
    home.locator('[data-lang-option="pt"]').click()
    # index.html is the only source of Portuguese: after load (even with EN saved) and after EN -> PT, every text must match the file.
    mismatches=home.evaluate("""async()=>{
        const source=new DOMParser().parseFromString(await (await fetch('/index.html')).text(),'text/html');
        const clean=(t)=>t.replace(/\\s+/g,' ').trim();
        return [...source.querySelectorAll('[data-i18n]')].map((el)=>[el.dataset.i18n,clean(el.textContent)])
            .filter(([key,text])=>clean(document.querySelector(`[data-i18n="${key}"]`).textContent)!==text);
    }""")
    assert not mismatches,('Portuguese text differs from index.html',mismatches)
    home.evaluate('window.scrollTo(0,0)')
    responsive(home,'portfolio')
    assert home.locator('script[type="application/ld+json"]').count()==1

    empty=page(context([]),'/blog/')
    empty.locator('#stateTitle').filter(has_text='primeiras publicações').wait_for()
    assert empty.locator('#postsGrid').is_hidden()
    assert empty.locator('#retryPosts').is_hidden()
    responsive(empty,'blog-empty')

    listing=page(context(),'/blog/')
    listing.locator('.post-card').first.wait_for()
    assert listing.locator('.post-card').count()==12
    assert listing.locator('body').inner_text().find('Rascunho secreto')==-1
    listing.evaluate('window.__fail=true')
    listing.locator('#loadMore').click()
    listing.locator('#feedStatus').filter(has_text='Não foi possível carregar mais').wait_for(state='visible')
    assert listing.locator('.post-card').count()==12
    listing.evaluate('window.__fail=false')
    listing.locator('#loadMore').click()
    listing.wait_for_function('document.querySelectorAll(".post-card").length===14')
    assert listing.locator('#loadMore').is_hidden()
    assert listing.locator('.post-card img').count()==0
    listing.locator('#categoryFilter').focus()
    listing.select_option('#categoryFilter','devlog')
    listing.wait_for_function('document.querySelectorAll(".post-card").length===7')
    assert listing.locator('.post-category').all_inner_texts()==['Devlogs']*7
    assert listing.locator('#categoryFilter').evaluate('(el)=>el===document.activeElement')
    listing.select_option('#categoryFilter','ai')
    listing.locator('#stateTitle').filter(has_text='Nenhum artigo').wait_for()
    listing.select_option('#categoryFilter','')
    listing.locator('.post-card').first.wait_for()
    listing.locator('[data-lang-option="en"]').click()
    assert listing.locator('#posts-heading').inner_text()=='Publications'
    assert listing.locator('option[value="ai"]').inner_text()=='AI for games'
    listing.locator('[data-lang-option="pt"]').click()
    responsive(listing,'blog-list')
    queries=listing.evaluate('window.__queries')
    assert all(any(c.get('field')=='status' and c.get('value')=='published' for c in q['constraints']) for q in queries)
    assert listing.evaluate('window.__initializations')==1

    error_page=page(context(fail=True),'/blog/')
    error_page.locator('#retryPosts').wait_for(state='visible')
    assert 'Não foi possível' in error_page.locator('#stateTitle').inner_text()
    audit(error_page,'blog-error')
    error_page.evaluate('window.__fail=false')
    error_page.locator('#retryPosts').click()
    error_page.locator('.post-card').first.wait_for()

    article=page(context(),'/blog/post.html?slug=artigo-0')
    article.locator('#article').wait_for(state='visible')
    assert article.locator('#articleTitle').inner_text()=='<img src=x onerror=window.__xss=1>'
    assert article.locator('#articleContent script').count()==0
    assert article.locator('#articleContent a[href^="javascript:"]').count()==0
    assert article.locator('#articleContent a[href^="data:"]').count()==0
    assert article.locator('#articleContent pre code').inner_text()=='if (x < 1) Run();'
    assert article.evaluate('window.__xss') is None
    assert article.locator('meta[name="robots"]').get_attribute('content')=='index, follow'
    schema=json.loads(article.locator('#articleSchema').text_content())
    assert schema['@type']=='BlogPosting'
    assert schema['headline']=='<img src=x onerror=window.__xss=1>'
    responsive(article,'article')
    for suffix in ['','?slug=rascunho-secreto','?slug=missing','?slug=../x','?slug=javascript:alert(1)']:
        missing=page(context(),'/blog/post.html'+suffix)
        missing.locator('#postStateTitle').filter(has_text='Artigo não encontrado').wait_for()
        assert missing.locator('#article').is_hidden()
        assert missing.locator('meta[name="robots"]').get_attribute('content')=='noindex, follow'
        if not suffix:audit(missing,'article-not-found')
    article_error=page(context(fail=True),'/blog/post.html?slug=artigo-0')
    article_error.locator('#retryPost').wait_for(state='visible')
    audit(article_error,'article-error')

    blocked=page(context(blocked=True),'/blog/')
    blocked.locator('[data-lang-option="en"]').click()
    assert blocked.locator('html').get_attribute('lang')=='en'
    nojs=page(context(js=False),'/blog/')
    assert 'Ative o JavaScript' in nojs.locator('body').inner_text()
    nojs_home=page(context(js=False),'/')
    assert nojs_home.locator('.project-card').count()==5 and nojs_home.locator('a.link-card').count()==5

    loading=page(context(hang=True),'/blog/')
    assert loading.locator('#stateTitle').inner_text()=='Carregando publicações'
    audit(loading,'blog-loading')
    loading.clock.install()
    loading.clock.run_for(13000)
    loading.locator('#retryPosts').wait_for(state='visible')
    assert 'Não foi possível' in loading.locator('#stateTitle').inner_text()
    # A failed CDN module is caught by the page controller; retry can recover after reload.
    cdn_context=context()
    downloads=[0]
    def app_download(route):
        downloads[0]+=1
        if downloads[0]==1:route.abort()
        else:route.fulfill(status=200,content_type='application/javascript',body=APP_SDK)
    cdn_context.route('https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js',app_download)
    cdn_error=page(cdn_context,'/blog/')
    cdn_error.locator('#retryPosts').wait_for(state='visible')
    cdn_error.locator('#retryPosts').click()
    cdn_error.locator('.post-card').first.wait_for()

    unsafe_cover=dict(FIXTURES[0],coverImage='javascript:alert(1)')
    bad_cover=page(context([unsafe_cover]),'/blog/')
    bad_cover.locator('.post-card').wait_for()
    assert bad_cover.locator('.post-cover img').count()==0
    valid_cover=dict(FIXTURES[0],coverImage='/assets/images/mercado-de-bairro/banner.webp',coverAlt='Capa de teste')
    good_cover=page(context([valid_cover]),'/blog/')
    good_cover.locator('.post-cover img').wait_for()
    good_cover.locator('.post-cover img').evaluate('(image)=>image.decode()')
    assert good_cover.locator('.post-cover img').get_attribute('alt')=='Capa de teste'

    # Text-only resizing is separate from viewport reflow.
    home.add_style_tag(content='html{font-size:200%}')
    for width in [320,1280]:
        home.set_viewport_size({'width':width,'height':1000})
        assert home.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth'),('200% text',width)
    home.add_style_tag(content='html{font-size:100%}*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}')
    assert home.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth'),'text spacing'

    for route in ['/saep/','/radar/','/exame/','/hub/','/robots.txt','/sitemap.xml']:
        assert ctx.request.get(BASE+route).status==200,route
    assert not errors, errors
    report={'browser':browser.version,'axe':'4.14.0','viewports':[320,390,640,768,1024,1440], 'scenarios':['anchors','course link above the fold','PT/EN persistence','empty','list','pagination','category query','read failure and retry','published article','draft protection','invalid slug','safe Markdown/XSS','timeout','storage blocked','no JavaScript','CDN failure and reload recovery','cover URL validation','200% text','text spacing'], 'pageErrors':errors,'accessibility':findings}
    (OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False,indent=2))
    browser.close()
    assert not any(findings.values()),'Accessibility findings are listed in report.json'
