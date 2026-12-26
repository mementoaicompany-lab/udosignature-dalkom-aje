"""Dalkom Aje store facts and menu rendering. The same menu feeds the visible price list,
structured data, the supported browser tool and the plain JSON guide."""
import json
from html import escape as e
from pathlib import Path
from channel import product_link

nav_items=[('/menu/','메뉴와 가격'),('/menu/#gifts','우도 기념품'),('/story/','아재 이야기'),('/visit/','오시는 길')]
logo='<img src="/assets/dalkom-face.png" width="292" height="293" alt="달콤아재 얼굴 로고"><b>달콤아재</b>'

def public_data(c,p,editorial):
    menu=json.loads(Path(__file__).with_name('menu.json').read_text())
    return {'name':c['name'],'url':c['baseUrl'],'language':'ko','updated':c['designUpdatedAt'],
            'store':{key:c[key] for key in ('map','phone','hours','address','postalCode','hoursChecked','weatherNote','closures')},
            'menu':menu,'notice':'메뉴와 가격은 방문 당일 매장에서 확인해 주세요. 땅콩과 견과류를 함께 취급합니다.',
            'vehicleRental':{'provider':'우도 코코나라','notice':'네이버에서 하우목동항행 배 탑승시각을 먼저 입력한 뒤 이용일과 차종, 대수를 선택하세요. 배표는 별도입니다.','product':product_link(c['bookingUrl'],c['bookingSource'],'guide')},
            'pages':[{'name':v['label'],'url':c['baseUrl']+k} for k,v in p.items() if not v.get('noindex')]}

def graph_entities(route,c,p,public):
    base=c['baseUrl']
    # Menu list prices only. A paper voucher is a conditional discount.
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
        other.append({'@type':'MenuItem','@id':base+'menu/#'+item['id'],'name':item['name'],'description':item['note'],'offers':price})
    menu['hasMenuSection'].append({'@type':'MenuSection','name':'커피와 간식','hasMenuItem':other})
    shop['hasMenu']={'@id':menu['@id']}
    return shop,[menu],menu['@id']

def prepare(source,route,public,picture):
    if not route.endswith('404.html') and route!='privacy/':
        rows=[f'<p class="store-day" hidden data-closed="{x["date"]}">{x["date"].replace("-",".")} 달콤아재 휴무 · <a href="{e(x["source"])}">네이버 영업일 확인</a></p>' for x in public['store']['closures']]
        source=''.join(rows)+'<!-- OPENING -->'+source
    source=source.replace('{{COUPON}}',(Path(__file__).parent/'src/coupon.html').read_text())
    source=source.replace('{{CREDIT}}','<figcaption>제주콘텐츠진흥원(2023) <a href="https://www.kogl.or.kr/recommend/recommendDivView.do?division=video&amp;recommendIdx=61461">우도(여름 드론영상) 19</a> 중 한 장면 · <a href="https://www.kogl.or.kr/info/licenseType1.do">공공누리 제1유형</a> · 화면에 맞춰 자름</figcaption>')
    menu=public['menu']
    prices=menu['items']
    coupon=menu['coupon']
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
    if '{{TASTE}}' in source:
        # One readable HTML list even when JavaScript and the choice controls aren't available.
        files=Path(__file__).parent/'src'
        ingredients=(files/'flavors.html').read_text().splitlines()
        sun=(files/'sun.html').read_text()
        def ingredient(id):
            import re
            group=re.search('<g id="'+id+'-mark".*?</g>','\n'.join(ingredients),re.S)[0]
            return ingredients[0]+group+ingredients[-1]
        buttons=''.join(f'<button type="button" data-flavor="{item["id"]}" aria-pressed="{str(i==0).lower()}">{ingredient(item["id"])}{e(item["flavor"])}</button>'
                        for i,item in enumerate(prices))
        choices=''
        for i,item in enumerate(prices):
            price=item['price']
            saving=price*coupon['percent']//100
            anchor=item['id'] if route else 'taste-'+item['id']
            label='<span class="season">[[icon:snowflake]] 겨울 한정 · HOT / ICED</span>' if 'season' in item else ''
            unit='한 잔' if 'season' in item else '한 컵'
            extra='<p class="alias">우도땅콩라떼는 겨울에만 판매해요. 방문 전 판매 여부를 확인해 주세요.</p>' if route and 'season' in item else ''
            detail='' if route else '<a href="/menu/">전체 메뉴 [[icon:arrow-right]]</a>'
            art=sun if i==0 and not route else ''
            choices+=f'''<article id="{anchor}" class="flavor {item['id']}" data-item="{item['id']}">
            <figure>{picture(item["photo"],item["alt"],i==0)}{art}</figure>
            <div class="recipe">{label}<h2>{e(item['name'])}</h2><p class="words">{e(item['description'])}</p>{extra}
            <dl class="price"><div><dt>{unit}</dt><dd>{price:,}원</dd></div><div><dt>[[icon:ticket-percent]] 20% 쿠폰가</dt><dd>{price-saving:,}원</dd></div></dl>
            <p class="coupon-hint">코코나라 예약 고객과 일행 · <a href="#coupon">종이 쿠폰 사용법</a></p>
            <div class="tray">
              <div class="share-taste" hidden>
                <button type="button" class="link" data-share-taste="{item['id']}" aria-label="{e(item['name'])} 메뉴와 가격 복사" aria-describedby="{anchor}-copied">[[icon:copy]] 메뉴와 가격 복사</button>
                <span id="{anchor}-copied" role="status"></span>
                <textarea readonly rows="5" aria-label="{e(item['name'])} 공유 내용" hidden></textarea>
              </div>{detail}
            </div></div></article>'''
        controls='' if route else f'''<div class="menu-top"><h1>[[icon:map-pin]] 우도 달콤아재 · 하고수동해수욕장 앞</h1>
            <div class="flavors" role="group" aria-label="메뉴 선택" hidden>{buttons}</div></div>'''
        note=f'''<p class="fine menu-note">가격은 <a href="{menu["source"]}">네이버 플레이스</a> {menu["checkedAt"]} 확인 기준입니다. {public["notice"]}</p>''' if route else ''
        counter=' data-counter' if not route else ''
        ui=f'''<div class="flavor-board"{counter}>{controls}<div class="recipes" aria-live="polite" aria-atomic="false">{choices}</div></div>{note}'''

    for key,val in [('ADDRESS',store['address']),('PHONE',store['phone']),('HOURS',store['hours']),('WEATHER',store['weatherNote']),
                    ('TERMS',coupon['conditions']),('PRICE',f'{prices[0]["price"]:,}원')]:
        source=source.replace('{{'+key+'}}',e(val))
    if route in ('','menu/'):
        data='<script id="menu-data" type="application/json">'+json.dumps({'menu':menu,'store':store,'notice':public['notice']},ensure_ascii=False).replace('<','\\u003c')+'</script>'
        return source.replace('{{TASTE}}',ui+data+'<!-- SELECTOR -->'),[],['menu.js']
    return source,[],[]
