/* ============================================================
   Quiet — app logic
   ============================================================ */

const C = window.CONTENT;
const IIIF = "https://www.artic.edu/iiif/2";
const artUrl = (image_id) => `${IIIF}/${image_id}/full/843,/0/default.jpg`;

/* ---- avoid repeating recent bundled cards ---- */
const SEEN_KEY = "quiet_seen_v1", SEEN_MAX = 60;
const seenList = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"); } catch { return []; } };
function markSeen(id) {
  let s = seenList(); s.push(id);
  if (s.length > SEEN_MAX) s = s.slice(-SEEN_MAX);
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch {}
}
function pick(arr, tag) {
  const recent = seenList();
  const fresh = arr.map((v, i) => [v, i]).filter(([, i]) => !recent.includes(tag + i));
  const pool = fresh.length ? fresh : arr.map((v, i) => [v, i]);
  const [val, idx] = pool[Math.floor(Math.random() * pool.length)];
  markSeen(tag + idx);
  return val;
}

/* ---- live sources ---- */
async function liveArt() {
  const page = 1 + Math.floor(Math.random() * 1000);
  const r = await fetch(`https://api.artic.edu/api/v1/artworks?fields=id,title,artist_title,date_display,image_id,is_public_domain&limit=100&page=${page}`);
  const d = await r.json();
  const pool = (d.data || []).filter(a => a.is_public_domain && a.image_id);
  if (!pool.length) throw new Error("no art");
  const a = pool[Math.floor(Math.random() * pool.length)];
  return { kind: "art", img: artUrl(a.image_id), title: a.title,
           artist: a.artist_title || "", date: a.date_display || "",
           url: `https://www.artic.edu/artworks/${a.id}` };
}
async function liveFact() {
  const r = await fetch("https://en.wikipedia.org/api/rest_v1/page/random/summary");
  const d = await r.json();
  if (!d.extract) throw new Error("empty");
  return { kind: "fact", title: d.title, text: d.extract, url: d.content_urls?.desktop?.page };
}
async function onThisDay() {
  const now = new Date();
  const r = await fetch(`https://en.wikipedia.org/api/rest_v1/feed/onthisday/events/${now.getMonth() + 1}/${now.getDate()}`);
  const d = await r.json();
  const ev = d.events[Math.floor(Math.random() * d.events.length)];
  return { kind: "day", year: ev.year, text: ev.text, url: ev.pages?.[0]?.content_urls?.desktop?.page };
}

/* ---- bundled cards ---- */
const bundledArt = () => {
  const a = pick(C.art, "a");
  return { kind: "art", img: artUrl(a.image_id), title: a.title, artist: a.artist,
           date: a.date, url: `https://www.artic.edu/artworks/${a.id}` };
};
const stoicCard  = () => ({ kind: "stoic",  data: pick(C.stoic,  "s") });
const quoteCard  = () => ({ kind: "quote",  data: pick(C.quotes, "q") });
const wordCard   = () => ({ kind: "word",   data: pick(C.words,  "w") });
const promptCard = () => ({ kind: "prompt", data: pick(C.prompts, "p") });
const anyBundledText = () => [stoicCard, quoteCard, wordCard, promptCard][Math.floor(Math.random() * 4)]();

function preloadImg(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(src);
    im.onerror = () => rej(new Error("img fail"));
    im.src = src;
  });
}

/* ---- weighted deck; returns a fully-ready card ---- */
async function buildCard() {
  const roll = Math.random();
  try {
    if (roll < 0.20) {                       // art
      try { const c = await liveArt(); await preloadImg(c.img); return c; }
      catch { const c = bundledArt(); await preloadImg(c.img); return c; }
    }
    if (roll < 0.38) return quoteCard();      // 18%
    if (roll < 0.52) return stoicCard();      // 14%
    if (roll < 0.66) return wordCard();       // 14%
    if (roll < 0.78) return promptCard();     // 12%
    if (roll < 0.92) return await liveFact(); // 14%
    return await onThisDay();                 // 8%
  } catch {
    return anyBundledText();                   // offline / API failure
  }
}

/* ---- rendering ---- */
const esc = (s) => { const e = document.createElement("div"); e.textContent = s; return e.innerHTML; };

