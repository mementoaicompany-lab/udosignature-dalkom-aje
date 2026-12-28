# 달콤아재 — udosignature-dalkom-aje

공개 주소: https://dalkom-aje.udosignature.com/
저장소: https://github.com/mementoaicompany-lab/udosignature-dalkom-aje
배포: GitHub Pages, main 브랜치 /docs 폴더. docs/CNAME은 이 브랜드 도메인만 가리킵니다.

## 2026-12-26 메뉴판과 매장 안내

대표 메뉴 3종은 `menu.json`의 `items`, 커피와 과자는 `extras`에서 관리합니다. 매장 가격 범위는 먹거리 기준입니다. 기념품 가격은 별도로 표기합니다. `/menu/#gifts`는 본문과 함께 내려오는 마그넷 가격표입니다. `site.config.json`의 `closures`에 있는 임시 휴무일은 한국시간 기준으로 지나면 자동으로 숨겨집니다.

커밋 전 `python3 build.py`, `python3 scripts/check.py`로 정적 페이지, 공유용 데이터, 방문 집계, 영업 정보 및 가격 일치 여부를 확인하세요. 아이콘과 화면 전환 라이브러리는 저장소에 포함했고 출처는 `assets/library-notices.txt`에 있습니다.

## 마그넷 숍

`/shop/`에서 아홉 가지 디자인을 둘러보고 선택한 수량의 합계를 확인할 수 있습니다. 주문 준비 중 상태로 개인정보 입력, 전송, 결제와 장바구니 저장 기능은 없습니다. 매장 메뉴와 대조한 상품명과 가격은 `shop-catalog.json` 한 곳에서 편집합니다. 이 목록은 메뉴판, 숍, 공개 안내 데이터에 함께 반영합니다.

상품 이미지는 운영자가 제공한 2026년 12월 27일자 달콤아재 프리미엄 자료의 네이버 메뉴용 연출 이미지입니다. 숍 상단에 AI 연출 및 실물 차이 안내를 표시합니다. 재고와 판매 가능 여부는 보장하지 않습니다.

## 메뉴 공유와 방문 안내

홈에서 메뉴를 고르면 주소 끝에 `#taste-latte` 같은 메뉴명이 남습니다. 메뉴와 가격 복사 버튼은 선택한 메뉴의 가격과 매장 위치, 메뉴판의 고정 주소를 담습니다. 방문객이 복사한 문구를 직접 공유합니다.

빌드하면 공개 본문과 함께 `/guide.json`이 갱신됩니다. WebMCP를 지원하는 브라우저에서는 `show_dalkom_menu`로 메뉴의 가격, 계절 정보, 매장 영업시간과 주소를 확인할 수 있습니다. 메뉴 복사와 조회에는 주문이나 결제 기능이 없습니다.

## 업데이트

1. src/의 정적 콘텐츠, assets/, site.config.json을 수정합니다.
2. `python3 build.py`로 docs/를 다시 만듭니다.
3. `python3 scripts/check.py`를 실행합니다.
4. 소스와 docs/를 함께 main에 커밋·푸시하면 GitHub Pages가 갱신됩니다. 검증 workflow는 읽기 권한만 사용합니다.

## SEO와 데이터

페이지별 정적 HTML, title·description·H1·canonical·구조화 데이터·sitemap·robots를 빌드합니다.
사진과 문구는 운영자 제공 기존 자료 및 확인된 매장 정보를 사용합니다. 판매량·검색순위·독점·후기 점수는 새로 주장하지 않습니다.
바깥으로 연결되는 링크는 달콤아재 전화와 네이버 지도, 블로그와 플레이스, 사진 출처와 라이선스입니다. 바뀌면 `scripts/check.py`의 링크 목록도 점검합니다.

## 2026-09-23 검색 최적화

- `site.config.json`의 공개 소유확인 태그는 네이버·Google 검색 관리에 사용합니다. 비밀번호나 API 인증정보가 아닙니다.
- `seo.content.json`에서 관리하는 Q&A는 정적 HTML과 구조화 데이터에 함께 반영합니다.
- `python3 build.py` → `python3 scripts/check.py`로 검수합니다. `docs/`는 생성물이며 원본 콘텐츠를 수정한 뒤 다시 빌드해야 합니다.
- 배포 후 `python3 scripts/indexnow.py --submit`으로 이 프로젝트의 검색 허용 URL만 네이버에 알릴 수 있습니다. 공개 페이지가 로컬 빌드와 동일한지 먼저 검사하며 수집·상위노출을 보장하지 않습니다.
- Google Search Console은 각 사이트의 sitemap.xml을 제출합니다. 일반 웹페이지에 Google Indexing API를 사용하지 않습니다.
- 키워드 조사 기준표는 `SEO-KEYWORDS.md`입니다. 메뉴와 매장 방문 질문에 맞춰 페이지를 구성합니다.


## 2026-10-24 오늘·누적 방문

- 하단 방문 수는 Firebase `brandVisitsV1/dalkom`만 읽고 씁니다. 기존 `visitors`, `ferryStatus`, 고객 안내 저장소는 변경하지 않습니다.
- 시작일 2026-10-24, 한국시간 자정 기준 브라우저별 하루 1회. 누적은 일별 방문의 합계이며 방문객 개인을 식별하지 않습니다. 이전 수치를 이관·가산하지 않습니다.
- 저장소 차단/DNT/로컬 미리보기/404는 읽기만 합니다. 브라우저 Web Locks와 로컬 저장소로 중복을 줄이며 Firebase ETag 조건부 쓰기로 동시 갱신 충돌을 재시도합니다. 응답 유실은 무조건 재시도하지 않아 이중 집계를 피합니다. 장애 시 일부 방문이 누락될 수 있습니다.
- Firebase에는 날짜와 총계 3개 필드만 보관합니다. 인증정보·개인 식별자·방문 URL을 저장하지 않습니다. 브라우저 저장소 초기화·다른 기기·의도적 호출까지 막는 인증 기반 분석 도구는 아니므로 수치는 참고용입니다.
- `assets/visitor-count.js`, `assets/visitor-count.css`, `visitor_widget.py`가 이 기능의 원본입니다. 수정 후 빌드합니다. 데이터가 없으면 첫 실제 방문부터 집계하고 통신 실패는 ‘—’로 표시합니다.
