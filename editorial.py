"""Dalkom Aje store facts and menu rendering. The same menu feeds the visible price list,
structured data, the supported browser tool and the plain JSON guide."""
import json
from html import escape as e
from pathlib import Path
from shop import CATALOG, product_list, tiles

nav_items=[('/','홈'),('/reservation/','메뉴·예약'),('/shop/','온라인샵'),('/visit/','오시는 길')]
logo='<img src="/assets/dalkom-face.png" width="292" height="293" alt="달콤아재 얼굴 로고"><b>달콤아재</b>'

FILM_BUTTON='''<button type="button" class="flavor-film" hidden>
            <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="currentColor"><path d="M4 2l13 8-13 8Z"/><path d="M4 3h4v14H4zm8 0h4v14h-4z"/></svg>
            <span>영상 보기</span></button>'''

def public_data(c,p,editorial):
    menu=json.loads(Path(__file__).with_name('menu.json').read_text())
    menu['souvenirs']=CATALOG
    return {'name':c['name'],'url':c['baseUrl'],'language':'ko','updated':c['designUpdatedAt'],
            'imageNote':'대표 메뉴 사진과 영상은 실제 메뉴를 바탕으로 AI로 연출했으며 매장 제공 모습과 다를 수 있습니다.',
            'store':{key:c[key] for key in ('map','phone','hours','address','postalCode','hoursChecked','weatherNote','closures')},
            'visitPass':{'url':c['baseUrl']+'reservation/','onlineReservations':False,'policy':c['visitPolicy'],'notice':'할인 혜택 미리보기만 가능하며 예약과 결제는 준비 중입니다.'},
            'magnetShop':{'url':c['baseUrl']+'shop/','onlineOrders':False,'notice':'장바구니는 이 브라우저에만 보관하며 상품 합계는 매장 가격 기준입니다. 택배 배송비는 미정이며 주문과 결제는 준비 중입니다.'},
            'menu':menu,'notice':'메뉴와 가격은 방문 당일 매장에서 확인해 주세요. 땅콩과 견과류를 함께 취급합니다.',
            'pages':[{'name':v['label'],'url':c['baseUrl']+k} for k,v in p.items() if not v.get('noindex')]}

