"""Deployment checks: SEO, cross-page fragments, redirect targets, isolation and assets."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse,quote,unquote
import json,re,xml.etree.ElementTree as ET
R=Path(__file__).resolve().parents[1];D=R/'docs';C=json.loads((R/'site.config.json').read_text());BASE=C['baseUrl'];prefix=urlparse(BASE).path
meta=json.loads((R/('pages.json' if (R/'pages.json').exists() else 'seo.pages.json')).read_text());errors=[]
class Page(HTMLParser):
 def __init__(self,s):super().__init__();self.tags=[];self.ids=[];self.feed(s)
 def handle_endtag(self,t):
  if t=='nav':self.tags.append(('/nav',{}))
 def handle_starttag(self,t,attrs):
  a=dict(attrs);self.tags.append((t,a))
  if a.get('id'):self.ids.append(a['id'])
def check(test,message):
 if not test:errors.append(message)
files={p:Page(p.read_text()) for p in D.rglob('*.html')};titles=[];descs=[];refs=0
# Outside the shared island route, only the shop and its reference sources are allowed.
family_links={
 'https://udosignature.com/','https://coconara.udosignature.com/',BASE,
 'https://seomsonai.udosignature.com/','https://hundertwasser.udosignature.com/',
 'https://trip.udosignature.com/?lang=ko'
}
external_links={
 C['kakaoChannel']+'/chat', C['kakaoChannel']+'/friend',
 BASE,'tel:'+C['phone'],C['map'],'https://blog.naver.com/dalcomajae',
 json.loads((R/'menu.json').read_text())['source'],
 'https://m.place.naver.com/restaurant/1497457696/home',
 'https://m.place.naver.com/restaurant/1497457696/review/visitor',
 'https://www.kogl.or.kr/recommend/recommendDivView.do?division=video&recommendIdx=61461',
 'https://www.kogl.or.kr/info/licenseType1.do',
 *(day['source'] for day in C['closures'])
}
for route,m in meta.items():
 path=D/route if route.endswith('.html') else D/route/'index.html';check(path.exists(),'Missing route: '+route)
 if not path.exists():continue
 s=path.read_text();p=files[path];redirect=m.get('redirect');canonical=redirect or BASE+route
 check(len(re.findall(r'<h1(?:\s[^>]*)?>',s))==1,route+': H1')
 if not redirect:
  channel='https://pf.kakao.com/_kDUSn'
  contacts=[a for t,a in p.tags if t=='a' and a.get('href','').startswith('https://pf.kakao.com/')]
  check(all(a['href'] in (channel+'/chat',channel+'/friend') and a.get('target')=='_blank'
            and {'noopener','noreferrer'}<=set(a.get('rel','').split()) for a in contacts),route+': unexpected Kakao destination or referrer')
  for label in ('kakao-quick','kakao-chat','kakao-follow','kakao-bag'):
   check(any(label in a.get('class','').split() and a['href']==channel+('/friend' if label=='kakao-follow' else '/chat')
             for a in contacts),route+': missing '+label)
 check('{{' not in s,route+': unresolved template');check(len(p.ids)==len(set(p.ids)),route+': duplicate ID')
 titles.append(re.search(r'<title>(.*?)</title>',s).group(1))
 desc=[a['content'] for t,a in p.tags if t=='meta' and a.get('name')=='description'];check(len(desc)==1,route+': description');descs+=desc if not redirect else []
 can=[a.get('href') for t,a in p.tags if t=='link' and a.get('rel')=='canonical'];check(can==[canonical],route+': canonical')
 robots=[a.get('content','') for t,a in p.tags if t=='meta' and a.get('name')=='robots'];check(len(robots)==1 and (('noindex' in robots[0])==bool(C.get('private') or m.get('noindex') or redirect)),route+': indexing policy')
 if redirect:check('location.replace' in s and 'http-equiv="refresh"' in s,route+': redirect fallback')
 else:
  schema=re.findall(r'<script type="application/ld\+json">(.*?)</script>',s);check(bool(schema),route+': structured data')
  for payload in schema:check(json.loads(payload).get('@context')=='https://schema.org',route+': schema JSON')
 if not redirect and not m.get('noindex'):
  frames=[a for t,a in p.tags if t=='img' and a.get('data-wave')]
  check(len(frames)==1 and frames[0]['data-wave']=='/assets/udo/cafe-wave.webp',route+': shop banner missing')
  check(s.count('class="udo-panorama"')==1 and s.index('class="udo-panorama"')<s.index('<header class="mast">'),route+': banner placement')
 check('<nav id="site-nav"' in s and re.search(r'<a href="/"[^>]*>홈</a>',s),route+': local home')
 check(s.count('id="cart-count"')==1 and 'href="/shop/#basket"' in s,route+': basket link')
 check('id="shop-order" disabled' in s and '배송비 미정' in s,route+': shipping order lock')
 check('id="gift-catalog"' in s and '/assets/shop.js?v=' in s,route+': catalog missing')
 for marker in ('id="dalkom-review-form"','id="visitor-dialog"','/assets/reviews.js?v=','/assets/reviews.css?v=','https://m.place.naver.com/restaurant/1497457696/review/visitor'):
  check(s.count(marker)==int(route=='reviews/'),route+': review isolation '+marker)
 for marker in ('id="visit-verification"', '/assets/verify.css?v=', '/assets/verify.js?v='):
  check(s.count(marker)==int(route=='reservation/'),route+': visit verification isolation '+marker)
 account_fragments=['', '#basket'] + {'reservation/':['#visit-pass'], 'shop/':['#magnets']}.get(route,[])
 account_links={'https://account.udosignature.com/?returnTo='+quote((BASE if route=='404.html' else canonical)+fragment,safe='') for fragment in account_fragments}
 check({a['href'] for t,a in p.tags if t=='a' and a.get('class')=='account-link'}==account_links,route+': account links')
 history='https://account.udosignature.com/orders/?returnTo='+quote(BASE if route=='404.html' else canonical,safe='')
 check([a['href'] for t,a in p.tags if t=='a' and a.get('class')=='orders-link']==[history],route+': history link')
 account_links.add(history)
 in_route=False
 for t,a in p.tags:
  if t=='/nav':in_route=False
  if t=='nav': in_route='udo-route' in a.get('class','').split()
  if t=='img':check(bool(a.get('alt')) and bool(a.get('width')) and bool(a.get('height')),route+': image metadata')
  check(t!='iframe',route+': unexpected embedded site')
  if t=='a':
   href=a.get('href','')
   u=urlparse(href)
   if u.scheme or u.netloc:
    blog_link=route=='reviews/' and not in_route and a.get('target')=='_blank' and 'noopener' in a.get('rel','').split() and (
     re.fullmatch(r'https://blog\.naver\.com/[\w.-]+/\d+',href) or
     unquote(href)=='https://search.naver.com/search.naver?where=blog&query=우도 달콤아재&nso=so:dd,p:all,')
    check(blog_link or (route=='privacy/' and href=='https://account.udosignature.com/privacy/') or href in account_links or href in (family_links if in_route else external_links),route+': unknown external link '+href)
  if t=='video':
   film=a.get('data-film','')
   expected=route=='story/' and film=='/assets/roast.mp4'
   if route=='':
    expected=(film=='/assets/dal-sea.mp4' and 'loop' in a
              and a.get('data-portrait')=='/assets/dal-sea-vertical.mp4'
              and a.get('data-portrait-poster')=='/assets/dal-sea-vertical.jpg'
              and a.get('poster')=='/assets/dal-sea.jpg')
   if route in ('menu/','reservation/'):
    expected=film in ('/assets/price-peanut.mp4','/assets/price-hallabong.mp4','/assets/price-latte.mp4') and 'loop' in a
   if route=='visit/':
    expected=film in ('/assets/shore-deck.mp4','/assets/shore-window.mp4')
   check(expected and 'muted' in a and 'playsinline' in a and a.get('preload')=='none' and 'src' not in a,route+': invalid film')
  links=[a[k] for k in ['href','src','data-wave','data-film','data-portrait','poster','data-portrait-poster'] if a.get(k)]
  if a.get('srcset'):links += [v.strip().split()[0] for v in a['srcset'].split(',')]
  for href in links:
   u=urlparse(href)
   if u.scheme or u.netloc:continue
   refs+=1
   if not u.path:target=path
   else:
    check(u.path.startswith(prefix),route+': bad base path '+href)
    target=D/unquote(u.path.removeprefix(prefix))
    if u.path.endswith('/'):target=target/'index.html'
   check(target.is_file(),route+': broken local reference '+href)
   if u.fragment and target in files and 'http-equiv="refresh"' not in target.read_text():check(unquote(u.fragment) in files[target].ids,route+': missing anchor '+href)
 check('firebase-app' not in s and 'firebase-auth' not in s,route+': copied admin runtime')
check(len(titles)==len(set(titles)),'Duplicate page titles');check(len(descs)==len(set(descs)),'Duplicate page descriptions')
check(len(files)==len(meta),'Unexpected stale HTML files')
sm=[n.text for n in ET.parse(D/'sitemap.xml').findall('.//{*}loc')];expected=[BASE+r for r,m in meta.items() if not (m.get('noindex') or m.get('redirect') or C.get('private'))];check(sm==expected,'Sitemap exact routes')
if C.get('private'):
 check(not (D/'CNAME').exists(),'Private preview has CNAME');check('Disallow: /' in (D/'robots.txt').read_text(),'Private robots');check(not (R/'.github').exists(),'Private preview has deployment workflow')
else:check((D/'CNAME').read_text().strip()==urlparse(BASE).hostname,'Wrong deployment domain')
check(not (R/'.openai').exists(),'Unexpected Sites hosting configuration')
for f in (D/'assets').glob('*.js'):
 if f.name=='visitor-count.js':
  text=f.read_text();check('/brandVisitsV1/' in text and '/visitors/' not in text and '/ferryStatus' not in text,'Visitor write isolation')
  check('if-match' in text and 'host === HOSTS[site]' in text,'Visitor concurrency and host checks')
  continue
 body=f.read_text()
 if f.name=='reviews.js':
  # A guest may submit only a consented review to the moderation queue.
  check(body.count("method:'POST'")==1 and body.count('fetch(')==1 and
        "const endpoint = 'https://feedback.udosignature.com/dalkom/reviews';" in body and
        'await request(endpoint, {' in body and "data.status !== 'pending'" in body and
        'form.reportValidity()' in body and 'innerHTML' not in body,'Unexpected review transport')
  body=body.replace("method:'POST'",'')
 if f.name=='verify.js':
  # The staff code only travels to this one first-party voucher endpoint.
  endpoint="const endpoint = 'https://ops.udosignature.com/desk/visit-pass';"
  post=r"fetch\(endpoint,\s*\{\s*method:\s*'POST'"
  check(endpoint in body and len(re.findall(post,body))==1 and len(re.findall(r'fetch\s*\(',body))==1 and
        all(token in body for token in ["credentials:'omit'","referrerPolicy:'no-referrer'","cache:'no-store'","redirect:'error'"]) and
        not re.search(r'XMLHttpRequest|sendBeacon|WebSocket|innerHTML|localStorage|sessionStorage|document\.cookie',body),
        'Unexpected visit verification transport or persistence')
  body=re.sub(post,'',body)
 if f.name=='shop.js':
  # Sole exception for the local, quantity-only cart. It has no network permission.
  allowed='window.localStorage.setItem(storageKey, JSON.stringify(quantities))'
  check(body.count(allowed)==1 and "const storageKey = 'dalkom:souvenirs:v1';" in body,'Unexpected cart storage')
  check(not re.search(r'fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|innerHTML',body),'Unexpected cart transport')
  body=body.replace(allowed,'')
 music=f.read_text()
 if f.name=='island-family.js':
  for choice in ("window.localStorage.setItem('udo:music:v1', enabled ? 'on' : 'off')",
                 "window.sessionStorage.setItem('udo:music-position:v1', String(audio.currentTime))"):
   check(music.count(choice)==1,'Only the music switch and tab playback time may persist')
   music=music.replace(choice,'')
  check(not re.search(r'fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|\.setItem\s*\(', music), 'Unexpected music storage or network write')
 for token in ['firebase.initializeApp','firebase.database','firebase.auth','.setItem(','method:\'POST\'','method:\'PUT\'','method:\'PATCH\'','method:\'DELETE\'']:
  check(token not in (music if f.name=='island-family.js' else body),'Unapproved writes in '+f.name)
report=dict(site=C.get('project'),pages=len(files),indexed=len(sm),localReferences=refs,publicBytes=sum(f.stat().st_size for f in D.rglob('*') if f.is_file()),errors=errors)
import runpy,subprocess
check(subprocess.run(["node",str(R/"scripts/check-visitors.cjs")],cwd=R).returncode==0,"Visitor counter tests")
runpy.run_path(str(R/'scripts/check-seo.py'))
print(json.dumps(report,ensure_ascii=False,indent=2));raise SystemExit(bool(errors))
