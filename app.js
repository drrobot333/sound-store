"use strict";
const $ = (s) => document.querySelector(s);
const PAGE = 40;
let data = null, cat = "all", shown = PAGE;
let cart = new Map(JSON.parse(localStorage.getItem("sori-cart") || "[]"));
const audio = new Audio();
let playingId = null, raf = null;

const money = (n) => "$" + n.toLocaleString("en-US");
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => (t.hidden = true), 2600);
}

function saveCart() {
  localStorage.setItem("sori-cart", JSON.stringify([...cart]));
  const n = cart.size, badge = $("#cartCount");
  badge.textContent = n; badge.hidden = n === 0;
  renderDrawer(); syncButtons();
}

function toggleCart(id, name, price) {
  if (cart.has(id)) { cart.delete(id); toast("장바구니에서 뺐어요"); }
  else { cart.set(id, { name, price }); toast("담았어요: " + name); }
  saveCart();
}

function syncButtons() {
  document.querySelectorAll("[data-add]").forEach((b) => {
    const inCart = cart.has(b.dataset.add);
    b.classList.toggle("in-cart", inCart);
    b.textContent = inCart ? "담김" : b.dataset.label;
  });
}

function renderDrawer() {
  const box = $("#drawerItems");
  box.innerHTML = [...cart].map(([id, v]) =>
    `<div class="drawer-item"><span class="di-name">${esc(v.name)}</span>
     <span class="di-price">${money(v.price)}</span>
     <button type="button" data-remove="${esc(id)}" aria-label="${esc(v.name)} 빼기">✕</button></div>`).join("");
  $("#drawerEmpty").hidden = cart.size > 0;
  $("#drawerTotal").textContent = money([...cart.values()].reduce((a, v) => a + v.price, 0));
  box.querySelectorAll("[data-remove]").forEach((b) =>
    b.addEventListener("click", () => { cart.delete(b.dataset.remove); saveCart(); }));
}

function openDrawer(open) {
  $("#drawer").hidden = !open; $("#backdrop").hidden = !open;
  if (open) $("#drawerClose").focus();
}

function filtered() {
  const q = $("#q").value.trim().toLowerCase();
  let items = data.items.filter((i) =>
    (cat === "all" || i.cat === cat) &&
    (!q || (i.name + " " + i.en + " " + i.kw).toLowerCase().includes(q)));
  const sort = $("#sort").value;
  if (sort === "priceAsc") items.sort((a, b) => a.price - b.price);
  if (sort === "priceDesc") items.sort((a, b) => b.price - a.price);
  if (sort === "durDesc") items.sort((a, b) => b.dur - a.dur);
  return items;
}

function waveHtml(item) {
  return `<div class="wave" data-wave="${item.id}" role="button" tabindex="0"
    aria-label="${esc(item.name)} 재생 위치 이동">` +
    item.peaks.map((p) => `<i style="height:${Math.max(6, p * 100)}%"></i>`).join("") + "</div>";
}

function renderRows() {
  const items = filtered();
  $("#resultCount").textContent = items.length + "개";
  $("#empty").hidden = items.length > 0;
  $("#more").hidden = items.length <= shown;
  $("#rows").innerHTML = items.slice(0, shown).map((i) => `
    <div class="row${playingId === i.id ? " playing" : ""}" data-row="${i.id}">
      <button class="play-btn" type="button" data-play="${i.id}"
        aria-label="${esc(i.name)} ${playingId === i.id ? "멈추기" : "듣기"}">
        ${playingId === i.id
          ? '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>'
          : '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'}
      </button>
      <div><div class="row-name">${esc(i.name)}</div><div class="row-en">${esc(i.en)}</div></div>
      ${waveHtml(i)}
      <span class="row-dur">${i.dur.toFixed(1)}초</span>
      <span class="row-price">${money(i.price)}</span>
      <button class="add-btn" type="button" data-add="${i.id}" data-label="담기"
        data-name="${esc(i.name)}" data-price="${i.price}">담기</button>
    </div>`).join("");
  document.querySelectorAll("[data-play]").forEach((b) =>
    b.addEventListener("click", () => play(b.dataset.play)));
  document.querySelectorAll("[data-add]").forEach((b) =>
    b.addEventListener("click", () =>
      toggleCart(b.dataset.add, b.dataset.name, Number(b.dataset.price))));
  document.querySelectorAll("[data-wave]").forEach((w) => {
    const seek = (e) => {
      const r = w.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, ((e.clientX ?? r.left) - r.left) / r.width));
      if (playingId !== w.dataset.wave) play(w.dataset.wave, ratio);
      else if (audio.duration) audio.currentTime = ratio * audio.duration;
    };
    w.addEventListener("click", seek);
    w.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); play(w.dataset.wave); } });
  });
  syncButtons(); paintProgress();
}