def graph_entities(route,c,p,public):
    base=c['baseUrl']
    prices=[item['price'] for section in ('items','extras') for item in public['menu'][section]]
    shop={'@type':'IceCreamShop','priceRange':f'₩{min(prices):,}–₩{max(prices):,}','@id':base+'#shop','name':c['name'],'url':base,'alternateName':c['alternateName'],
          'logo':base+'assets/dalkom-face.png','image':base+'assets/dal-1.webp','telephone':c['phone'],
          'address':{'@type':'PostalAddress','streetAddress':'우도면 우도해안길 810','addressLocality':'제주시','addressRegion':'제주특별자치도','postalCode':c['postalCode'],'addressCountry':'KR'},
          'hasMap':c['map'],'sameAs':[c['map'],'https://blog.naver.com/dalcomajae'],'hasMenu':base+'menu/',
          'servesCuisine':['아이스크림','디저트'],'description':'하고수동해수욕장 앞에서 직접 볶은 우도땅콩으로 아이스크림과 겨울 한정 라떼를 만듭니다.'}
    shop['specialOpeningHoursSpecification']=[{'@type':'OpeningHoursSpecification',
        'validFrom':e['date'],'validThrough':e['date'],'opens':'00:00','closes':'00:00'}
        for e in c['closures']]
    if route in ('','visit/'):
        shop['openingHoursSpecification']={'@type':'OpeningHoursSpecification',
           'dayOfWeek':['https://schema.org/'+d for d in ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')],
           'opens':'09:00','closes':'16:30','description':c['weatherNote']}
    if route=='shop/':
        collection=product_list(base)
        return shop,[collection],collection['@id']
    if route!='menu/':
        return shop,[],shop['@id']
    def menu_item(item):
        entity={'@type':'MenuItem','@id':base+'menu/#'+item['id'],'name':item['name'],'description':item['description'],
            'image':base+'assets/'+item['photo'],'offers':{'@type':'Offer','price':item['price'],'priceCurrency':'KRW','seller':{'@id':shop['@id']}}}
        if 'season' in item:
            entity['description']=item['season']+' · HOT / ICED · '+entity['description']
            entity['alternateName']=item['alternateName']
        return entity
    items=[menu_item(i) for i in public['menu']['items']]
    menu={'@type':'Menu','@id':base+'menu/#menu','url':base+'menu/','name':'달콤아재 메뉴',
          'hasMenuSection':[{'@type':'MenuSection','name':'수제 아이스크림','hasMenuItem':items[:2]},
                            {'@type':'MenuSection','name':'겨울 한정 음료','hasMenuItem':items[2:]}]}
    other=[]
    for item in public['menu']['extras']:
        price={'@type':'Offer','price':item['price'],'priceCurrency':'KRW'}
        if item.get('priceTo'):
            price={'@type':'AggregateOffer','lowPrice':item['price'],'highPrice':item['priceTo'],'priceCurrency':'KRW'}
        other.append({'@type':'MenuItem','@id':base+'menu/#'+item['id'],'name':item['name'],'offers':price,
                      **({'description':item['note']} if item.get('note') else {})})
    menu['hasMenuSection'].append({'@type':'MenuSection','name':'커피와 간식','hasMenuItem':other})
    shop['hasMenu']={'@id':menu['@id']}
    return shop,[menu],menu['@id']

def prepare(source,route,public,picture):
    if not route.endswith('404.html') and route!='privacy/':
        rows=[f'<p class="store-day" hidden data-closed="{x["date"]}">{x["date"].replace("-",".")} 달콤아재 휴무 · <a href="{e(x["source"])}">네이버 영업일 확인</a></p>' for x in public['store']['closures']]
        source=''.join(rows)+'<!-- OPENING -->'+source
    source=source.replace('{{CREDIT}}','<figcaption>제주콘텐츠진흥원(2023) <a href="https://www.kogl.or.kr/recommend/recommendDivView.do?division=video&amp;recommendIdx=61461">우도(여름 드론영상) 19</a> 중 한 장면 · <a href="https://www.kogl.or.kr/info/licenseType1.do">공공누리 제1유형</a> · 화면에 맞춰 자름</figcaption>')
    menu=public['menu']
    prices=menu['items']
    store=public['store']
    def shelf(series):
        rows=[]
        for item in menu[series]:
            note='<span>'+e(item['note'])+'</span>' if item.get('note') else ''
            value=f'{item["price"]:,}원'
            if 'priceTo' in item:
                value+='–'+format(item['priceTo'],',')+'원'
            ident=f' id="{item["id"]}"' if 'id' in item else ''
            rows.append(f'<div{ident}><dt>{e(item["name"])}{note}</dt><dd>{value}</dd></div>')
        return '<dl class="counter-list">'+''.join(rows)+'</dl>'
    source=source.replace('{{EXTRAS}}',shelf('extras')).replace('{{GIFTS}}',shelf('souvenirs'))
    source=source.replace('{{SOURCE}}',menu['source']).replace('{{CHECKED}}',menu['checkedAt'])
    if '{{MAGNET_FAN}}' in source:
        from magnet_fan import fan
        source=source.replace('{{MAGNET_FAN}}',fan(route))
    if '{{SUNDAE}}' in source:
        from sundae import stage
        import re
        ingredients=(Path(__file__).parent/'src'/'flavors.html').read_text().splitlines()
        def ingredient(id):
            group=re.search('<g id="'+id+'-mark".*?</g>',chr(10).join(ingredients),re.S)[0]
            return ingredients[0]+group+ingredients[-1]
        source=source.replace('{{SUNDAE}}',stage(prices,ingredient,home=not route))
    if '{{TASTE}}' in source:
        choices=''
        for item in prices:
            price=item['price']
            anchor=item['id']
            label='<span class="season">[[icon:snowflake]] 겨울 한정 · HOT / ICED</span>' if 'season' in item else ''
            unit='한 잔' if 'season' in item else '한 컵'
            extra='<p class="alias">우도땅콩라떼는 겨울에만 판매해요. 방문 전 판매 여부를 확인해 주세요.</p>' if route and 'season' in item else ''
            title=e(item['name'])
            detail='<a class="menu-pass" href="/reservation/#visit-pass">방문일별 할인 보기 [[icon:arrow-right]]</a>'
            choices+=f'''<article id="{anchor}" class="flavor {item['id']}" data-item="{item['id']}">
            <figure>{picture(item["photo"],item["alt"],False)}<figcaption>AI 연출</figcaption></figure>
            <div class="recipe">{label}<h2 aria-label="{e(item['name'])}">{title}</h2><p class="words">{e(item['description'])}</p>{extra}
            <dl class="price"><dt>{unit}</dt><dd>{price:,}원</dd></dl>
            <div class="tray">{detail}
              <div class="share-taste" hidden>
                <button type="button" class="link" data-share-taste="{item['id']}" aria-label="{e(item['name'])} 메뉴와 가격 복사" aria-describedby="{anchor}-copied">[[icon:copy]] 메뉴와 가격 복사</button>
                <span id="{anchor}-copied" role="status"></span>
                <textarea readonly rows="5" aria-label="{e(item['name'])} 공유 내용" hidden></textarea>
              </div>
            </div></div></article>'''
        note=f'<p class="fine menu-note">{public["notice"]}</p>'
        ui=f'<div class="flavor-board"><div class="recipes">{choices}</div></div>{note}'
        source=source.replace('{{TASTE}}',ui)
    for key,val in [('ADDRESS',store['address']),('PHONE',store['phone']),('HOURS',store['hours']),('WEATHER',store['weatherNote'])]:
        source=source.replace('{{'+key+'}}',e(val))
    if route in ('','menu/','reservation/'):
        data='<script id="menu-data" type="application/json">'+json.dumps({'menu':menu,'store':store,'notice':public['notice']},ensure_ascii=False).replace('<',r'\u003c')+'</script>'
        source+=data+'<!-- SELECTOR -->'
        if route=='reservation/':
            cfg={'hours':store['hours'],'closures':store['closures'],'policy':public['visitPass']['policy']}
            return source.replace('@@VISIT_CONFIG@@',json.dumps(cfg,ensure_ascii=False).replace('<',r'\u003c')),['sundae.css','visit.css'],['menu.js','visit.js']
        styles=['sundae.css','magnet-fan.css']
        scripts=['menu.js','scoops.js','magnet-fan.js']
        if not route:
            styles.extend(['counter.css','reel.css','brand-story.css'])
            scripts.append('reel.js')
        return source,styles,scripts
    if route=='story/':
        return source.replace('{{FILM_BUTTON}}',FILM_BUTTON),[],['scoops.js']
    if route=='shop/':
        return source.replace('{{MAGNETS}}',tiles(picture)),['shop.css','magnet-fan.css'],['magnet-fan.js']
    return source,[],[]
