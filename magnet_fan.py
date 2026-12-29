"""A rotating shop window using the same photos and prices as the grid."""
from html import escape
from shop import CATALOG, DESIGNS, picker
from sundae import cut, NUTS

# Inline SVG view windows measured on the existing 576px product photos.
# Keeping the original asset URL shares the browser cache with the shelf.
WINDOWS = {
    'cookie': ('151 97 274 387', '''M219 127 Q221 121 239 118 L263 106 Q270 102 276 110 L284 119
        Q303 124 304 132 L325 171 Q327 179 310 184 Q299 187 301 200 L311 227 Q316 236 341 234
        Q366 218 373 244 L376 258 Q387 270 389 300 L394 317 Q414 338 412 350 L415 363 Q413 383 401 397
        L396 409 L396 441 Q392 465 373 473 L363 475 L328 454 Q319 449 308 455 Q295 463 263 450
        L240 431 Q231 425 219 433 L204 431 Q184 427 187 415 L185 380 L175 347 Q172 335 162 327 L163 317
        Q184 297 177 268 Q174 250 195 234 L209 222 L225 219 L231 212 L226 198 L233 189 L219 165 Z'''),
    'ice': ('91 143 392 303', '''M99 268 Q105 226 165 233 Q182 229 161 209 Q153 177 178 179
        Q204 179 211 204 L223 217 L237 225 L245 251 Q270 252 279 265 L287 263 Q291 249 308 241
        L317 227 L317 184 Q303 142 333 154 Q346 156 371 204 L382 207 Q417 172 464 215
        Q474 230 455 235 L427 254 Q425 273 416 288 L437 298 L475 359 Q475 391 437 400
        L158 437 Q107 438 117 393 L129 345 Q133 323 145 317 L138 302 L139 287 Q99 285 99 268 Z'''),
    'ticket': ('69 141 438 303', 'M76 182L479 148L499 402L496 405L97 437L94 434Z'),
    'sign': ('92 129 394 321', '''M202 173 Q201 165 210 163 L405 137 Q418 136 419 146 L424 190 Q423 202 414 202
        L381 207 L383 224 L417 220 Q428 220 431 235 L443 325 Q467 309 478 346 Q481 355 471 371
        Q481 412 442 427 Q426 429 421 415 Q389 440 366 416 L158 442 Q144 442 142 426 L122 267
        Q82 256 112 235 Q96 209 128 210 Q145 184 155 214 Q185 198 206 211 Z
        M221 220 L255 216 L257 239 L223 244 Q226 230 221 220 Z M272 215L363 204L366 227L274 239Z'''),
    'gull': ('70 112 429 344', '''M206 295 Q131 255 82 196 Q64 155 102 165 L229 218 Q274 234 288 263
        Q301 195 341 173 L462 123 Q504 105 488 159 Q480 192 375 303 L373 309 Q391 307 393 326
        L416 369 Q428 394 360 420 L352 424 L352 439 L345 447 L206 446 Q199 446 200 436 L201 366
        L206 358 L246 358 L228 325 Q183 329 206 295 Z'''),
    'photo': ('106 109 365 365', '''M112 116H463V465H112Z
        M237 219 L234 195 L241 174 L258 146 L269 141 L294 136 L302 159 L311 163 L321 159 L316 174
        L335 196 L345 199 L315 222 L326 243 L339 244 L368 252 L366 264 L381 290 L380 319 L390 342
        L386 356 L368 382 L374 415 L359 435 L346 443 L318 416 L304 421 L293 436 L250 423 L245 407
        L227 416 L213 405 L204 397 L216 375 L207 332 L193 321 L194 295 L207 282 L201 273Z'''),
    'boat': ('97 105 379 376', 'M137 129Q139 110 156 112L451 143Q470 145 468 167L438 450Q435 475 413 473L120 441Q102 439 105 419Z'),
    'resin': ('140 73 299 442', '''M155 299L172 294L177 281Q162 263 186 245L186 235L215 223L247 175
        L227 154L230 119L244 113L243 107L267 101L276 80L281 80L292 97Q311 76 312 102L317 105L314 117
        L329 120L330 151L341 155Q370 153 361 179L348 191Q322 187 313 202Q314 227 341 237Q370 198 403 232
        L400 247L407 269L401 285L410 314L405 340L431 365L424 389L412 419L393 423L390 444
        Q405 490 364 506L325 500L315 476L301 462L281 474L253 474L223 445L201 453L183 437
        L165 448L161 439L171 413L147 403L152 396L180 393L175 359L152 316Z'''),
    'set': ('29 154 524 262', 'M43 204L507 162L546 350L530 382L55 409L37 382Z'),
}