function paintProgress() {
  if (!playingId || !audio.duration) return;
  const row = document.querySelector(`[data-row="${playingId}"] .wave`);
  if (!row) return;
  const bars = row.children, on = Math.floor(audio.currentTime / audio.duration * bars.length);
  [...bars].forEach((b, i) => b.classList.toggle("on", i < on));
}

function tick() { paintProgress(); if (playingId) raf = requestAnimationFrame(tick); }

function play(id, ratio = 0) {
  if (playingId === id && ratio === 0) {
    audio.pause(); playingId = null; cancelAnimationFrame(raf); renderRows(); return;
  }
  const item = data.items.find((i) => i.id === id);
  playingId = id;
  audio.src = item.src;
  audio.addEventListener("loadedmetadata", function seek() {
    audio.removeEventListener("loadedmetadata", seek);
    if (ratio) audio.currentTime = ratio * audio.duration;
  });
  audio.play().catch(() => toast("재생이 안 돼요. 다시 눌러보세요."));
  cancelAnimationFrame(raf); tick(); renderRows();
}
audio.addEventListener("ended", () => { playingId = null; cancelAnimationFrame(raf); renderRows(); });

function renderCats() {
  const max = Math.max(...data.cats.map((c) => c.count));
  const btn = (id, name, count) =>
    `<button class="cat-btn" type="button" role="option" data-cat="${id}"
      aria-selected="${cat === id}"><span class="cb-name">${name}</span>
      <span class="cb-bar"><i style="width:${count / max * 100}%"></i></span>
      <span class="cb-count">${count}</span></button>`;
  $("#catList").innerHTML = btn("all", "전체", data.total) +
    data.cats.map((c) => btn(c.id, c.ko, c.count)).join("");
  document.querySelectorAll("[data-cat]").forEach((b) =>
    b.addEventListener("click", () => { cat = b.dataset.cat; shown = PAGE; renderCats(); renderRows(); }));
}

function renderPacks() {
  $("#packSum").textContent = money(data.sumPrice);
  $("#packOff").textContent = Math.round((1 - data.fullPack / data.sumPrice) * 100) + "% 할인";
  $("#packBar").style.width = (data.fullPack / data.sumPrice * 100) + "%";
  $("#packNote").textContent = `개별로 사면 ${money(data.sumPrice)}. ${data.total}개 전부, WAV 원본으로 받아요.`;
  const max = Math.max(...data.cats.map((c) => c.count));
  $("#catPacks").innerHTML = data.cats.map((c) => `
    <div class="cat-pack">
      <div class="cp-name">${c.ko} 팩</div>
      <div class="cp-count">${c.count}개</div>
      <div class="cp-bar"><i style="width:${c.count / max * 100}%"></i></div>
      <div class="cp-price"><s>${money(c.sum)}</s><b>${money(c.pack)}</b></div>
      <button class="cp-add" type="button" data-add="pack-${c.id}" data-label="담기"
        data-name="${c.ko} 팩 (${c.count}개)" data-price="${c.pack}">담기</button>
    </div>`).join("");
  document.querySelectorAll(".cp-add").forEach((b) =>
    b.addEventListener("click", () =>
      toggleCart(b.dataset.add, b.dataset.name, Number(b.dataset.price))));
}

function checkout() {
  if (!cart.size) { toast("장바구니가 비어 있어요"); return; }
  const cfg = window.STORE_CONFIG.polar;
  const ids = [...cart.keys()];
  // 단일 팩만 담겼고 체크아웃 링크가 있으면 바로 이동, 아니면 안내
  let url = "";
  if (ids.length === 1 && ids[0] === "pack-full") url = cfg.fullPack;
  else if (ids.length === 1 && ids[0].startsWith("pack-"))
    url = cfg.categoryPack[ids[0].slice(5)] || "";
  if (url) { location.href = url; return; }
  toast("결제 연결 전이에요. Polar 상품 링크를 넣으면 바로 열립니다.");
}

async function init() {
  data = await (await fetch("data/catalog.json")).json();
  renderPacks(); renderCats(); renderRows(); saveCart();
  $("#buyFull").addEventListener("click", () =>
    toggleCart("pack-full", `전체 팩 (${data.total}개)`, data.fullPack));
  $("#q").addEventListener("input", () => { shown = PAGE; renderRows(); });
  $("#sort").addEventListener("change", renderRows);
  $("#more").addEventListener("click", () => { shown += PAGE; renderRows(); });
  $("#cartBtn").addEventListener("click", () => openDrawer(true));
  $("#drawerClose").addEventListener("click", () => openDrawer(false));
  $("#backdrop").addEventListener("click", () => openDrawer(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") openDrawer(false); });
  $("#checkout").addEventListener("click", checkout);
}
init().catch(() => toast("목록을 불러오지 못했어요. 새로고침해 주세요."));
