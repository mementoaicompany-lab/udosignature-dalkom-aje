"""Stable Smart Store attribution, never carry through user or URL input."""
from urllib.parse import urlencode, urlsplit
import re

def product_link(url, source, placement):
    parsed=urlsplit(url)
    assert parsed.scheme=='https' and parsed.netloc=='smartstore.naver.com'
    assert not parsed.query and not parsed.fragment
    assert re.fullmatch(r'[a-z0-9_.-]{1,60}',placement)
    assert source in ('coconara','udosignature','dalkomaje','udoferry')
    return url+'?'+urlencode(dict(nt_source=source,nt_medium='website',nt_detail=placement))
