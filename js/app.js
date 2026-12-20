/* Billy & Maya
   The journey, the two pocket watches, kisses that really arrive, the
   sealed letter, the secret memes, the mailbox, and the music button.
   You shouldn't need to edit this file; settings live in js/config.js. */
(() => {
  "use strict";

  const C = window.SITE_CONFIG;
  const LA = "America/Los_Angeles";
  const DAY = 864e5;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const ONLINE = Boolean(C.supabaseUrl && C.supabaseKey);
  const NAMES = { billy: "Billy", maya: "Maya" };
  const other = (who) => (who === "billy" ? "maya" : "billy");

  /* ---------- storage that never crashes (private mode etc.) ---------- */
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} }
  };
  const K = { settings: "bm-settings-v2", code: "bm-code-v1", me: "bm-me", music: "bm-music", local: "bm-local-kisses" };
  const seenKey = (who) => "bm-seen-" + who;

  let me = store.get(K.me);
  if (me !== "billy" && me !== "maya") me = null;

  let settings = { ...C.defaults };
  try {
    const cached = JSON.parse(store.get(K.settings) || "null");
    if (cached && cached.her_tz) settings = { ...settings, ...cached };
  } catch {}

  /* ---------- time-zone math (no libraries) ---------- */
  const fmtCache = new Map();
  function fmt(tz, opts) {
    const key = (tz || "") + JSON.stringify(opts);
    if (!fmtCache.has(key)) fmtCache.set(key, new Intl.DateTimeFormat("en-US", tz ? { timeZone: tz, ...opts } : opts));
    return fmtCache.get(key);
  }
  function partsIn(tz, date) {
    const o = {};
    for (const p of fmt(tz, {
      hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "long"
    }).formatToParts(date)) o[p.type] = p.value;
    return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second, wd: o.weekday };
  }
  function offsetMin(tz, date) {
    const p = partsIn(tz, date);
    const asUTC = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
    return Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 60000);
  }
  function zonedToDate(y, mo, d, h, mi, tz) {
    const guess = Date.UTC(y, mo - 1, d, h, mi);
    let t = guess - offsetMin(tz, new Date(guess)) * 60000;
    t = guess - offsetMin(tz, new Date(t)) * 60000;
    return new Date(t);
  }
  function validTz(tz) {
    try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return Boolean(tz); } catch { return false; }
  }
  const pad = (n) => String(n).padStart(2, "0");
  const herTz = () => (validTz(settings.her_tz) ? settings.her_tz : "UTC");

  /* =========================================================
     THE JOURNEY
     ========================================================= */
  const scenes = $$(".scene");

  let lastP = -1;
  function renderJourney(now) {
    const start = new Date(C.journeyStart).getTime();
    const end = new Date(settings.arrival_at).getTime();
    const left = end - now.getTime();
    const home = !(left > 0);
    let p = end > start ? (now.getTime() - start) / (end - start) : 1;
    p = home ? 1 : Math.min(1, Math.max(0, p));

    const days = Math.max(0, Math.ceil(left / DAY));
    for (const el of $$("[data-days]")) el.textContent = days;
    for (const el of $$("[data-dayword]")) el.textContent = days === 1 ? "day" : "days";
    for (const s of scenes) s.classList.toggle("is-home", home);

    if (Math.abs(p - lastP) < 0.0002) return;
    lastP = p;
    for (const s of scenes) s.style.setProperty("--p", p.toFixed(4));
  }

  /* =========================================================
     THE POCKET WATCHES
     ========================================================= */
  function partOfDay(h) {
    if (h < 1) return "just past midnight";
    if (h < 5) return "middle of the night";
    if (h < 8) return "early morning";
    if (h < 12) return "morning";
    if (h < 17) return "afternoon";
    if (h < 21) return "evening";
    return "late night";
  }
  function setWatch(col, tz, now, place, showDay) {
    const p = partsIn(tz, now);
    $(".hand-h", col).style.transform = `rotate(${((p.h % 12) * 30 + p.mi * 0.5).toFixed(1)}deg)`;
    $(".hand-m", col).style.transform = `rotate(${p.mi * 6}deg)`;
    $("[data-time]", col).textContent = `${((p.h + 11) % 12) + 1}:${pad(p.mi)}`;
    $("[data-ampm]", col).textContent = p.h < 12 ? "am" : "pm";
    const wd = showDay ? `<span class="wd">${p.wd} </span>` : "";
    $("[data-sub]", col).innerHTML = `${wd}${partOfDay(p.h)} · ${escapeHtml(place)}`;
    return p;
  }
  function gapText(now) {
    const diff = offsetMin(herTz(), now) - offsetMin(LA, now);
    if (diff === 0) return "Maya and Billy are on the same time";
    const hrs = Math.abs(diff) / 60;
    const whole = Math.floor(hrs), frac = hrs - whole;
    const n = (whole || "") + (frac === 0.5 ? "½" : frac === 0.75 ? "¾" : frac === 0.25 ? "¼" : "") || "0";
    return `Maya is <b>${n} ${hrs === 1 ? "hour" : "hours"}</b> ${diff > 0 ? "ahead of" : "behind"} Billy`;
  }
  function renderClocks(now) {
    const laP = partsIn(LA, now), herP = partsIn(herTz(), now);
    const differentDay = laP.d !== herP.d;
    setWatch($(".watch-billy"), LA, now, "LA", false);
    setWatch($(".watch-maya"), herTz(), now, settings.her_city || "on tour", differentDay);
    $("#gap").innerHTML = gapText(now);
  }

  function tick() {
    const now = new Date();
    renderJourney(now);
    renderClocks(now);
  }
  function scheduleTick() {
    tick();
    setTimeout(scheduleTick, 1000 - (Date.now() % 1000) + 5);
  }

  /* =========================================================
     DATABASE (Supabase REST, no library)
     ========================================================= */
  async function api(path, opts = {}) {
    const headers = { apikey: C.supabaseKey, "Content-Type": "application/json", ...(opts.headers || {}) };
    if (!C.supabaseKey.startsWith("sb_")) headers.Authorization = "Bearer " + C.supabaseKey;
    const res = await fetch(C.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/" + path, { ...opts, headers });
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!res.ok) throw new Error((body && body.message) || `something went wrong (${res.status})`);
    return body;
  }
  function acceptSettings(row) {
    if (!row) return;
    settings = { ...settings, ...row };
    store.set(K.settings, JSON.stringify(settings));
    lastP = -1;
    tick();
  }
  async function loadSettings() {
    if (!ONLINE) return;
    try {
      const rows = await api("settings?id=eq.1&select=her_tz,her_city,arrival_at,updated_at");
      acceptSettings(rows && rows[0]);
    } catch (e) { console.warn("Couldn't load settings:", e.message); }
  }

  /* =========================================================
     SOUND + MUSIC
     ========================================================= */
  const sfx = new Audio("assets/kiss.mp3");
  sfx.preload = "auto";
  function playSfx() {
    try {
      const a = sfx.cloneNode();
      const r = a.play();
      if (r && r.catch) r.catch(() => {});
    } catch {}
  }

  const musicBtn = $("#music-btn");
  let song = null;
  let musicWanted = store.get(K.music) !== "off";
  function setMusicUi(on) {
    musicBtn.setAttribute("aria-pressed", on ? "true" : "false");
    musicBtn.setAttribute("aria-label", on ? "Pause music" : "Play music");
  }
  function startMusic() {
    if (!song) {
      song = new Audio(C.music);
      song.loop = true;
      song.volume = typeof C.musicVolume === "number" ? C.musicVolume : 0.45;
      song.addEventListener("pause", () => setMusicUi(false));
      song.addEventListener("play", () => setMusicUi(true));
    }
    const r = song.play();
    if (r && r.catch) r.catch(() => setMusicUi(false));
  }
  if (C.music) {
    musicBtn.hidden = false;
    setMusicUi(false);
    musicBtn.addEventListener("click", () => {
      if (song && !song.paused) { song.pause(); musicWanted = false; store.set(K.music, "off"); }
      else { musicWanted = true; store.set(K.music, "on"); startMusic(); }
    });
    // browsers only allow sound after a tap, so the song starts on the first one
    const firstTouch = (e) => {
      if (e.target && e.target.closest && e.target.closest("#music-btn")) return;
      window.removeEventListener("pointerdown", firstTouch, true);
      window.removeEventListener("keydown", firstTouch, true);
      if (musicWanted) startMusic();
    };
    window.addEventListener("pointerdown", firstTouch, true);
    window.addEventListener("keydown", firstTouch, true);
  }

  /* =========================================================
     KISSES
     ========================================================= */
  const kissWrap = $(".kiss-wrap");
  const kissBody = $(".kissbody");
  const sealBox = $("#seal-box");
  let kissTimer = 0;
  let myCount = 0;

  function renderCount() {
    $("#kiss-count").textContent = `${myCount} ${myCount === 1 ? "kiss" : "kisses"} sent`;
  }

  // one heart flying from `from` to the other person, in every scene
  function flyHeart(from, mine) {
    const to = other(from);
    for (const s of scenes) {
      const g = document.createElement("div");
      g.innerHTML =
        `<div class="travel" style="--x0:var(--${from}-x);--y0:var(--${from}-y);--x2:var(--${to}-x);--y2:var(--${to}-y)"><img class="hop" src="assets/heart.webp" alt=""></div>` +
        '<img class="rise r1" src="assets/heart.webp" alt=""><img class="rise r2" src="assets/heart.webp" alt=""><img class="rise r3" src="assets/heart.webp" alt="">';
      $(".flights", s).appendChild(g);
      setTimeout(() => g.remove(), 2700);
      s.classList.add("is-kissing");
    }
    if (mine) {
      const ring = document.createElement("span");
      ring.className = "ring";
      sealBox.prepend(ring);
      setTimeout(() => ring.remove(), 1100);
      kissBody.classList.remove("stamp");
      void kissBody.offsetWidth;   // restart the press animation
      kissBody.classList.add("stamp");
      kissWrap.classList.add("is-sent");
    }
    playSfx();
    clearTimeout(kissTimer);
    kissTimer = setTimeout(() => {
      for (const s of scenes) s.classList.remove("is-kissing");
      kissWrap.classList.remove("is-sent");
    }, 2600);
  }

  let pendingSend = false;
  function sendKiss() {
    if (!me) { pendingSend = true; openWho(); return; }
    flyHeart(me, true);
    checkStreak();
    myCount += 1;
    renderCount();
    if (ONLINE) {
      api("kisses", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ sender: me })
      }).catch((e) => console.warn("Kiss didn't save:", e.message));
    } else {
      store.set(K.local, String(myCount));
    }
  }
  $("#kiss-btn").addEventListener("click", sendKiss);

  async function loadCount() {
    if (!me) { myCount = 0; renderCount(); return; }
    if (!ONLINE) { myCount = Number(store.get(K.local)) || 0; renderCount(); return; }
    try {
      const counts = await api("rpc/kiss_counts", { method: "POST", body: "{}" });
      myCount = Math.max(myCount, Number(counts && counts[me]) || 0);
      renderCount();
    } catch (e) { console.warn("Couldn't load kiss count:", e.message); }
  }

  /* ---------- secret: 10 quick presses in a row shows a meme ---------- */
  let streak = 0, lastPress = 0, memeUp = false;
  function checkStreak() {
    const now = Date.now();
    streak = now - lastPress < 800 ? streak + 1 : 1;
    lastPress = now;
    if (streak < 10 || memeUp) return;
    streak = 0;
    memeUp = true;
    const pick = 1 + Math.floor(Math.random() * 3);
    for (const s of scenes) {
      const m = document.createElement("div");
      m.className = "meme";
      m.innerHTML = `<img class="m${pick}" src="assets/meme${pick}.webp" alt="">`;
      $(".meme-layer", s).appendChild(m);
      setTimeout(() => m.remove(), 5000);
    }
    setTimeout(() => { memeUp = false; }, 5000);
  }

  /* =========================================================
     THE SEALED LETTER — kisses that arrived while you were away
     ========================================================= */
  let cursor = null;          // newest kiss from them that we know about
  let letterRows = [];        // kisses waiting in the letter
  let cameBack = false;       // page was hidden and is visible again

  function clockStr(d) {
    return fmt(null, { hour: "numeric", minute: "2-digit" }).format(d).toLowerCase().replace(/\s/g, "");
  }
  function whenStr(d) {
    const today = new Date();
    const sameDay = d.toDateString() === today.toDateString();
    return (sameDay ? "" : fmt(null, { weekday: "short" }).format(d) + " ") + clockStr(d);
  }
  function letterSub(rows) {
    const ds = rows.map((r) => new Date(r.created_at));
    let when;
    if (ds.length === 1) when = whenStr(ds[0]);
    else if (ds.length <= 3) when = ds.slice(0, -1).map(whenStr).join(", ") + " & " + whenStr(ds[ds.length - 1]);
    else when = `first at ${whenStr(ds[0])} · latest at ${whenStr(ds[ds.length - 1])}`;
    return `from ${NAMES[other(me)]} · ${when}`;
  }
  function renderLetter() {
    for (const s of scenes) {
      const layer = $(".letter-layer", s);
      if (!letterRows.length) { layer.innerHTML = ""; continue; }
      const n = letterRows.length;
      layer.innerHTML =
        '<div class="letter-bg"><div class="scrap letter">' +
        '<img class="lseal" src="assets/letter-seal.svg" alt="" aria-hidden="true">' +
        `<div class="ltitle">${n === 1 ? "a kiss arrived" : n + " kisses arrived"}<br>while you were away</div>` +
        `<div class="lsub">${escapeHtml(letterSub(letterRows))}</div>` +
        '<button type="button" class="break-seal">break the seal</button>' +
        "</div></div>";
    }
  }
  function breakSeal() {
    const n = letterRows.length;
    if (!n) return;
    cursor = letterRows[n - 1].created_at;
    store.set(seenKey(me), cursor);
    letterRows = [];
    renderLetter();
    const them = other(me);
    for (let i = 0; i < Math.min(n, 5); i++) setTimeout(() => flyHeart(them, false), i * 280);
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest(".break-seal")) breakSeal();
  });

  async function fetchTheirKisses(after) {
    const them = other(me);
    let q = `kisses?select=created_at&sender=eq.${them}&order=created_at.asc&limit=500`;
    if (after) q += `&created_at=gt.${encodeURIComponent(after)}`;
    return (await api(q)) || [];
  }

  // on load: anything they sent since you last looked becomes a letter
  async function loadLetter() {
    if (!ONLINE || !me) return;
    try {
      const seen = store.get(seenKey(me));
      const rows = await fetchTheirKisses(seen);
      cursor = rows.length ? rows[rows.length - 1].created_at : seen;
      if (!cursor) { cursor = new Date().toISOString(); }
      letterRows = rows;
      renderLetter();
    } catch (e) { console.warn("Couldn't check for kisses:", e.message); }
  }

  // while the page is open: their kisses fly in live
  async function pollKisses() {
    if (!ONLINE || !me || !cursor || document.hidden) return;
    try {
      const rows = await fetchTheirKisses(cursor);
      if (!rows.length) { cameBack = false; return; }
      cursor = rows[rows.length - 1].created_at;
      if (letterRows.length || cameBack) {
        letterRows = letterRows.concat(rows);
        renderLetter();
      } else {
        store.set(seenKey(me), cursor);
        const them = other(me);
        rows.slice(-5).forEach((_, i) => setTimeout(() => flyHeart(them, false), i * 280));
      }
      cameBack = false;
      loadCount();
    } catch (e) { console.warn("Couldn't check for kisses:", e.message); }
  }

  /* =========================================================
     WHO'S HERE (asked once per phone/computer)
     ========================================================= */
  const whoDlg = $("#who");
  function openWho() { if (!whoDlg.open) whoDlg.showModal(); }
  whoDlg.addEventListener("cancel", (e) => { if (!me) e.preventDefault(); });
  for (const b of $$(".pick-btn", whoDlg)) {
    b.addEventListener("click", () => {
      const changed = me !== b.dataset.me;
      me = b.dataset.me;
      store.set(K.me, me);
      whoDlg.close();
      if (changed) { letterRows = []; cursor = null; myCount = 0; renderLetter(); loadCount(); loadLetter(); }
      if (pendingSend) { pendingSend = false; sendKiss(); }
    });
  }
  $("#who-btn").addEventListener("click", openWho);

  /* =========================================================
     EDIT (locked behind the code word)
     ========================================================= */
  const dlg = $("#edit");
  const steps = { unlock: $("#unlock-form"), settings: $("#settings-form"), offline: $("#offline-note") };
  let code = store.get(K.code) || "";

  function show(step) { for (const [k, el] of Object.entries(steps)) el.hidden = k !== step; }
  function fillForm() {
    $("#f-tz").value = settings.her_tz || "";
    $("#f-place").value = settings.her_city || "";
    const p = partsIn(LA, new Date(settings.arrival_at));
    $("#f-date").value = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
    $("#f-time").value = `${pad(p.h)}:${pad(p.mi)}`;
    $("#save-status").textContent = "";
  }
  function fillTzList() {
    const list = $("#tz-list");
    if (list.childElementCount) return;
    let zones = [];
    try { zones = Intl.supportedValuesOf("timeZone"); } catch { zones = []; }
    const frag = document.createDocumentFragment();
    for (const z of zones) { const o = document.createElement("option"); o.value = z; frag.appendChild(o); }
    list.appendChild(frag);
  }
  async function openEditor() {
    if (!ONLINE) { show("offline"); dlg.showModal(); return; }
    fillTzList();
    $("#unlock-status").textContent = "";
    show("unlock");
    dlg.showModal();
    if (code) {
      $("#unlock-status").textContent = "checking…";
      try {
        if (await api("rpc/check_code", { method: "POST", body: JSON.stringify({ p_code: code }) })) {
          fillForm(); show("settings"); return;
        }
      } catch {}
      code = ""; store.del(K.code);
      $("#unlock-status").textContent = "";
    }
    $("#code-input").value = "";
    $("#code-input").focus();
  }
  $("#edit-btn").addEventListener("click", openEditor);
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest("[data-close]")) dlg.close();
  });

  steps.unlock.addEventListener("submit", async (e) => {
    e.preventDefault();
    const tryCode = $("#code-input").value.trim();
    const status = $("#unlock-status");
    status.textContent = "checking…";
    try {
      const ok = await api("rpc/check_code", { method: "POST", body: JSON.stringify({ p_code: tryCode }) });
      if (!ok) { status.textContent = "nope, that's not it"; return; }
      code = tryCode;
      if ($("#remember").checked) store.set(K.code, code);
      fillForm(); show("settings");
    } catch (err) { status.textContent = err.message; }
  });
  $("#use-my-tz").addEventListener("click", () => {
    try { $("#f-tz").value = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
  });
  $("#forget-code").addEventListener("click", () => {
    code = ""; store.del(K.code);
    show("unlock"); $("#code-input").value = "";
    $("#unlock-status").textContent = "forgotten on this device";
  });
  steps.settings.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = $("#save-status");
    const tz = $("#f-tz").value.trim();
    if (!validTz(tz)) { status.textContent = "pick a time zone from the list (like Europe/Paris)"; return; }
    const [y, mo, d] = $("#f-date").value.split("-").map(Number);
    const [h, mi] = $("#f-time").value.split(":").map(Number);
    if (!y || Number.isNaN(h)) { status.textContent = "check the landing date and time"; return; }
    const arrival = zonedToDate(y, mo, d, h, mi, LA).toISOString();
    status.textContent = "saving…";
    try {
      const row = await api("rpc/update_settings", {
        method: "POST",
        body: JSON.stringify({
          p_code: code,
          p_city: $("#f-place").value.trim(),
          p_note: settings.her_note || "",
          p_tz: tz,
          p_arrival: arrival
        })
      });
      acceptSettings(Array.isArray(row) ? row[0] : row);
      status.textContent = "saved ✓";
      setTimeout(() => dlg.open && dlg.close(), 700);
    } catch (err) { status.textContent = err.message; }
  });

  /* ---------- helpers ---------- */
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* =========================================================
     THE MAILBOX — Billy's letters (listed in js/letters.js)
     ========================================================= */
  const LETTERS = (window.LETTERS || []).filter((l) => l && l.id && (l.image || (l.card && l.flower)));
  const K_READ = "bm-letters-read";
  const readIds = new Set();
  try {
    const saved = JSON.parse(store.get(K_READ) || "null");
    for (const id of Array.isArray(saved) ? saved : window.LETTERS_ALREADY_READ || []) readIds.add(id);
  } catch {}
  const saveRead = () => store.set(K_READ, JSON.stringify([...readIds]));

  const room = $("#mailroom");
  const dip = $("#dip");
  const reader = $("#reader");
  const noteImg = $("#note-letter");
  const notePhoto = $("#note-photo");
  const rGlow = $("#r-glow");
  const photoSave = $("#photo-save");
  const photoTap = $("#photo-tap");
  let photoFile = null;
  const pastBox = $("#past");
  const envBtn = $("#mr-env");
  const badge = $("#mail-badge");

  function makeSound(src) { const a = new Audio(src); a.preload = "auto"; return a; }
  const sounds = {
    open: makeSound("assets/mailbox-open.mp3"),
    close: makeSound("assets/mailbox-close.mp3"),
    boardOpen: makeSound("assets/board-open.mp3"),
    boardClose: makeSound("assets/board-close.mp3"),
    letter: makeSound("assets/letter.mp3"),   // seal pop, paper rustle, little chime
    shimmer: makeSound("assets/flower-shimmer.mp3")   // as the tulip comes out of the envelope
  };
  function play(a) {
    try { a.currentTime = 0; const r = a.play(); if (r && r.catch) r.catch(() => {}); } catch {}
  }

  const unread = () => LETTERS.filter((l) => !readIds.has(l.id));
  const opened = () => LETTERS.filter((l) => readIds.has(l.id));

  function renderMail() {
    const n = unread().length;
    badge.hidden = n === 0;
    badge.textContent = n > 9 ? "9+" : String(n);
    $("#mailbox-btn").setAttribute("aria-label", n ? `Open the mailbox, ${n} new ${n === 1 ? "letter" : "letters"}` : "Open the mailbox");
    $("#mr-spot").hidden = n === 0;
    envBtn.classList.remove("is-taken");
    $("#mr-count").textContent = opened().length;
    const list = $("#past-list");
    list.innerHTML = "";
    if (!opened().length) list.innerHTML = '<p class="past-empty inked">nothing here yet ♥</p>';
    for (const l of opened()) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "past-row tapbtn";
      // a flower letter shows just the tulip's head (blinking); the rest show the seal
      const thumb = l.thumb
        ? `<span class="thumb thumb-card" aria-hidden="true"><img src="${escapeHtml(l.thumb)}" alt=""></span>`
        : l.photo
        ? `<span class="thumb thumb-photo" aria-hidden="true"><img src="${escapeHtml(l.photo)}" alt=""></span>`
        : l.kind === "flower"
        ? `<span class="thumb" aria-hidden="true"><img src="${escapeHtml(l.head || l.flower)}" alt=""><img class="f-blink" src="${escapeHtml(l.headBlink || l.head || l.flower)}" alt=""></span>`
        : '<img src="assets/wax-seal.png" alt="" aria-hidden="true">';
      b.innerHTML = `${thumb}<span><span class="when">${escapeHtml(l.date || "")}</span><span class="title">${escapeHtml(l.title || "")}</span></span>`;
      b.addEventListener("click", () => openLetter(l, false));
      list.appendChild(b);
    }
  }

  // a quick dip to dark around a change of scene
  let dipTimers = [];
  function dipThrough(swap) {
    dipTimers.forEach(clearTimeout);
    dip.hidden = false;
    dip.className = "dip in";
    dipTimers = [
      setTimeout(() => { swap(); dip.className = "dip out"; }, 270),
      setTimeout(() => { dip.hidden = true; dip.className = "dip"; }, 610)
    ];
  }
  const mailBtn = $("#mailbox-btn");
  let opening = false;
  function openMailbox() {
    if (!room.hidden || opening) return;
    opening = true;
    play(sounds.open);
    // the press bounce + heart ring, then a beat before the dip so you see it
    const ring = document.createElement("span");
    ring.className = "ring";
    mailBtn.prepend(ring);
    setTimeout(() => ring.remove(), 1100);
    mailBtn.classList.remove("stamp");
    void mailBtn.offsetWidth;
    mailBtn.classList.add("stamp");
    renderMail();
    setTimeout(() => { opening = false; mailBtn.classList.remove("stamp"); }, 900);
    setTimeout(() => dipThrough(() => {
      room.hidden = false;
      document.documentElement.style.overflow = "hidden";
      $("#mr-back").focus({ preventScroll: true });
    }), 260);
  }
  function closeMailbox() {
    if (room.hidden) return;
    play(sounds.close);
    dipThrough(() => {
      room.hidden = true;
      room.classList.remove("is-reading");
      reader.hidden = true;
      pastBox.hidden = true;
      document.documentElement.style.overflow = "";
      $("#mailbox-btn").focus({ preventScroll: true });
    });
  }
  mailBtn.addEventListener("click", openMailbox);
  document.addEventListener("touchstart", () => {}, { passive: true });
  $("#mr-back").addEventListener("click", closeMailbox);

  // previous mail: the wooden board
  let pastLeaving = false;
  function openPast() {
    play(sounds.boardOpen);
    pastBox.classList.remove("leaving");
    pastBox.hidden = false;
  }
  function closePast() {
    if (pastBox.hidden || pastLeaving) return;
    pastLeaving = true;
    play(sounds.boardClose);
    pastBox.classList.add("leaving");
    setTimeout(() => { pastBox.hidden = true; pastBox.classList.remove("leaving"); pastLeaving = false; }, 420);
  }
  $("#mr-pastbtn").addEventListener("click", openPast);
  $("#past-x").addEventListener("click", closePast);
  pastBox.addEventListener("click", (e) => { if (e.target === pastBox) closePast(); });

  // size the letter to fit the screen and work out where it sits inside the envelope
  function sizeReader(letter) {
    // mini letters list their own size, so the shape is right before the image loads
    const r = letter && letter.w && letter.h ? letter.h / letter.w
      : noteImg.naturalWidth ? noteImg.naturalHeight / noteImg.naturalWidth : 4 / 3;
    const vw = window.innerWidth, vh = window.innerHeight;
    const maxW = letter && letter.mini ? 560 : 760;
    const lw = Math.min(vw * 0.92, maxW, (vh * 0.86) / r), lh = lw * r;
    const ew = Math.min(vw * 0.8, 480), eh = ew * 0.62;
    const s0 = Math.min((0.8 * eh) / lh, (0.8 * ew) / lw);
    const set = (k, v) => reader.style.setProperty(k, v);
    set("--lw", lw.toFixed(1) + "px"); set("--lh", lh.toFixed(1) + "px");
    set("--ew", ew.toFixed(1) + "px"); set("--s0", s0.toFixed(4));
    set("--dy0", (eh * 0.04).toFixed(1) + "px"); set("--dy1", (-eh * 0.55).toFixed(1) + "px");
    set("--fx", "0px"); set("--fy", "0px");
    if (letter && letter.photo) layoutPhoto(letter, r, vw, vh, ew, eh);
    return ew;
  }

  // a letter with a photo: side by side on wide screens, stacked on phones
  function layoutPhoto(letter, r, vw, vh, ew, eh) {
    const pr = letter.ph / letter.pw;
    const btnH = vw >= 900 ? 56 : 52, tapH = 40;
    let lw, pw, lx, ly, px, py, by;
    if (vw >= 900 && vw / vh > 1.2) {
      lw = Math.min(680, vw * 0.47); pw = Math.min(440, vw * 0.3);
      const k = Math.min(1, (vh * 0.62) / (lw * r), (vh * 0.55) / (pw * pr));
      lw *= k; pw *= k;
      const gap = Math.min(60, vw * 0.04), x0 = (vw - (lw + gap + pw)) / 2;
      lx = x0 + lw / 2 - vw / 2; ly = -vh * 0.033;
      px = x0 + lw + gap + pw / 2 - vw / 2; py = -vh * 0.055;
      by = vh / 2 + py + (pw * pr) / 2 + 40;
    } else {
      lw = Math.min(vw * 0.92, 560); pw = Math.min(vw * 0.77, 420);
      const stack = () => lw * r + 24 + pw * pr + 30 + btnH + tapH;
      const k = Math.min(1, (vh * 0.9) / stack());
      lw *= k; pw *= k;
      const top = (vh - stack()) / 2;
      lx = 0; ly = top + (lw * r) / 2 - vh / 2;
      px = 6; py = top + lw * r + 24 + (pw * pr) / 2 - vh / 2;
      by = top + lw * r + 24 + pw * pr + 30;
    }
    const lh = lw * r, ph = pw * pr;
    const set = (el, k, v) => el.style.setProperty(k, v);
    set(reader, "--lw", lw.toFixed(1) + "px"); set(reader, "--lh", lh.toFixed(1) + "px");
    set(reader, "--s0", Math.min((0.8 * eh) / lh, (0.8 * ew) / lw).toFixed(4));
    set(reader, "--fx", lx.toFixed(1) + "px"); set(reader, "--fy", ly.toFixed(1) + "px");
    set(notePhoto, "--pw", pw.toFixed(1) + "px"); set(notePhoto, "--ph", ph.toFixed(1) + "px");
    set(notePhoto, "--s0", Math.min((0.8 * eh) / ph, (0.8 * ew) / pw).toFixed(4));
    set(notePhoto, "--dy1", (-eh * 0.42).toFixed(1) + "px");
    set(notePhoto, "--fx", px.toFixed(1) + "px"); set(notePhoto, "--fy", py.toFixed(1) + "px");
    set(notePhoto, "--fr", "3deg");
    photoSave.style.left = (vw / 2 + px).toFixed(1) + "px";
    photoSave.style.top = by.toFixed(1) + "px";
    photoTap.style.top = (by + btnH + 32).toFixed(1) + "px";
  }

  const letterEnv = $("#letter-env");
  const fstage = $("#fstage");
  const fReveal = $("#f-reveal");
  const fRead = $("#f-read");
  let fPhase = null, fReady = false, fTimer = 0, shimmerTimer = 0;

  // the flower stage is laid out for a 390 x 844 phone and scaled to fit
  function openFlower(letter, fromWood) {
    for (const img of $$(".f-cardimg", fstage)) img.src = letter.card;
    for (const img of $$(".f-open", fstage)) img.src = letter.flower;
    for (const img of $$(".f-blink", fstage)) img.src = letter.flowerBlink || letter.flower;
    const vw = window.innerWidth, vh = window.innerHeight;
    const k = Math.min(vw / 390, vh / 844, 1.4);
    fstage.style.setProperty("--k", k.toFixed(3));
    if (fromWood) {
      // the big envelope starts exactly where the one on the wood is
      const box = $("#closedenv").getBoundingClientRect();
      const rect = room.getBoundingClientRect();
      fstage.style.setProperty("--rx", ((box.left + box.width / 2 - (rect.left + rect.width / 2)) / k).toFixed(1) + "px");
      fstage.style.setProperty("--rd", ((box.top + box.height / 2 - (rect.top + rect.height / 2)) / k).toFixed(1) + "px");
      fstage.style.setProperty("--rs", (box.width / (312 * k)).toFixed(3));
      envBtn.classList.add("is-taken");
      reader.classList.add("frombox");
    } else {
      fstage.style.setProperty("--rx", "0px");
      fstage.style.setProperty("--rd", "30px");
      fstage.style.setProperty("--rs", "0.9");
    }
    letterEnv.hidden = true;
    fRead.hidden = true;
    fReveal.hidden = false;
    fstage.hidden = false;
    fPhase = "reveal";
    fReady = false;
    clearTimeout(fTimer);
    fTimer = setTimeout(() => { fReady = true; }, 3300);
    clearTimeout(shimmerTimer);
    shimmerTimer = setTimeout(() => { if (fPhase === "reveal") play(sounds.shimmer); }, 1850);
  }
  function flowerToRead() {
    // on big screens the card grows past phone size so it's easy to read
    const k = Number(fstage.style.getPropertyValue("--k")) || 1;
    const kr = Math.max(1, Math.min((window.innerWidth * 0.62) / (350 * k), (window.innerHeight * 0.62) / (255 * k), 1.8));
    const ts = Math.sqrt(kr);
    const set = (n, v) => fstage.style.setProperty(n, v);
    const cy = (kr - 1) * 60;   // nudge the bigger group down so the tulip clears the top
    set("--kr", kr.toFixed(3));
    set("--cy", cy.toFixed(1) + "px");
    set("--ts", (0.85 * ts).toFixed(3));
    set("--tx", (175 * kr - 65 * ts).toFixed(1) + "px");
    set("--ty", (cy - 127.5 * kr - 22.5 * ts).toFixed(1) + "px");
    set("--gy", (cy - 127.5 * kr - 2.5 * ts).toFixed(1) + "px");
    set("--tapy", (422 + cy + 127.5 * kr + 34).toFixed(0) + "px");
    fReveal.hidden = true;
    fRead.hidden = false;
    fPhase = "read";
    fReady = false;
    clearTimeout(fTimer);
    fTimer = setTimeout(() => { fReady = true; }, 600);
  }

  let reading = null, closingTimer = 0;
  function openLetter(letter, fromWood) {
    reading = letter;
    room.classList.add("is-reading");
    reader.classList.remove("frombox", "closing");
    setupPhoto({});
    clearTimeout(shimmerTimer);
    rGlow.hidden = true;
    if (letter.kind === "flower") {
      clearTimeout(closingTimer);
      openFlower(letter, fromWood);
      void reader.offsetWidth;
      reader.hidden = false;
      play(sounds.letter);
      return;
    }
    fstage.hidden = true;
    letterEnv.hidden = false;
    fPhase = null;
    clearTimeout(closingTimer);
    noteImg.src = letter.image;
    setupPhoto(letter);
    rGlow.hidden = !letter.glow;
    if (letter.glow) {
      // the flower's shimmer, as the letter comes out of the envelope
      shimmerTimer = setTimeout(() => {
        if (reading === letter && !reader.classList.contains("closing")) play(sounds.shimmer);
      }, fromWood ? 1300 : 600);
    }
    const ew = sizeReader(letter);
    reader.classList.remove("frombox", "closing");
    if (fromWood) {
      // start the big envelope exactly where the one on the wood is, then let it rise
      const box = $("#closedenv").getBoundingClientRect();
      const rect = room.getBoundingClientRect();
      reader.style.setProperty("--rx", (box.left + box.width / 2 - (rect.left + rect.width / 2)).toFixed(1) + "px");
      reader.style.setProperty("--rd", (box.top + box.height / 2 - (rect.top + rect.height / 2)).toFixed(1) + "px");
      reader.style.setProperty("--rs", (box.width / ew).toFixed(3));
      envBtn.classList.add("is-taken");
      reader.classList.add("frombox");
    }
    void reader.offsetWidth;   // restart the animations
    reader.hidden = false;
    play(sounds.letter);
  }
  function setupPhoto(letter) {
    const has = !!letter.photo;
    notePhoto.hidden = photoSave.hidden = photoTap.hidden = !has;
    photoFile = null;
    if (!has) return;
    notePhoto.src = letter.photo;
    notePhoto.alt = letter.photoAlt || "A photo from Billy";
    // fetch it now, so tapping save can open the share sheet straight away
    fetch(letter.photo).then((r) => r.blob()).then((b) => {
      if (reading === letter) photoFile = new File([b], letter.photo.split("/").pop(), { type: b.type || "image/jpeg" });
    }).catch(() => {});
  }
  // save image: the share sheet on phones (it has Save Image), a download elsewhere
  photoSave.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!reading || !reading.photo) return;
    if (photoFile && navigator.canShare && navigator.canShare({ files: [photoFile] })) {
      navigator.share({ files: [photoFile] }).catch(() => {});
      return;
    }
    const a = document.createElement("a");
    a.href = reading.photo;
    a.download = reading.photo.split("/").pop();
    document.body.appendChild(a); a.click(); a.remove();
  });

  // it only counts as read once she closes it
  function closeLetter() {
    if (reader.hidden || reader.classList.contains("closing")) return;
    reader.classList.add("closing");
    closingTimer = setTimeout(() => {
      reader.hidden = true;
      fstage.hidden = true;
      fPhase = null;
      room.classList.remove("is-reading");
      reader.classList.remove("closing", "frombox");
      if (reading && !readIds.has(reading.id)) { readIds.add(reading.id); saveRead(); }
      reading = null;
      renderMail();
    }, 500);
  }
  envBtn.addEventListener("click", () => { const n = unread(); if (n.length) openLetter(n[0], true); });
  reader.addEventListener("click", () => {
    if (fPhase) {
      if (!fReady) return;
      if (fPhase === "reveal") { flowerToRead(); return; }
    }
    closeLetter();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || room.hidden) return;
    if (!reader.hidden) { if (fPhase === "reveal") flowerToRead(); else if (!fPhase || fReady) closeLetter(); }
    else if (!pastBox.hidden) closePast();
    else closeMailbox();
  });
  renderMail();

  /* ---------- go ---------- */
  scheduleTick();
  renderCount();
  loadSettings();
  if (!me) openWho();
  else { loadCount(); loadLetter(); }
  setInterval(loadSettings, 60000);
  setInterval(pollKisses, 15000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    cameBack = true;
    loadSettings();
    pollKisses();
  });
})();
