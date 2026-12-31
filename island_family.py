"""The same brand panorama appears on the home page and every article."""
from html import escape
import re
from urllib.parse import quote

DESTINATIONS = {
    'coco': 'https://coconara.udosignature.com/',
    'cafe': 'https://dalkom-aje.udosignature.com/',
    'seomsonai': 'https://seomsonai.udosignature.com/',
    'hundertwasser': 'https://hundertwasser.udosignature.com/',
    'ferry': 'https://trip.udosignature.com/?lang=ko',
}
# The second line is used in the compact menu, never in the local store menu.
ROUTES = {
    'ko': ('우도 시그니처','메인','가맹점 둘러보기','코코나라','달콤아재','섬소나이','훈데르트','우도 안내',
           '전기차와 스쿠터','땅콩 아이스크림과 라떼','톳 짬뽕과 소섬피자','미술관과 산책길','배시간표와 여행 지도'),
    'en': ('Udo Signature','Main','Explore Udo','Coconara','Dalkom Ajae','Seomsonai','Hundertwasser','Udo Guide',
           'Electric cars and scooters','Peanut ice cream and lattes','Seafood noodles and pizza','Museum and walks','Ferries and island map'),
    'ms': ('Udo Signature','Utama','Terokai Udo','Coconara','Dalkom Ajae','Seomsonai','Hundertwasser','Panduan Udo',
           'Kereta elektrik dan skuter','Aiskrim dan latte kacang','Mi makanan laut dan piza','Muzium dan laluan pejalan kaki','Jadual feri dan peta'),
    'ja': ('牛島シグネチャー','メイン','旅先を選ぶ','ココナラ','ダルコムアジェ','ソムソナイ','フンデルトヴァッサー','牛島ガイド',
           '電気自動車とスクーター','ピーナッツアイスとラテ','ひじき麺のちゃんぽんとピザ','美術館と散策路','船の時刻表と地図'),
    'zh-TW': ('Udo Signature','主站','探索牛島','Coconara','Dalkom Ajae','Seomsonai','Hundertwasser','牛島指南',
              '電動車與機車','花生冰淇淋與拿鐵','海鮮湯麵與披薩','美術館與步道','船班時刻表與地圖'),
    'zh-HK': ('Udo Signature','主站','探索牛島','Coconara','Dalkom Ajae','Seomsonai','Hundertwasser','牛島指南',
              '電動車與電單車','花生雪糕與咖啡','海鮮湯麵與薄餅','美術館與步道','船期與地圖'),
}
SMILE = '<svg viewBox="0 0 54 49" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true" width="40" height="36"><path d="M4 20C8 48 41 50 48 20M43 15q4 6 9 5" stroke-width="4"/><path d="M16 8l-1 5m18-8-1 5" stroke-width="6"/></svg>'
# Matching hand-drawn route symbols for the five stops.
ICONS = {
    'coco': 'M2.5 16v-4l2-1.6L6.6 5h10.8l2.1 5.4 2 1.6v5H2.5Zm2-5.6h15M5 17v2.8M19 17v2.8M6 13.7h1.4m9.2 0H18',
    'cafe': 'M6 11a3 3 0 0 1 .7-5.9 5.5 5.5 0 0 1 10.6.1A3 3 0 0 1 18 11H6Zm.2 0L12 22l5.8-11M8.3 15.1l5.9-4',
    'seomsonai': 'M2 11h20c-.9 5-4.8 8-10 8S2.9 16 2 11Zm6 10h8M14 11l6-9M17 11l6-6M6 8c2-2-2-3 0-5m4 5c2-2-2-3 0-5',
    'hundertwasser': 'M3 21h18M5 21v-9h14v9M9 12c-4-4 1-5 3-9 2 4 7 5 3 9m-3-9V1m-3 20v-3a3 3 0 0 1 6 0v3M2 8v4m-2-2h4m17-6v4m-2-2h4',
    'ferry': 'M5 11V5h14v6M12 5V2M9 2h6M2 13l10-4 10 4-2.5 5M4.5 18 2 13m10-4v8M2 20q2 2 5 0t5 0 5 0 5 0',
}

