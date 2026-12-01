"""Exercise the actual rules through a local Firestore emulator. Never contacts production."""
import base64
import json
import os
import time
import urllib.error
import urllib.request

host=os.environ.get('FIRESTORE_EMULATOR_HOST','')
if not host or host.split(':')[0] not in ('127.0.0.1','localhost'):
    raise SystemExit('Run with a local Firestore emulator; refusing any other host.')
project='demo-portfolio-blog'
base=f'http://{host}/v1/projects/{project}/databases/(default)/documents'

def request(method,path,body=None,token=None):
    headers={'Content-Type':'application/json'}
    if token:headers['Authorization']='Bearer '+token
    payload=None if body is None else json.dumps(body).encode()
    req=urllib.request.Request(base+path,data=payload,headers=headers,method=method)
    try:
        with urllib.request.urlopen(req,timeout=10) as response:
            raw=response.read().decode()
            return response.status,json.loads(raw) if raw else None
    except urllib.error.HTTPError as error:
        return error.code,json.loads(error.read())

def document(status):
    return {'fields':{'title':{'stringValue':'Emulator fixture'},'slug':{'stringValue':status},'status':{'stringValue':status},'category':{'stringValue':'devlog'},'publishedAt':{'timestampValue':'2026-10-01T12:00:00Z'},'content':{'stringValue':'Only for local tests.'}}}

for name,status in [('published','published'),('draft','draft')]:
    code,result=request('PATCH',f'/posts/{name}',document(status),'owner')
    assert code==200,(code,result)
assert request('PATCH','/internal/private',{'fields':{'value':{'stringValue':'private'}}},'owner')[0]==200

checks={}
def check(name,method,path,expected,body=None,token=None):
    code,result=request(method,path,body,token)
    assert code==expected,(name,code,result)
    checks[name]='passed'
    return result
check('published direct read','GET','/posts/published',200)
check('draft direct read denied','GET','/posts/draft',403)
check('other collections denied','GET','/internal/private',403)
filtered={'structuredQuery':{'from':[{'collectionId':'posts'}],'where':{'fieldFilter':{'field':{'fieldPath':'status'},'op':'EQUAL','value':{'stringValue':'published'}}}}}
result=check('published query allowed','POST',':runQuery',200,filtered)
names=[entry.get('document',{}).get('name','') for entry in result]
assert any(name.endswith('/posts/published') for name in names)
assert not any(name.endswith('/posts/draft') for name in names)
check('unfiltered query denied','POST',':runQuery',403,{'structuredQuery':{'from':[{'collectionId':'posts'}]}})
check('anonymous create denied','POST','/posts?documentId=anonymous-new',403,document('published'))
check('anonymous update denied','PATCH','/posts/published',403,document('published'))
check('anonymous delete denied','DELETE','/posts/published',403)

def encoded(value):return base64.urlsafe_b64encode(json.dumps(value).encode()).rstrip(b'=').decode()
now=int(time.time())
token=encoded({'alg':'none','typ':'JWT'})+'.'+encoded({'iss':f'https://securetoken.google.com/{project}','aud':project,'iat':now,'exp':now+3600,'auth_time':now,'sub':'test-reader','user_id':'test-reader','firebase':{'sign_in_provider':'custom','identities':{}}})+'.'
check('authenticated draft read denied','GET','/posts/draft',403,token=token)
check('authenticated create denied','POST','/posts?documentId=authenticated-new',403,document('published'),token)
check('authenticated update denied','PATCH','/posts/published',403,document('published'),token)
check('authenticated delete denied','DELETE','/posts/published',403,token=token)
# An allowlisted UID can author; an ordinary signed-in visitor cannot self-promote.
def auth_token(uid):
    return encoded({'alg':'none','typ':'JWT'})+'.'+encoded({'iss':f'https://securetoken.google.com/{project}','aud':project,'iat':now,'exp':now+3600,'auth_time':now,'sub':uid,'user_id':uid,'firebase':{'sign_in_provider':'google.com','identities':{}}})+'.'
