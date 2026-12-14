// Polar 체크아웃 링크를 붙여넣으면 결제 버튼이 활성화됩니다. (docs/결제설계.md 참고)
window.STORE_CONFIG = {
  polar: {
    fullPack: "",        // 전체 팩 상품 체크아웃 링크
    categoryPack: {},    // { UI: "https://buy.polar.sh/...", Game: "..." }
    single: ""           // 개별 상품은 Polar 상품을 건별로 만들거나, 팩 위주로 운영
  }
};