def fan(route):
    title = {'shop/':'h1', 'menu/':'h2', '':'h2'}[route]
    href, label = {'shop/':('#magnets','전체 상품'), 'menu/':('#gift-prices','전체 가격표'), '':('/shop/','온라인샵 보기')}[route]
    slots, labels = [], []
    for i,item in enumerate(CATALOG):
        key = item['id']
        name = escape(item['name'])
        box, path = WINDOWS[key]
        pos = i if i <= len(CATALOG)//2 else i-len(CATALOG)
        url = ('' if route=='shop/' else '/shop/') + '#magnet-' + key
        slots.append(f'''<button class="fan-piece" type="button" data-piece="{key}" data-slot="{pos}"
          aria-label="{name} 선택" aria-pressed="{str(i==0).lower()}" tabindex="{-1 if i else 0}" disabled>
          <svg viewBox="{box}" aria-hidden="true" focusable="false">
            <defs><clipPath id="edge-{key}"><path clip-rule="evenodd" d="{path}"/></clipPath></defs>
            <image href="/assets/magnets/{key}.jpg" width="576" height="576" clip-path="url(#edge-{key})"/>
          </svg>
        </button>''')
        # The shop also has a normal product grid. Both controls use the same cart.
        description = '우드 마그넷 세 개와 상자 · 구성 예시' if key=='set' else DESIGNS[key]
        qty = picker(item).replace("]] 담기", "]] 장바구니 담기")
        if route=='shop/':
            qty = qty.replace('data-pick=', 'data-fan-pick=')
        labels.append(f'''<div data-caption="{key}"{'' if not i else ' hidden'}>
          <a class="fan-title" href="{url}">{name}</a>
          <p>{escape(description)}</p>
          <div class="fan-buy"><strong>{item['price']:,}원</strong>{qty}</div>
        </div>''')
    # Ground the radiating details in the same peanut photo as the dessert menu.
    nuts = ''.join(cut('flying-nut-'+str(i),path,box,'peanut') for i,(box,path) in enumerate(NUTS))
    return f'''<section class="magnet-fan" aria-roledescription="캐러셀" aria-labelledby="shop-title" id="{'gifts' if route=='menu/' else 'souvenir-row'}" data-current="cookie">
      <div class="wrap fan-top">
        <{title} id="shop-title">우도 마그넷</{title}>
        <a href="{href}">{label} [[icon:arrow-right]]</a>
      </div>
      <div class="fan-arc">
        <div aria-hidden="true" class="fan-decor">{nuts}
          <svg class="fan-birds" viewBox="0 0 96 38" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M3 23q17-2 23 12Q30 20 48 19M57 7q11-1 18 9Q78 6 93 4"/></svg>
          <svg class="fan-rays" viewBox="0 0 54 54" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M10 28 5 6M24 32l9-20M33 44l16-8"/></svg>
          <i></i><i></i><i></i><i></i>
        </div>
        <div class="fan-pieces" role="group" aria-label="마그넷 고르기">{''.join(slots)}</div>
      </div>
      <div class="fan-nav" hidden>
        <button class="fan-back" type="button" aria-label="이전 마그넷">[[icon:arrow-left]]</button>
        <span><b>01</b> / {len(CATALOG):02}</span>
        <button class="fan-next" type="button" aria-label="다음 마그넷">[[icon:arrow-right]]</button>
        <button class="fan-cycle" type="button" aria-label="마그넷 자동 넘김 멈추기"><svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d="M4 3h4v14H4zm8 0h4v14h-4z"/><path d="M4 2l13 8-13 8z"/></svg></button>
      </div>
      <div class="fan-labels" aria-live="off" aria-atomic="true">{''.join(labels)}</div>
      <p class="fan-local">[[icon:shopping-bag]] 마그넷과 소품은 <strong>매장에서도 판매해요</strong></p>
      <p class="fan-instore">매장 가격 기준 · 온라인 주문 준비 중</p>
    </section>'''
