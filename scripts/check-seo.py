"""Check public verification, linked data consistency and crawlable editorial content."""
from pathlib import Path
from html.parser import HTMLParser
from html import unescape
import json,re
R=Path(__file__).resolve().parents[1];C=json.loads((R/'site.config.json').read_text())
P=json.loads((R/('seo.pages.json' if (R/'seo.pages.json').exists() else 'pages.json')).read_text())
catalog=json.loads((R/'shop-catalog.json').read_text())
assert len({item['id'] for item in catalog})==len(catalog)
E=json.loads((R/'seo.content.json').read_text());count=0
class Text(HTMLParser):
 def __init__(self,s):super().__init__();self.parts=[];self.guides=[];self.skip=0;self.feed(s)
 def handle_starttag(self,t,a):
  if t=='link':
   a=dict(a)
   if 'alternate' in a.get('rel','').split() and a.get('type')=='application/json':
    self.guides.append(a.get('href'))
  if t in ['script','style']:self.skip+=1
 def handle_endtag(self,t):
  if t in ['script','style']:self.skip-=1
 def handle_data(self,d):
  if not self.skip:self.parts.append(d)
assert (R/'docs/favicon.ico').read_bytes().startswith(b'\x00\x00\x01\x00'), 'Missing ICO fallback'
for route,p in P.items():
 if p.get('redirect'):continue
 f=R/'docs'/route if route.endswith('.html') else R/'docs'/route/'index.html'
 s=f.read_text();page=Text(s);visible=' '.join(page.parts)
 assert f'name="google-site-verification" content="{C["googleVerification"]}"' in s,route+' Google proof'
 assert f'name="naver-site-verification" content="{C["naverVerification"]}"' in s,route+' Naver proof'
 g=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',s)[1])['@graph']
 web=next(x for x in g if x['@type']=='WebPage');assert web['url']==C['baseUrl']+route
 assert web['dateModified']==p.get('updatedAt',C['designUpdatedAt']),route+' structured update date'
 assert 'signature-date' not in s and not re.search(r'달콤아재\s*·\s*\d{4}-\d{2}-\d{2}\s*수정',visible),route+' visible revision stamp'
 if route in ('','reservation/'):
  assert '자주 묻는 질문' not in visible and all(x['@type']!='FAQPage' for x in g),route+' removed FAQ'
 if not p.get('noindex'):
  assert page.guides==['/guide.json'],route+' one public guide for agents'
  owner=next(x for x in g if x.get('@id')==web['publisher']['@id'])
  assert owner['address']['postalCode']=='63365' and '63365' in visible,route+' postal code'
  assert owner['telephone'] in visible and owner['name'] in visible,route+' publisher identity'
  menu=json.loads((R/'menu.json').read_text())
  prices=[v['price'] for category in ('items','extras') for v in menu[category]]
  if route=='shop/':
   collection=next(o for o in g if o['@type']=='ItemList')
   assert [item['name'] for item in collection['itemListElement']]==[item['name'] for item in catalog]
   for item in catalog:
    assert item['name'] in visible and format(item['price'],',') in visible
    assert f'data-magnet="{item["id"]}" data-price="{item["price"]}"' in s
   assert 'id="shop-order" disabled' in s and '온라인 주문 준비 중' in visible
   assert '<form' not in s and '<input' not in s and 'checkout.js' not in s
  if route=='menu/':
   for item in catalog:
    assert item['name'] in visible and format(item['price'],',') in visible, 'souvenir price mismatch'
   # The menu page advertises only the three visible signature items.
   # Full store prices, including extras, stay in guide.json.
   schema_menu=next(o for o in g if o['@type']=='Menu')
   items=[i for section in schema_menu['hasMenuSection'] for i in section['hasMenuItem']]
   assert len(items)==len(menu['items'])
   for shown,record in zip(items,menu['items']):
    assert shown['@id']==C['baseUrl']+'menu/#'+record['id']
    price=shown['offers']
    assert shown['name']==record['name'] and price.get('price',price.get('lowPrice'))==record['price']
    assert price.get('highPrice')==record.get('priceTo')
  assert owner['priceRange']==f'₩{min(prices):,}–₩{max(prices):,}',route+' menu price range'
 assert web['name']==p['title'] and web['description']==p['description'],route+' snippet/schema drift'
 for q,a in E.get(route,{}).get('faq',[]):assert q in visible and a in visible,route+' hidden FAQ'
 for x in g:
  if x['@type']=='FAQPage':
   for q in x['mainEntity']:assert q['name'] in visible and q['acceptedAnswer']['text'] in visible,route+' FAQ drift'
 if C.get('theme') in ['peanut','cafe']:
  assert not any(x['@type'] in ['LocalBusiness','Product','Store','CafeOrCoffeeShop'] for x in g),'Unopened shop claims'
 assert 'name="keywords"' not in s,'Do not substitute keyword stuffing for useful content'
 count+=1