def navigation(site, opening, lang):
    home, back, menu, *rows = ROUTES[lang]
    links=[]
    for j,(key,url) in enumerate(DESTINATIONS.items()):
        if key=='ferry' and lang!='ko':
            url='https://trip.udosignature.com/'+lang.lower()+'/'
        active=(' aria-current="page"' if opening else ' aria-current="true"') if site==key else ''
        links.append(f'''<a class="udo-stop udo-to-{key}" href="{url}"{active}>
            <svg aria-hidden="true" width="20" height="20" viewBox="-1 -1 26 26" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1"><path d="{ICONS[key]}"/></svg>
            <span>{escape(rows[j])}</span><small>{escape(rows[j+5])}</small></a>''')
    return f'''<nav class="udo-route" aria-label="{home}">
      <a class="udo-home" href="https://udosignature.com/">{SMILE}<b>{home}</b><span>{back}</span></a>
      <button class="udo-toggle" type="button" aria-controls="udo-stops" aria-expanded="false" hidden>{menu}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 5 5 5-5"/></svg></button>
      <div class="udo-stops" id="udo-stops">{''.join(links)}</div>
    </nav>'''

STORIES = {
    'coco': ('코코나라', '하우목동항에서 전기차와 스쿠터 대여'),
    'cafe': ('달콤아재', '하고수동 바다 앞 우도땅콩 아이스크림'),
    'seomsonai': ('섬소나이', '하고수동 해변에서 톳 짬뽕 한 그릇'),
    'hundertwasser': ('훈데르트바서파크', '우도 남쪽 바닷가 미술관과 산책길'),
}
GUIDE = {
    'ko': ('우도 안내', '배시간과 요금부터 우도 여행 지도까지', '움직임 멈추기', '움직임 재생'),
    'en': ('Udo Guide', 'Ferries, fares and island map', 'Pause motion', 'Play motion'),
    'ms': ('Panduan Udo', 'Jadual feri, tambang dan peta pulau', 'Jeda gerakan', 'Mainkan animasi'),
    'ja': ('牛島ガイド', 'フェリーの時刻・料金と島の地図', '動きを止める', '再生する'),
    'zh-TW': ('牛島指南', '渡輪時刻、票價與牛島旅遊地圖', '暫停動畫', '播放動畫'),
    'zh-HK': ('牛島指南', '渡輪時間、票價及牛島旅遊地圖', '暫停動畫', '播放動畫'),
}
MUSIC = {
    'ko': ('배경 음악', '음악 켜기', '음악 끄기', '음악을 재생하지 못했어요. 다시 눌러 주세요.'),
    'en': ('Background music', 'Play music', 'Mute music', 'Music could not play. Tap to retry.'),
    'ms': ('Muzik latar', 'Mainkan muzik', 'Senyapkan muzik', 'Muzik tidak dapat dimainkan. Ketik untuk cuba lagi.'),
    'ja': ('BGM', '音楽を再生する', '音楽を止める', '音楽を再生できませんでした。もう一度押してください。'),
    'zh-TW': ('背景音樂', '播放音樂', '關閉音樂', '無法播放音樂。請再點一次。'),
    'zh-HK': ('背景音樂', '播放音樂', '關閉音樂', '未能播放音樂。請再按一次。'),
}
SUN = '''<svg class="udo-sun" viewBox="-8 -8 116 116" aria-hidden="true" width="64" height="64">
<path fill="none" stroke="#ffae13" stroke-linecap="round" stroke-width="8" d="M50 0V9M50 91V100M0 50H9M91 50H100M14.6 14.6L21 21M79 79L85.4 85.4M14.6 85.4L21 79M79 21L85.4 14.6"/>
<circle cx="50" cy="50" r="31" fill="#ffc31c"/><path fill="none" stroke="#0a3a83" stroke-width="4.8" stroke-linecap="round" d="M40 39v5m19-5v5M36 55q14 18 28 0"/></svg>'''


