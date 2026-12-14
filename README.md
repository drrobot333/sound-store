# 소리상점 — 자체 효과음 스토어

절차적 합성 효과음 236개를 파는 자체 스토어. 마켓플레이스 심사 없이 직접 판다.

## 구성

- `index.html` / `styles.css` / `app.js` — 스토어 웹앱 (정적 사이트)
- `data/catalog.json` — 상품 데이터 (파형 피크 포함)
- `previews/` — 미리듣기 mp3 236개 (64kbps 모노, 총 2.1MB)
- `config.js` — Polar 체크아웃 링크 자리
- `tools/build_data.py` — sfx 메타데이터에서 데이터·미리듣기 재생성
- `tools/test_cdp.mjs` — 헤드리스 크롬 동작 검증
- `docs/결제설계.md` — Polar 연결 설계

## 기능

- 236개 전부 미리듣기, 파형 바 클릭으로 위치 이동, 재생 진행 표시
- 카테고리 8종 필터(개수 바), 검색(한국어·영어·키워드), 정렬
- 전체 팩 $29, 카테고리 팩 $10~19, 개별 $3~8 장바구니
- 라이선스 안내, 다른 상품(플러그인·템플릿) 자리

## 실행

```bash
python3 -m http.server 8734 --directory .
# http://localhost:8734/
```

## 검증 (2026-12-15)

- CDP 테스트 통과: 목록 40행 렌더링, 재생 시 파형 진행 바, 종료 후 상태 복귀,
  "코인" 검색 10개, 전체 팩 담기 → 장바구니 합계 $29
- 스크린샷: screenshots/desktop.png, mobile.png, cart.png

## 남은 일

1. Polar 계정·정산 연결 (사용자 인증), 상품 9종 등록, config.js 링크 입력
2. 카테고리별 zip 제작 (파일 혜택용)
3. 배포 (GitHub Pages 가능. previews 236개 포함이라 저장소 크기 약 3MB)
4. 유입: 검색·커뮤니티·콘텐츠 채널에서 스토어로 연결
