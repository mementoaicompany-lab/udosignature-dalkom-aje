"""Static pages for a single island brand. No build dependencies or runtime CMS."""
import hashlib
import json
import re
import shutil
from html import escape
from pathlib import Path
from blog_feed import blog_feed
from island_family import account_links, family
from shop import bag_lines
from urllib.parse import urlparse
from symbols import symbols
from kakao import with_kakao
from editorial import prepare, graph_entities, public_data, nav_items, logo
from visitor_widget import widget

ROOT=Path(__file__).resolve().parent
def load(name):
    return json.loads((ROOT/name).read_text(encoding='utf-8'))
def html(name):
    return (ROOT/'src'/name).read_text(encoding='utf-8')
def e(s):
    return escape(str(s),quote=True)
def js(obj):
    return json.dumps(obj,ensure_ascii=False).replace('<','\\u003c')
C=load('site.config.json')
P=load('pages.json')
EDITORIAL=load('seo.content.json')
IMAGES=load('image-sizes.json')
D=ROOT/'docs'
BASE=C['baseUrl']
assert urlparse(BASE).path=='/' and urlparse(BASE).hostname==C['domain']
PUBLIC=public_data(C,P,EDITORIAL)
if D.exists():
    shutil.rmtree(D)
D.mkdir()
shutil.copytree(ROOT/'assets',D/'assets')
# Public calendar and in-store verification only. The local simulator stays out of docs.
for name in ('visit.css','visit.js','verify.css','verify.js'):
    shutil.copyfile(ROOT/'src'/'visit'/name,D/'assets'/name)
shutil.copyfile(ROOT/'favicon.ico',D/'favicon.ico')
def inline_ui(*names):
    # Only local UI sources. No page data or strings supplied by visitors.
    source='\n'.join((ROOT/'assets'/name).read_text() for name in names)
    assert '</script' not in source.lower()
    return '<script data-sources="'+' '.join(map(asset,names))+'" data-ui="'+' '.join(names)+'">\n'+source+'\n</script>'

def asset(name):
    path=D/'assets'/name
    return '/assets/'+name+'?v='+hashlib.sha256(path.read_bytes()).hexdigest()[:12]
# Use the same immutable font URL for the CSS rule and the preload.
brand_css=D/'assets'/'brand.css'
brand_css.write_text(re.sub(r'url\((fonts/[\w.-]+\.woff2)\)', lambda m:f'url({asset(m[1])})',brand_css.read_text()))

def picture(name,alt,eager=False):
    w,h=IMAGES[name]
    priority='loading="eager" fetchpriority="high"' if eager else 'loading="lazy"'
    return f'<img src="/assets/{name}" width="{w}" height="{h}" alt="{e(alt)}" {priority}>'
def render(route,page):
    title,desc=map(e,(page['title'],page['description']))
    if page.get('redirect'):
        dest=page['redirect']
        return f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}"><meta name="robots" content="noindex,follow"><link rel="canonical" href="{e(dest)}">