function render(card) {
  const el = document.createElement("div");
  el.className = "card";
  if (card.kind === "stoic") {
    el.innerHTML = `<div class="eyebrow" style="color:var(--stoic)">Stoa</div>
      <div class="body">${esc(card.data[0])}</div>
      <div class="attr">— ${esc(card.data[1])}</div>`;
  } else if (card.kind === "quote") {
    el.innerHTML = `<div class="eyebrow" style="color:var(--quote)">Reflection</div>
      <div class="body">${esc(card.data[0])}</div>
      <div class="attr">— ${esc(card.data[1])}</div>`;
  } else if (card.kind === "word") {
    el.innerHTML = `<div class="eyebrow" style="color:var(--word)">Lexicon</div>
      <div class="word-term">${esc(card.data[0])}</div>
      <div class="word-pos">${esc(card.data[1])}</div>
      <div class="word-def">${esc(card.data[2])}</div>`;
  } else if (card.kind === "prompt") {
    el.innerHTML = `<div class="eyebrow" style="color:var(--prompt)">Pause</div>
      <div class="body">${esc(card.data)}</div>`;
  } else if (card.kind === "art") {
    const cap = [card.artist, card.date].filter(Boolean).join(", ");
    el.innerHTML = `<div class="eyebrow" style="color:var(--art)">Gallery</div>
      <img class="art" src="${card.img}" alt="${esc(card.title)}">
      <div class="art-cap"><span class="art-title">${esc(card.title)}</span>${cap ? " · " + esc(cap) : ""}</div>
      ${card.url ? `<a class="src" href="${card.url}" target="_blank" rel="noopener">Art Institute of Chicago</a>` : ""}`;
  } else if (card.kind === "day") {
    el.innerHTML = `<div class="eyebrow" style="color:var(--day)">${esc(card.year)} · on this day</div>
      <div class="body small">${esc(card.text)}</div>
      ${card.url ? `<a class="src" href="${card.url}" target="_blank" rel="noopener">Wikipedia</a>` : ""}`;
  } else { // fact
    el.innerHTML = `<div class="eyebrow" style="color:var(--fact)">${esc(card.title)}</div>
      <div class="body small">${esc(card.text)}</div>
      ${card.url ? `<a class="src" href="${card.url}" target="_blank" rel="noopener">Wikipedia</a>` : ""}`;
  }
  return el;
}

function restCard() {
  const el = document.createElement("div");
  el.className = "card rest";
  el.innerHTML = `<div class="eyebrow">a pause</div>
    <div class="body small">You've seen a fair few. This is a good place to stop — the rest will keep for later.</div>`;
  return el;
}

/* ---- loop ---- */
const stage = document.getElementById("stage");
const hint = document.getElementById("hint");
let current = null, incoming = null, count = 0, restShown = false, animating = false;

async function mount(el) {
  stage.innerHTML = "";
  stage.appendChild(el);
  current = el;
  el.style.transition = "none";
  el.style.transform = "translateY(28px)";
  el.style.opacity = "0";
  requestAnimationFrame(() => {
    el.style.transition = "transform .5s cubic-bezier(.2,.7,.2,1), opacity .5s";
    el.style.transform = "translateY(0)";
    el.style.opacity = "1";
  });
  buildCard().then(c => { incoming = c; }).catch(() => {});
}

async function advance() {
  if (animating || !current) return;
  animating = true;
  count++;
  if (hint) hint.style.opacity = "0";

  const out = current;
  out.style.transition = "transform .38s cubic-bezier(.4,0,.7,.3), opacity .38s";
  out.style.transform = "translateY(-42%)";
  out.style.opacity = "0";

  let card;
  if (count % 20 === 0 && !restShown) { restShown = true; card = null; }
  else { restShown = false; card = incoming || await buildCard(); }

  const el = card ? render(card) : restCard();
  setTimeout(async () => { await mount(el); animating = false; }, 260);
}

/* ---- gestures ---- */
let startY = null, startX = null;
stage.addEventListener("touchstart", e => { startY = e.touches[0].clientY; startX = e.touches[0].clientX; }, { passive: true });
stage.addEventListener("touchmove", e => {
  if (startY === null || animating || !current) return;
  const dy = e.touches[0].clientY - startY, dx = e.touches[0].clientX - startX;
  if (Math.abs(dx) > Math.abs(dy)) return;
  if (dy < 0) {
    current.style.transition = "none";
    current.style.transform = `translateY(${dy * 0.6}px)`;
    current.style.opacity = String(Math.max(0.35, 1 + dy / 400));
  }
}, { passive: true });
stage.addEventListener("touchend", e => {
  if (startY === null || !current) { startY = null; return; }
  const dy = e.changedTouches[0].clientY - startY;
  if (dy < -70) advance();
  else if (!animating) {
    current.style.transition = "transform .3s, opacity .3s";
    current.style.transform = "translateY(0)";
    current.style.opacity = "1";
  }
  startY = null; startX = null;
}, { passive: true });

/* ---- desktop: wheel + keys ---- */
let wheelLock = false;
window.addEventListener("wheel", e => {
  if (wheelLock || Math.abs(e.deltaY) < 20) return;
  if (e.deltaY > 0) { wheelLock = true; advance(); setTimeout(() => wheelLock = false, 500); }
}, { passive: true });
window.addEventListener("keydown", e => {
  if (["ArrowUp", "ArrowDown", " ", "Enter"].includes(e.key)) { e.preventDefault(); advance(); }
});

/* ---- boot ---- */
buildCard().then(async c => { await mount(render(c)); });
setTimeout(() => { if (hint && count === 0) hint.style.opacity = "0.7"; }, 400);

/* ---- register service worker (offline) ---- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
