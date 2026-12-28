"""Build the same island switcher into each independently deployed property."""
from html import escape

FAMILY = {
    'coco': 'https://coconara.udosignature.com/',
    'cafe': 'https://dalkom-aje.udosignature.com/',
    'seomsonai': 'https://udosignature.com/seomsonai/',
    'hundertwasser': 'https://udosignature.com/hundertwasser/',
    'ferry': 'https://ferry.udosignature.com/?lang=ko',
}
STORIES = {
    'coco': ('코코나라', '하우목동항에서 전기차와 스쿠터 대여'),
    'cafe': ('달콤아재', '하고수동 바다 앞 우도땅콩 아이스크림'),
    'seomsonai': ('섬소나이', '하고수동 해변에서 톳 짬뽕 한 그릇'),
    'hundertwasser': ('훈데르트바서파크', '우도 남쪽 바닷가 미술관과 산책길'),
}
LABELS = {
    'ko': ('우도 시그니처', '모든 여행지', '코코나라', '달콤아재', '섬소나이', '훈데르트', '우도 안내',
           '배시간과 요금부터 우도 여행 지도까지', '움직임 멈추기', '움직임 재생', '홈'),
    'en': ('Udo Signature', 'Explore Udo', 'Coconara', 'Dalkom Ajae', 'Seomsonai', 'Hundertwasser', 'Udo Guide',
           'Ferries, fares and island map', 'Pause motion', 'Play motion', 'Home'),
    'ms': ('Udo Signature', 'Terokai Udo', 'Coconara', 'Dalkom Ajae', 'Seomsonai', 'Hundertwasser', 'Panduan Udo',
           'Jadual feri, tambang dan peta pulau', 'Jeda gerakan', 'Mainkan animasi', 'Utama'),
    'ja': ('Udo Signature', '旅先を選ぶ', 'Coconara', 'ダルコムアジェ', 'ソムソナイ', 'フンデルトヴァッサー', '牛島ガイド',
           'フェリーの時刻・料金と島の地図', '動きを止める', '動きを再生', 'ホーム'),
    'zh-TW': ('Udo Signature', '探索牛島', 'Coconara', 'Dalkom Ajae', 'Seomsonai', 'Hundertwasser', '牛島指南',
              '渡輪時刻、票價與牛島旅遊地圖', '暫停動畫', '播放動畫', '首頁'),
    'zh-HK': ('Udo Signature', '探索牛島', 'Coconara', 'Dalkom Ajae', 'Seomsonai', 'Hundertwasser', '牛島指南',
              '渡輪時間、票價及牛島旅遊地圖', '暫停動畫', '播放動畫', '首頁'),
}
SMILE = '<svg viewBox="0 0 54 49" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true" width="40" height="36"><path d="M4 20C8 48 41 50 48 20M43 15q4 6 9 5" stroke-width="4"/><path d="M16 8l-1 5m18-8-1 5" stroke-width="6"/></svg>'
SUN = '''<svg class="udo-sun" viewBox="-8 -8 116 116" aria-hidden="true" width="64" height="64">
<path fill="none" stroke="#ffae13" stroke-linecap="round" stroke-width="8" d="M50 0V9M50 91V100M0 50H9M91 50H100M14.6 14.6L21 21M79 79L85.4 85.4M14.6 85.4L21 79M79 21L85.4 14.6"/>
<circle cx="50" cy="50" r="31" fill="#ffc31c"/><path fill="none" stroke="#0a3a83" stroke-width="4.8" stroke-linecap="round" d="M40 39v5m19-5v5M36 55q14 18 28 0"/></svg>'''


def family(site, opening, lang='ko'):
    home, menu, *items = LABELS[lang]
    labels = items[:5]
    pitch, pause, play, back = items[5:]
    links = []
    for (key, url), label in zip(FAMILY.items(), labels):
        if key == 'ferry' and lang != 'ko':
            url = 'https://ferry.udosignature.com/' + lang.lower() + '/'
        active = ('aria-current="page"' if opening else 'aria-current="true"') if key == site else ''
        links.append(f'<a href="{url}" {active}>{escape(label)}</a>')
    nav = f'''<nav class="udo-strip" aria-label="{home}">
    <a class="udo-home" href="https://udosignature.com/">{SMILE}{home}<span>{back}</span></a>
    <button class="udo-toggle" type="button" hidden aria-controls="udo-sites" aria-expanded="false">{menu}<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m4 7 6 6 6-6"/></svg></button>
    <div class="udo-sites" id="udo-sites">{''.join(links)}</div></nav>'''
    if not opening:
        return f'<div class="udo-family udo-mini">{nav}</div>'
    title, subtitle = (labels[-1], pitch) if site == 'ferry' else STORIES[site]
    if site == 'hundertwasser':
        title = '훈데르트<b class="udo-park-tail">바서파크</b>'
    detail = {
        'ko': ('해안도로와 등대가 있는 우도 미니어처', '웃는 우도 도항선'),
        'en': ('Udo with its coastal road and lighthouse', 'Smiling Udo ferry'),
        'ms': ('Jalan pantai dan rumah api Udo', 'Feri Udo yang tersenyum'),
        'ja': ('海岸道路と灯台のある牛島の模型', '笑顔のフェリー'),
        'zh-TW': ('牛島環海道路與燈塔模型', '微笑的牛島渡輪'),
        'zh-HK': ('牛島環島公路及燈塔模型', '微笑的牛島渡輪'),
    }
    island, boat = detail[lang]
    character = {'coco': '분홍 코코를 탄 똘똘씨', 'cafe': '아이스크림을 먹는 똘똘씨',
                 'seomsonai': '짬뽕을 먹는 똘똘씨', 'hundertwasser': '커피를 마시는 똘똘씨', 'ferry': boat}
    scene = '/assets/udo/' + site
    width = 346 if site == 'ferry' else 280
    return f'''<div class="udo-family udo-{site}">{nav}
    <div class="udo-panorama" aria-hidden="true">
      <div class="udo-waters"></div><i></i><i></i><i></i><i></i>
      <div class="udo-coast">
        <div class="udo-words"><div class="udo-title">{title}{SUN}</div><span>{subtitle}</span></div>
        <div class="udo-land"><img class="udo-plate" width="1152" height="508" src="{scene}-isle.webp" fetchpriority="high" alt="{island}">
        <div class="udo-guest"><img width="{width}" height="250" src="{scene}-still.webp" data-wave="{scene}-wave.webp" alt="{character[site]}" decoding="async"></div></div>
      </div>
    </div>
    <button type="button" class="udo-motion" hidden aria-label="{pause}" data-play="{play}" data-pause="{pause}">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3 2h3v12H3zm7 0h3v12h-3z"/><path d="M4 1v14l10-7z"/></svg>
    </button></div>'''
