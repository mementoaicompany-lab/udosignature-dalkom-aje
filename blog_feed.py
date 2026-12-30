"""Publish a small first page of attributed links and load the rest on demand."""
from datetime import date
from html import escape
import json
from pathlib import Path
import re
from urllib.parse import quote

def blog_feed(store, data_url):
    rows = json.loads((Path(__file__).parent/'assets/blog-posts.json').read_text())
    slugs = set()
    previous = date.max
    for slug, title, author, day in rows:
        assert re.fullmatch(r'[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,60}/[0-9]{8,14}', slug)
        assert slug not in slugs and title and author and date.fromisoformat(day) <= previous
        previous = date.fromisoformat(day)
        slugs.add(slug)
    assert rows
    total = len(rows)
    url = 'https://search.naver.com/search.naver?where=blog&query='+quote('우도 '+store)+'&nso=so:dd,p:all,'
    note = '체험단 후기가 포함돼 있어요.' if store == '코코나라' else '체험단 후기가 포함될 수 있어요.'
    arrow = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 19 5M6 5h13v13"/></svg>'
    links = ''.join(
        f'<li><a class="blog-entry" href="https://blog.naver.com/{slug}" target="_blank" rel="noopener noreferrer nofollow">'
        f'<b>{escape(title)}</b><span>{escape(author)}</span><time datetime="{day}">{day.replace("-",".")}</time>{arrow}</a></li>'
        for slug, title, author, day in rows[:5])
    return f'''<section class="blog-feed" data-archive="{data_url}" data-total="{total}" aria-labelledby="blog-title">
      <div class="blog-top"><div>
        <h1 id="blog-title"><span aria-hidden="true">N</span>네이버 블로그 리뷰</h1>
        <p>우도 {store} · 최신순 <strong>{total:,}편</strong> <span>{note}</span></p>
      </div></div>
      <div class="blog-tools">
        <label hidden><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input type="search" autocomplete="off" placeholder="제목 또는 작성자 검색" aria-label="블로그 후기 제목 또는 작성자 검색" aria-controls="blog-articles" maxlength="100"></label>
        <a href="#guest-book" class="blog-jump">홈페이지 후기 <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" fill="none"><path d="M12 3v17m-7-7 7 7 7-7"/></svg></a>
        <a href="{escape(url)}" rel="noopener noreferrer" target="_blank" aria-label="네이버에서 최신 글 보기 (새 창)">네이버에서 보기 {arrow}</a>
      </div>
      <ul id="blog-articles" aria-label="블로그 후기 원문 링크 (새 창)">{links}</ul>
      <p class="blog-status" role="status"></p>
      <div class="blog-pages" role="group" aria-label="블로그 리뷰 페이지" hidden>
        <button class="blog-prev" type="button" aria-controls="blog-articles" aria-label="이전 페이지" disabled><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>이전</button>
        <span class="blog-page" aria-live="polite" aria-atomic="true"></span>
        <button class="blog-next" type="button" aria-controls="blog-articles" aria-label="다음 페이지">다음<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>
      </div>
    </section>'''