<meta http-equiv="refresh" content="0;url={e(dest)}"></head><body><h1>{title}</h1><p>주소가 바뀌었어요.</p>
<a href="{e(dest)}">{desc}</a><script>location.replace({js(dest)}+location.search+location.hash)</script></body></html>"""
    date=page.get('updatedAt',C['designUpdatedAt'])
    canonical=BASE+route
    img=page.get('image',P['']['image'])
    w,h=IMAGES[img]
    photo=BASE+'assets/'+img
    mime={'webp':'image/webp','jpg':'image/jpeg'}[img.rsplit('.',1)[1]]
    alt=page.get('alt',P['']['alt'])
    questions=EDITORIAL.get(route,{}).get('faq',[])
    org,entities,main=graph_entities(route,C,P,PUBLIC)
    website={'@type':'WebSite','@id':BASE+'#website','name':C['name'],'alternateName':C['alternateName'],'url':BASE,
             'inLanguage':'ko-KR','publisher':{'@id':org['@id']}}
    webpage={'@type':'WebPage','@id':canonical+'#webpage','name':page['title'],'description':page['description'],'url':canonical,
             'inLanguage':'ko-KR','isPartOf':{'@id':website['@id']},'publisher':{'@id':org['@id']},'dateModified':date,
             'primaryImageOfPage':{'@type':'ImageObject','url':photo,'encodingFormat':mime,'width':w,'height':h,'caption':alt},'about':{'@id':org['@id']}}
    if main: webpage['mainEntity']={'@id':main}
    if route and not page.get('noindex'):
        entities.append({'@type':'BreadcrumbList','@id':canonical+'#navigation','itemListElement':[
            {'@type':'ListItem','position':1,'name':C['name'],'item':BASE},
            {'@type':'ListItem','position':2,'name':page['label'],'item':canonical}]})
        webpage['breadcrumb']={'@id':canonical+'#navigation'}
    faq=''
    if questions:
        entities.append({'@type':'FAQPage','@id':canonical+'#questions','inLanguage':'ko-KR','isPartOf':{'@id':canonical+'#webpage'},
            'mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}} for q,a in questions]})
        group=' name="shore-help"' if route=='visit/' else ''
        rows=''.join(f'<details{group}><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in questions)
        if route=='visit/':
            faq=html('shore-faq.html').replace('{{ANSWERS}}',rows)
        else:
            faq='<section class="wrap questions" id="questions"><h2>자주 묻는 질문</h2><div>'+rows+'</div></section>'
    graph=js({'@context':'https://schema.org','@graph':[website,webpage,org,*entities]})
    policy=C['visitPolicy']
    maximum=policy['advance']+policy['bonus']
    nav=''
    active={'menu/':'reservation/','story/':''}.get(route,route)
    for href,label in nav_items:
        current=' aria-current="page"' if '/'+active==href else ''
        badge=''
        if href=='/reservation/':
            badge=f'<span class="pass-spark">최대 {maximum}%</span>'
            href+='#visit-pass'
        elif href=='/shop/':
            badge='<span class="shop-local"><svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"><path d="M4 11v10h16V11M9 21v-6h6v6"/><path d="M2 8 5 3h14l3 5v1a3.3 3.3 0 0 1-6.6 0 3.4 3.4 0 0 1-6.8 0A3.3 3.3 0 0 1 2 9Z" fill="#ffdf74"/></svg>매장 판매</span>'
        nav+=f'<a href="{e(href)}"{current}>{e(label)}{badge}</a>'
    source=html(page['file'])
    if route=='reservation/':
        # One visit picker and one price list. Keep the old menu URLs readable.
        source+=html('menu.html').split('{{MAGNET_FAN}}')[0].replace('{{SUNDAE}}','')
    elif not page.get('noindex'):
        source=html('offer.html')+source.replace('{{BRAND_STORY}}',html('brand-story.html'))
    body,styles,scripts=prepare(source,route,PUBLIC,picture)
    if route=='reviews/':
        body=body.replace('<!--BLOG_FEED-->',blog_feed('달콤아재',asset('blog-posts.json')))
        styles.append('blog.css')
        scripts.append('blog.js')
    for key,value in {**policy, 'maximum':maximum, 'amount':format(policy['deposit'],',')}.items():
        body=body.replace('@@'+key+'@@',str(value))
    assert '@@' not in body, route
    if not page.get('noindex'):
        body+=faq
    directions=html('directions.html').replace('{{ADDRESS}}',e(C['address'].removeprefix('제주특별자치도 ')))
    content=html('layout.html').replace('{{BODY}}',body).replace('{{DIRECTIONS}}',directions)
    drawer='' if route=='shop/' else '<dialog class="gift-drawer" aria-labelledby="basket-label">{{BASKET}}</dialog>'
    basket=html('basket.html').replace('{{BAG_LINES}}',bag_lines())
    content=content.replace('{{DRAWER}}',drawer).replace('{{BASKET}}',basket)
    content=with_kakao(content,C,html('kakao.html'))
    for key,value in [('NAV',nav),('LOGO',logo),('VISITS',widget(C['visitorCounter']['site'],'/',route=='404.html')),
                      ('MAP',C['map']),('HOURS',e(C['hours']))]:
        content=content.replace('{{'+key+'}}',value)
    content=re.sub(r'\{\{IMG:([^|}]+)\|([^|}]+)(?:\|(eager))?\}\}',lambda m:picture(m[1],m[2],bool(m[3])),content)
    content=symbols(account_links(content, BASE if route=='404.html' else canonical))
    def dimensions(m):
        if 'width=' in m[0]: return m[0]
        name=re.search(r'src="/assets/([^"]+)"',m[0])[1]
        iw,ih=IMAGES[name]
        return m[0].rstrip('/>')+f' width="{iw}" height="{ih}">'
    content=re.sub('<img\\b[^>]*>',dimensions,content)
    css=''.join(f'<link rel="stylesheet" href="{asset(s)}">' for s in ['visitor-count.css','brand.css','basket.css','directions.css',*styles])
    opening=inline_ui('brand.js')
    content=content.replace('<!-- OPENING -->',opening) if '<!-- OPENING -->' in content else content+opening
    content=content.replace('<header class="mast">',family('cafe', not route)+'<header class="mast">',1)
    css+=f'<link rel="stylesheet" href="{asset("island-family.css")}">'
    css+=f'<link rel="stylesheet" href="{asset("kakao.css")}">'
    late=['island-family.js','visitor-count.js','reveal.js','shop.js','account.js']
    if 'menu.js' in scripts:
        assert content.count('<!-- SELECTOR -->')==1
        content=content.replace('<!-- SELECTOR -->',inline_ui('island.js','menu.js'))
        scripts.remove('menu.js')
    else:
        late.append('island.js')
    defer=''.join(f'<script src="{asset(s)}" defer></script>' for s in [*late,*scripts])
    robots='noindex,nofollow' if C['private'] else 'noindex,follow' if page.get('noindex') else 'index,follow,max-image-preview:large'
    assert '{{' not in content,route
    return f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title><meta name="description" content="{desc}"><meta name="robots" content="{robots}">
<link rel="canonical" href="{canonical}">
<meta name="naver-site-verification" content="{C["naverVerification"]}"><meta name="google-site-verification" content="{C["googleVerification"]}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="{e(C['name'])}">
<link rel="alternate" type="application/json" title="달콤아재 메뉴와 방문 정보" href="/guide.json">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{canonical}">
<meta property="og:image" content="{photo}"><meta property="og:image:type" content="{mime}"><meta property="og:image:width" content="{w}"><meta property="og:image:height" content="{h}">
<meta property="og:image:alt" content="{e(alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{photo}"><meta name="twitter:image:alt" content="{e(alt)}">
<meta name="twitter:title" content="{title}"><meta name="twitter:description" content="{desc}"><meta name="theme-color" content="{C['color']}">
<link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48 96x96 192x192" href="/favicon.ico"><link rel="preload" href="{asset('fonts/'+C['displayFont'])}" as="font" type="font/woff2" crossorigin>
{css}<script src="{asset('route.js')}"></script>{defer}<script type="application/ld+json">{graph}</script></head>
<body class="{C['theme']}" data-route="{e(route)}" data-site="{e(C['project'])}">{content}</body></html>"""

for route,p in P.items():
    target=D/route if route.endswith('.html') else D/route/'index.html'
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(render(route,p),encoding='utf-8')
key=C.get('indexNowKey')
if key:
    assert re.fullmatch(r'[a-fA-F0-9-]{8,128}',key)
    (D/(key+'.txt')).write_text(key,encoding='utf-8')
(D/'guide.json').write_text(json.dumps(PUBLIC,indent=2,ensure_ascii=False)+'\n')
targets=[(BASE+r,p.get('updatedAt',C['designUpdatedAt'])) for r,p in P.items() if not p.get('noindex') and not p.get('redirect') and not C['private']]
(D/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
    ''.join(f'<url><loc>{e(u)}</loc><lastmod>{d}</lastmod></url>' for u,d in targets)+'</urlset>\n')
(D/'robots.txt').write_text('User-agent: *\n'+('Disallow: /\n' if C['private'] else 'Allow: /\nSitemap: '+BASE+'sitemap.xml\n'))
(D/'.nojekyll').touch()
if C['domain'] and not C['private']: (D/'CNAME').write_text(C['domain']+'\n')
print(C['name'],len(P),'pages /',len(targets),'public URLs',C['domain'])
