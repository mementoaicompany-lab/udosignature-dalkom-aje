# 2026년 12월 26일 메뉴와 방문 안내

대표 사진은 실제 제품과 해변을 보여 줍니다. 손님이 우도땅콩·한라봉·겨울 땅콩라떼를 선택하면 제품 사진과 정가, 종이 쿠폰가가 함께 바뀝니다. 메뉴판, 공유 문구와 검색 데이터는 `menu.json`의 값을 사용합니다.

네이버 지도는 매장 방문용입니다. 네이버 상품은 코코나라 차량 예약에만 연결합니다. 각 페이지의 쿠폰 안내는 같은 페이지에 있고, 결제·쿠폰 발급 기능은 제공하지 않습니다. 판매 시기와 가격 변경은 네이버 플레이스 및 매장 공지를 확인한 뒤 반영합니다.

## 이전 기록

### 2026-09-23 redesign
Reference layouts were reviewed visually; implementation uses Udo brand content and independent code.
Preserves existing SEO routes, canonical origin, Naver verification and static HTML.
Reduced-motion support, keyboard access and progressive enhancement are included.
Ferry data (where used) remain read-only and retain freshness checks.
Do not deploy any of these sources to the original coconara customer guide repository.
