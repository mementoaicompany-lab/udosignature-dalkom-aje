"""Layered menu photographs. Paths use a normalized 530 x 530 photo grid."""
from html import escape

CUTS = {
 'peanut': 'M132 289Q103 229 203 201L210 146Q221 108 212 96C205 77 227 60 251 81Q259 81 279 115Q303 149 305 180Q319 158 337 151Q343 143 359 139L390 128Q429 120 458 140Q487 150 505 191L457 222Q452 244 427 248L407 255Q409 275 397 288L379 403C368 469 167 477 151 405Z',
 'hallabong': 'M128 310Q110 290 122 273C74 221 120 105 216 135C234 118 258 54 281 65Q287 68 282 79C285 106 315 125 319 163Q346 176 341 213Q358 223 362 244Q437 268 402 310L383 431C377 492 157 492 147 433Z',
 'latte': 'M179 130L155 120L155 119L190 124L220 115Q245 79 282 109L284 117Q332 91 347 130Q382 150 373 175L434 189L433 195L370 181L364 192L333 379C332 426 201 426 196 380L165 188Q139 154 179 130Z',
}
WORDS = {'peanut':('Pea','nut'), 'hallabong':('Halla','bong'), 'latte':('La','tte')}
NUTS = [
 ('99 419 44 31','M100 426Q110 417 132 424Q139 427 142 440Q133 456 103 438Z'),
 ('71 438 45 34','M72 466Q77 445 104 440Q115 440 114 455Q101 474 76 469Z'),
 ('140 444 44 31','M141 452Q147 442 165 449Q189 455 179 469Q157 481 141 452Z')]
BEAN = ('121 446 35 24','M122 454Q140 442 154 451Q158 462 140 468Q120 471 122 454Z')

def cut(key, path, box, image):
    return f'''<svg viewBox="{box}" aria-hidden="true">
      <defs><clipPath id="cut-{key}"><path d="{path}"/></clipPath></defs>
      <image href="/assets/menu-{image}.webp" width="530" height="530" clip-path="url(#cut-{key})"/>
    </svg>'''

def orange():
    wedges=''.join(f'<g transform="rotate({n*36} 50 50)"><path d="M51 44L53 11Q63 10 71 18L53 45Z" fill="#ff9907"/><path d="M55 16L54 31M60 16L56 34M65 18L59 30" stroke="#ffce4c" stroke-width="2" stroke-linecap="round"/></g>' for n in range(10))
    return f'<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#f37600"/><circle cx="50" cy="50" r="45" fill="#fff1ad"/>{wedges}</svg>'

def topping(key,i):
    leaf='<svg viewBox="0 0 90 60" aria-hidden="true"><path d="M1 58Q8 3 85 4Q78 61 1 58" fill="#86af38"/><path d="M1 58Q32 24 85 4Q78 61 1 58" fill="#49863a"/></svg>'
    if key=='hallabong':
        return orange() if i%2==0 else leaf
    box, path = BEAN if key=='latte' and i!=1 else NUTS[i%3]
    return cut(f'{key}-{i}',path,box,'coffee' if path==BEAN[1] else 'peanut')

def stage(prices,ingredient,home=False):
    frames, buttons = [], []
    for item in prices:
        key=item['id']
        left,right=WORDS[key]
        garnish=''.join(f'<i class="drift drift-{n}">{topping(key,n)}</i>' for n in range(4))
        frames.append(f'''<div class="sundae-shot" data-shot="{key}" aria-hidden="true">
          <div class="sundae-type"><span>{left}</span><span>{right}</span></div>
          <div class="sundae-shadow"></div>
          <div class="sundae-cup">{cut(key,CUTS[key],'0 0 530 530',key)}</div>
          {garnish}</div>''')
        buttons.append(f'''<button type="button" data-scoop="{key}" aria-pressed="{str(key=='peanut').lower()}" data-label="{escape(item['name'])}" data-price="{item['price']:,}원">{ingredient(key)}{escape(item['flavor'])}</button>''')
    first=prices[0]
    target='/reservation/#prices' if home else '#prices'
    title='우도 달콤아재 대표 메뉴' if home else '달콤아재 메뉴와 가격'
    direction='↗' if home else '↓'
    return f'''<section class="sundae" id="flavours" data-taste="peanut" aria-labelledby="menu-heading">
      <div class="wrap sundae-intro"><h1 id="menu-heading">{title}</h1>
      <a href="{target}">전체 가격표 <span aria-hidden="true">{direction}</span></a></div>
      <div class="sundae-scene">
        {''.join(frames)}
        <svg class="gleams" viewBox="0 0 1000 340" aria-hidden="true" fill="currentColor"><path d="M335 18q2 18 17 20q-15 2-17 20q-2-18-17-20q15-2 17-20M307 56q2 9 9 10q-7 1-9 10q-1-9-9-10q8-1 9-10M707 252q3 23 21 26q-18 3-21 26q-3-23-21-26q18-3 21-26"/></svg>
        <div class="sundae-arrows" hidden><button type="button" aria-label="이전 메뉴">[[icon:arrow-left]]</button><button type="button" aria-label="다음 메뉴">[[icon:arrow-right]]</button></div>
      </div>
      <div class="sundae-selected"><p aria-live="polite" aria-atomic="true"><strong>{escape(first['name'])}</strong> <b>{first['price']:,}원</b></p>
        <button type="button" class="sundae-play" aria-haspopup="dialog" hidden><svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1L11 7 1 13Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/></svg>영상 보기</button>
      </div>
      <div class="sundae-switch" role="group" aria-label="맛 선택" hidden>{''.join(buttons)}</div>
      <dialog class="sundae-reel" aria-labelledby="sundae-title"><div><h2 id="sundae-title">달콤아재</h2><button type="button" aria-label="영상 닫기">×</button></div><div class="sundae-film"></div><p>메뉴를 소개하기 위해 AI로 연출한 영상이에요.</p></dialog>
      <svg viewBox="0 0 1400 50" preserveAspectRatio="none" class="sundae-cream" aria-hidden="true"><path fill="white" d="M0 20 Q100 58 240 24 T520 23 T810 24 T1110 22 T1400 24 V50 H0Z"/></svg>
    </section>'''