key=C['indexNowKey'];assert (R/'docs'/(key+'.txt')).read_text()==key
assert 'Sitemap: '+C['baseUrl']+'sitemap.xml' in (R/'docs/robots.txt').read_text()
print(f'SEO verification: {count} pages, visible FAQ parity, canonical graph, 2 search verification tags, IndexNow proof OK')

# Parse the exact discovery payload, including its file terminator, before publishing.
guide=json.loads((R/'docs/guide.json').read_text())
assert guide['url']==C['baseUrl'] and guide['language']=='ko'
assert 'vehicleRental' not in guide and 'coupon' not in guide['menu']
assert guide['menu']==dict(json.loads((R/'menu.json').read_text()),souvenirs=catalog)
assert guide['magnetShop']['onlineOrders'] is False
assert guide['visitPass']['onlineReservations'] is False and guide['visitPass']['policy']==C['visitPolicy']
for path in [R/'docs/guide.json', *(R/'docs').rglob('*.html'), R/'docs/assets/menu.js']:
 body=re.sub(r'<nav class="udo-route"[^>]*>.*?</nav>', '',path.read_text(), flags=re.S)
 if path==R/'docs/reviews/index.html':
  # Naver authors may name other businesses in their own titles.
  body,n=re.subn(r'<a class="blog-entry" href="https://blog\.naver\.com/[\w.-]+/\d+" target="_blank" rel="noopener noreferrer nofollow">.*?</a>','',body)
  assert n==10,'Latest attributed blog links'
 assert not re.search(r'코코나라|섬소나이|훈데르트|우도 시그니처|종이 쿠폰|smartstore[.]naver[.]com|withPaperCoupon',body),path

# Keep priced anchors readable on both routes without the old per-item actions.
for filename in ['reservation/index.html','menu/index.html']:
 page=(R/'docs'/filename).read_text()
 visible=' '.join(Text(page).parts)
 assert '커피와 간식' not in visible and 'id="more"' not in page,filename+' duplicate snacks section'
 assert '메뉴와 가격 복사' not in visible and '방문일별 할인 보기' not in visible,filename+' per-item actions'
 for item in guide['menu']['items']:
  anchor=item['id']
  article=re.search(f'<article id="{anchor}"(.*?)</article>',page,re.S)[1]
  assert item['name'] in article and 'data-share-taste' not in article and 'menu-pass' not in article
  assert re.findall(r'<dd>([^<]+)</dd>',article)==[f'{item["price"]:,}원'],(filename,anchor)

# Check that different customer questions no longer share one preview.
previews=set()
for route,meta in P.items():
 if meta.get('noindex') or meta.get('redirect'):continue
 source=(R/'docs'/route/'index.html').read_text()
 link=re.findall(r'<meta property="og:image" content="([^"]+)">',source)
 assert len(link)==1 and link[0] not in previews,route+' needs its own preview'
 previews.add(link[0])
 filename=R/'docs'/link[0].removeprefix(C['baseUrl'])
 assert filename.stat().st_size>5000 and filename.suffix in {'.webp','.jpg'}
 mime='image/webp' if filename.suffix=='.webp' else 'image/jpeg'
 assert f'property="og:image:type" content="{mime}"' in source
 assert f'name="twitter:image" content="{link[0]}"' in source