def family(site, opening, lang='ko'):
    name, pitch, pause, play = GUIDE[lang]
    music, listen, mute, error = MUSIC[lang]
    title, subtitle = (name, pitch) if site == 'ferry' else STORIES[site]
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
    rider = ('<img class="udo-islander" width="280" height="250" src="/assets/udo/islander.webp" alt="Ttolttol">' if site=='ferry' else '')
    width = 346 if site == 'ferry' else 280
    return f'''<div class="udo-family udo-{site}">
    {navigation(site,opening,lang)}
    <div class="udo-panorama" aria-hidden="true">
      <div class="udo-haze">
        <svg viewBox="0 0 380 100" class="udo-peak" fill="currentColor" preserveAspectRatio="none">
          <path opacity=".35" d="M0 27q29-3 60 20l60 9 73 28 88-1 41 10 58 4v3H0Z"/>
          <path d="M0 5q39-2 75 4l13 4 25-3 12 5 27-4 18 6 8 23 17 19 14 8 8 10 28-1 16 9 63 15H0Z"/>
          <path opacity=".28" fill="#fff" d="M152 11l3 26 14 29-9-32 5-15 9 17-4-19zm-60 3 1 27-14 32 9-35zm-41 3-4 20 2 8 11-23-6 6zm60 8 2 15-11 24 23-19-4-24Z"/>
        </svg>
        <svg viewBox="0 0 200 42" class="udo-hills" fill="currentColor" preserveAspectRatio="none">
          <path opacity=".48" d="M0 42Q16 32 41 32Q50 22 73 20C91 18 105 -4 128 9C154 15 157 25 200 10V42Z"/>
          <path d="M61 42Q98 27 136 26Q148 24 163 17Q184 7 200 7V42Z"/>
        </svg>
      </div>
      <div class="udo-sails">
        <svg viewBox="0 0 88 68" fill="none" width="70" height="54">
          <g class="udo-yacht"><path d="M44 6v47" stroke="#376f92" stroke-width="2"/>
          <path fill="#fffdf3" d="M39 11Q23 33 16 46h23Z"/><path fill="var(--udo-sail)" d="M48 13q21 14 24 34l-24-3Z"/>
          <path fill="#164e85" d="M12 50h63l-10 7H25Z"/><path fill="#fff" d="M12 50h63l-4 3H17Z"/>
          <path fill="#f68059" d="M45 6V0l13 4Z"/></g>
          <path stroke="white" stroke-width="2" stroke-linecap="round" d="M1 58h85M27 63h28"/></svg>
      </div>
      <div class="udo-spray"><b></b><b></b><b></b><b></b><b></b><b></b></div>
      <div class="udo-waters"></div><i></i><i></i><i></i><i></i>
      <svg class="udo-gulls" width="86" height="40" viewBox="0 0 86 40" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"><path d="M2 13q10-2 16 5 3-8 14-9m4 21q6-3 12 2 3-6 10-6m1-17q7-3 12 2 3-6 11-7"/></svg>
      <div class="udo-coast">
        <div class="udo-words"><div class="udo-title">{title}{SUN}</div><span>{subtitle}</span></div>
        <div class="udo-land"><img class="udo-plate" width="1152" height="508" src="{scene}-isle.webp" fetchpriority="high" alt="{island}">
        {rider}<div class="udo-guest"><img width="{width}" height="250" src="{scene}-still.webp" data-wave="{scene}-wave.webp" alt="{character[site]}" decoding="async"></div></div>
      </div>
    </div>
    <button type="button" class="udo-music" hidden aria-label="{music}" aria-pressed="false" data-play="{listen}" data-mute="{mute}" data-error="{error}">
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 18V6l12-3v12M8 10l12-3"/>
        <g fill="currentColor"><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/></g>
        <g><path d="M2 2l20 20" stroke="var(--music-disc)" stroke-width="5"/><path d="M2 2l20 20"/></g>
      </svg>
    </button>
    <span class="udo-music-status" role="status"></span>
    <button type="button" class="udo-motion" hidden aria-label="{pause}" data-play="{play}" data-pause="{pause}">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3 2h3v12H3zm7 0h3v12h-3z"/><path d="M4 1v14l10-7z"/></svg>
    </button></div>'''


def account_links(content, canonical):
    """Return to a known store page without forwarding visitor input."""
    def render(match):
        fragment = match[1] or ''
        destination = quote(canonical + fragment, safe='')
        label = '로그인 · 회원가입' if fragment else '로그인'
        return (f'<a class="account-link" href="https://account.udosignature.com/?returnTo={destination}" '
                'rel="nofollow noreferrer" referrerpolicy="no-referrer">'
                '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
                'stroke-width="2" stroke-linecap="round" aria-hidden="true">'
                '<circle cx="12" cy="7.5" r="4"/><path d="M4 21v-1a8 6 0 0 1 16 0v1"/></svg>'
                f'<span>{label}</span></a>')
    if '{{ORDERS}}' in content:
        label = '예약내역' if canonical.startswith(DESTINATIONS['coco']) else '주문내역'
        destination = quote(canonical, safe='')
        orders = (f'<a class="orders-link" href="https://account.udosignature.com/orders/?returnTo={destination}" '
                  'rel="nofollow noreferrer" referrerpolicy="no-referrer">'
                  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
                  'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
                  '<path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16l-4-2-4 2-4-2-4 2Z M8 8h8 M8 13h5"/></svg>'
                  f'<span>{label}</span></a>')
        content = content.replace('{{ORDERS}}', orders)
    return re.sub(r'{{ACCOUNT(#[a-z-]+)?}}', render, content)