author=auth_token('test-author')
role={'fields':{'enabled':{'booleanValue':True}}}
assert request('PATCH','/blogAdmins/test-author',role,'owner')[0]==200
check('visitor cannot self-authorize','PATCH','/blogAdmins/test-reader',403,role,token)
check('author reads own membership','GET','/blogAdmins/test-author',200,token=author)
check('visitor cannot read another membership','GET','/blogAdmins/test-author',403,token=token)
check('author cannot grant membership','PATCH','/blogAdmins/another-author',403,role,author)
check('author cannot list memberships','GET','/blogAdmins',403,token=author)
check('author can read drafts','GET','/posts/draft',200,token=author)
check('author can list posts without public filter','POST',':runQuery',200,{'structuredQuery':{'from':[{'collectionId':'posts'}]}},author)
check('author cannot read unrelated private collections','GET','/internal/private',403,token=author)

def author_document(status='draft'):
    fields={key:{'stringValue':value} for key,value in {
        'title':'Visual editor test','slug':'visual-editor-test','excerpt':'Local test only',
        'content':'Gameplay','contentFormat':'delta-v1','coverImage':'','coverAlt':'',
        'category':'devlog','language':'pt','status':status}.items()}
    fields['tags']={'arrayValue':{'values':[{'stringValue':'Unity'}]}}
    fields['contentDelta']={'mapValue':{'fields':{'ops':{'arrayValue':{'values':[{'mapValue':{'fields':{'insert':{'stringValue':'Gameplay\n'}}}}]}}}}}
    fields['createdAt']={'timestampValue':'2026-10-01T12:00:00Z'}
    fields['publishedAt']={'nullValue':None} if status=='draft' else {'timestampValue':'2026-10-01T12:00:00Z'}
    return {'fields':fields}

def commit(body,path='posts/editor-post'):
    return {'writes':[{'update':{'name':f'projects/{project}/databases/(default)/documents/{path}',**body},'updateTransforms':[{'fieldPath':'updatedAt','setToServerValue':'REQUEST_TIME'}]}]}
check('author creates visual draft','POST',':commit',200,commit(author_document()),author)
check('public cannot read visual draft','GET','/posts/editor-post',403)
check('author publishes rich article','POST',':commit',200,commit(author_document('published')),author)
check('public reads published rich article','GET','/posts/editor-post',200)
invalid=author_document('published');invalid['fields']['publishedAt']={'nullValue':None}
check('published timestamp required','POST',':commit',403,commit(invalid),author)
invalid=author_document();invalid['fields']['slug']={'stringValue':'Bad Slug!'}
check('invalid slug denied','POST',':commit',403,commit(invalid),author)
invalid=author_document();invalid['fields']['contentDelta']={'stringValue':'<script>not a document</script>'}
check('invalid content type denied','POST',':commit',403,commit(invalid),author)
invalid=author_document();invalid['fields']['privateSecret']={'stringValue':'must not be public'}
check('unexpected fields denied','POST',':commit',403,commit(invalid),author)
check('visitor cannot use author write format','POST',':commit',403,commit(author_document(),'posts/visitor-post'),token)
reservation={'fields':{'postId':{'stringValue':'editor-post'}}}
check('author reserves slug','PATCH','/postSlugs/visual-editor-test',200,reservation,author)
check('visitor cannot reserve slug','PATCH','/postSlugs/visitor',403,reservation,token)
check('public cannot read slug registry','GET','/postSlugs/visual-editor-test',403)
check('author unpublishes article','POST',':commit',200,commit(author_document()),author)
check('unpublished article no longer public','GET','/posts/editor-post',403)
check('author deletes article','DELETE','/posts/editor-post',200,token=author)
assert request('PATCH','/blogAdmins/test-author',{'fields':{'enabled':{'booleanValue':False}}},'owner')[0]==200
check('revoked author cannot read draft','GET','/posts/draft',403,token=author)
check('revoked author cannot write','POST',':commit',403,commit(author_document()),author)
print(json.dumps({'project':project,'host':host,'rules':checks},indent=2))
