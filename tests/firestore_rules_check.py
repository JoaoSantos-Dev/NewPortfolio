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
print(json.dumps({'project':project,'host':host,'rules':checks},indent=2))
