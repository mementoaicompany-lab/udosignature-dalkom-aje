"""Dalkom souvenir display and local price preview. No order processing."""
from html import escape as e
from pathlib import Path
import json

CATALOG=json.loads(Path(__file__).with_name('shop-catalog.json').read_text())
DESIGNS={
    'cookie':'‘안녕 우도’를 새긴 섬 모양 나무 자석',
    'ice':'트레이에 나란히 담긴 아이스크림 두 컵',
    'ticket':'성산에서 우도로 가는 노란 배표',
    'sign':'소와 땅콩이 반겨주는 초록 이정표',
    'gull':'배표를 들고 날개를 활짝 편 갈매기',
    'photo':'우도 모양으로 창을 낸 달콤아재 포토존',
    'boat':'노을 아래 돌고래와 나란히 가는 배',
    'resin':'섬 모양 나무 위에 레진으로 표현한 파도',
    'set':'세트용 나무 자석 세 개와 선물 상자. 사진은 구성 예시예요.',
}

def product_list(base):
    return {'@type':'ItemList','@id':base+'shop/#magnets','name':'달콤아재 우도 마그넷',
            'itemListElement':[{'@type':'ListItem','position':i,
                'url':base+'shop/#magnet-'+item['id'],'name':item['name']}
               for i,item in enumerate(CATALOG,1)]}

def picker(item):
    key,name=item['id'],e(item['name'])
    return f'''<div class="gift-picker" data-pick="{key}" hidden>
      <button type="button" class="gift-add" aria-label="{name} 장바구니에 담기">[[icon:shopping-bag]] 담기</button>
      <div class="stepper" role="group" aria-label="{name} 수량" hidden>
        <button type="button" data-minus aria-label="{name} 하나 빼기">[[icon:minus]]</button>
        <span data-count>0</span>
        <button type="button" data-plus aria-label="{name} 하나 담기">[[icon:plus]]</button>
      </div>
    </div>'''

def bag_lines():
    # The same price list feeds the shelf, shop, structured data and cart.
    data=json.dumps(CATALOG,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    return f'''<script type="application/json" id="gift-catalog">{data}</script>
    <template id="gift-line">
      <li>
        <div class="line-info">
          <a><img alt="선택한 소품" width="54" height="54" loading="lazy"><span></span></a>
          <button type="button" data-remove>[[icon:x]]</button>
        </div>
        <div class="line-cost">
          <div class="stepper" role="group">
            <button type="button" data-minus>[[icon:minus]]</button>
            <span data-count>0</span>
            <button type="button" data-plus>[[icon:plus]]</button>
          </div>
          <b></b>
        </div>
      </li>
    </template>'''

def tiles(picture):
    cards=[]
    for i,item in enumerate(CATALOG):
        key,name,price=item['id'],e(item['name']),item['price']
        image=picture('magnets/'+key+'.jpg',DESIGNS[key],i<2)
        cards.append(f'''<figure class="magnet" id="magnet-{key}" data-magnet="{key}" data-price="{price}" tabindex="-1">
          {image}
          <figcaption><h2>{name}</h2><p>{DESIGNS[key]}</p>
          <div class="magnet-actions"><strong>{price:,}원</strong>
          {picker(item)}</div></figcaption></figure>''')
    return ''.join(cards)
