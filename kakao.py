"""Render direct channel links locally. No customer data or SDK is needed."""
from html import escape

BUBBLE = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C5.9 2 1 5.83 1 10.56c0 3.01 1.96 5.63 4.94 7.16l-1.19 4.31c-.11.41.29.65.62.43l5.07-3.45c.51.06 1.03.09 1.56.09 6.08 0 11-3.82 11-8.54S18.08 2 12 2Z"/></svg>'

def with_kakao(content, config, support):
    channel = escape(config['kakaoChannel'])
    label = escape(config['name']) + ' 카카오톡 1:1 상담 (새 창)'
    chat = f'href="{channel}/chat" target="_blank" rel="noopener noreferrer" title="{label}"'
    quick = (f'<a class="kakao-quick" aria-label="{label}" {chat}>{BUBBLE}'
             '<span><span class="kakao-word">카톡 </span>상담</span></a>')
    return (content.replace('{{KAKAO_QUICK}}', quick)
            .replace('{{KAKAO_SUPPORT}}', support)
            .replace('{{CHAT}}', chat).replace('{{CHANNEL}}', channel)
            .replace('{{BUBBLE}}', BUBBLE))
