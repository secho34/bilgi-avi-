// =====================================================================
//  Bilgi Avı — oyun akışı ve ekranlar
// =====================================================================
(() => {
  const ROUND = 10, TIME = 15, LETTERS = ["A", "B", "C", "D"];
  const JOKER_PRICE = 30;
  const $ = id => document.getElementById(id);
  const P = window.Progress, store = P.store;

  let best = store.get("best", {});
  let soundOn = store.get("sound", true);

  // ---------- Ses (Web Audio, dosya gerektirmez) ----------
  let actx;
  function tone(freq, dur, type = "sine", delay = 0, vol = .15) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
    } catch {}
  }
  const sfx = {
    click: () => tone(600, .06, "triangle"),
    ok: () => { tone(660, .12, "triangle"); tone(880, .18, "triangle", .1); },
    bad: () => tone(180, .3, "sawtooth", 0, .08),
    tick: () => tone(1000, .04, "square", 0, .05),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, "triangle", i * .12)),
    coin: () => { tone(988, .08, "square", 0, .06); tone(1319, .25, "square", .08, .06); },
  };
  const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

  // ---------- Yardımcılar ----------
  const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ALL_CATS = () => [...CATEGORIES, ...(window.PREMIUM_CATEGORIES || [])];
  const catById = id => ALL_CATS().find(c => c.id === id);
  const isPremium = id => (window.PREMIUM_CATEGORIES || []).some(c => c.id === id);
  const qKey = q => q.q + (q.e || "");
  const MIXED = { id: "karisik", name: "Karışık", icon: "🎲", color: "#c026d3" };
  const catName = id => id === MIXED.id ? MIXED.name : catById(id).name;
  function show(id) { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id)); }

  // Altın göstergeleri
  function renderCoins() {
    document.querySelectorAll(".coin-val").forEach(el => el.textContent = P.coins);
    document.querySelectorAll(".coin-pill").forEach(el => { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); });
  }
  P.onChange(renderCoins);

  // Kısa onay / seçim kutusu
  function dialog({ icon, title, text, buttons }) {
    return new Promise(resolve => {
      const m = $("dialog");
      $("dlgIcon").textContent = icon || "";
      $("dlgTitle").textContent = title; $("dlgText").textContent = text || "";
      const box = $("dlgBtns"); box.innerHTML = "";
      buttons.forEach(b => {
        const el = document.createElement("button");
        el.className = "btn small " + (b.cls || "ghost"); el.textContent = b.label; el.disabled = !!b.disabled;
        el.onclick = () => { m.classList.remove("open"); resolve(b.value); };
        box.appendChild(el);
      });
      m.classList.add("open");
    });
  }

  // ---------- Menü ----------
  function renderMenu() {
    const grid = $("catGrid"); grid.innerHTML = "";
    [MIXED, ...ALL_CATS()].forEach(c => {
      const b = document.createElement("button");
      const locked = isPremium(c.id) && !P.isUnlocked(c.id);
      b.className = "cat" + (c === MIXED ? " mixed" : "") + (locked ? " locked" : "") + (isPremium(c.id) ? " premium" : "");
      const bs = locked ? `🔒 ${c.price} 🪙 ile aç` : best[c.id] ? `En iyi: ${best[c.id]}` : "Henüz oynanmadı";
      b.innerHTML = `<div class="ic" style="background:${c === MIXED ? "rgba(255,255,255,.2)" : c.color + "33"}">${c.icon}</div>
                     <div><div class="nm">${c.name}</div><div class="best">${bs}</div></div>`;
      b.onclick = () => { sfx.click(); locked ? askUnlock(c) : start(c.id); };
      grid.appendChild(b);
    });
    const total = Object.values(QUESTIONS).reduce((s, q) => s + q.length, 0);
    $("totalNote").textContent = `${total} soru · ${CATEGORIES.length} kategori`;
    $("soundBtn").textContent = soundOn ? "🔊" : "🔇";
    // Günlük görev afişi
    const qs = P.getQuests(), done = qs.filter(q => q.claimed).length, ready = P.claimableCount();
    $("questBanner").classList.toggle("ready", ready > 0);
    $("questSub").textContent = ready > 0 ? `🎁 ${ready} ödül seni bekliyor!` : P.bonusClaimed ? "Bugünün tüm görevleri bitti 🎉" : `${done} / ${qs.length} tamamlandı`;
    const achs = P.getAchievements();
    $("achNote").textContent = `${achs.filter(a => a.unlocked).length}/${achs.length}`;
    $("vipBadge").style.display = P.isVip ? "" : "none";
    renderCoins();
  }
  $("soundBtn").onclick = () => { soundOn = !soundOn; store.set("sound", soundOn); renderMenu(); sfx.click(); };
  $("questBanner").onclick = () => { sfx.click(); renderQuests(); show("quests"); };
  $("achBtn").onclick = () => { sfx.click(); renderAchievements(); show("achievements"); };
  $("shopBtn").onclick = () => { sfx.click(); openShop(); };
  document.querySelectorAll(".coin-pill").forEach(el => el.onclick = () => { if (!$("game").classList.contains("active")) { sfx.click(); openShop(); } });

  // Kilitli soru paketini altınla aç
  async function askUnlock(c) {
    const enough = P.coins >= c.price;
    const choice = await dialog({
      icon: c.icon, title: `${c.name} paketi`,
      text: `${QUESTIONS[c.id].length} yeni soru! Bu paketi ${c.price} altınla kalıcı olarak açabilirsin. (Sende ${P.coins} altın var.)`,
      buttons: [
        { label: enough ? `🔓 ${c.price} 🪙 ile aç` : `🔒 ${c.price - P.coins} altın eksik`, value: "unlock", cls: "gold", disabled: !enough },
        { label: "🛒 Altın al", value: "shop", cls: "primary" },
        { label: "Vazgeç", value: null },
      ],
    });
    if (choice === "unlock" && P.unlockPack(c.id, c.price)) {
      sfx.win(); P.toast(c.icon, `${c.name} açıldı!`, "Yeni sorular seni bekliyor"); renderMenu();
    } else if (choice === "shop") openShop();
  }

  // ---------- Mağaza ----------
  let shopReturn = "menu";
  function openShop() {
    shopReturn = $("result").classList.contains("active") ? "result" : "menu";
    renderShop(); show("shop");
  }
  $("shopBack").onclick = () => { sfx.click(); if (shopReturn === "menu") renderMenu(); show(shopReturn); };
  async function buyProduct(id) {
    sfx.click();
    const ok = await IAP.buy(id, dialog);
    if (ok) {
      sfx.win();
      const p = IAP.PRODUCTS[id];
      P.toast(p.icon, p.vip ? "VIP oldun! 💎" : `+${p.coins} altın eklendi!`, "Satın aldığın için teşekkürler");
    } else P.toast("😕", "Satın alma tamamlanmadı", "İptal edildi ya da bir sorun oluştu");
    renderShop();
  }
  function renderShop() {
    const pr = IAP.PRODUCTS;
    // Başlangıç paketi (bir kez)
    const starter = $("shopStarter");
    starter.style.display = P.store.get("starterBought", false) ? "none" : "";
    $("starterPrice").textContent = IAP.price("baslangic_paketi");
    // Altın paketleri
    const grid = $("coinPacks"); grid.innerHTML = "";
    ["altin_500", "altin_1500", "altin_5000"].forEach(id => {
      const p = pr[id], b = document.createElement("button");
      b.className = "pack";
      b.innerHTML = `${p.badge ? `<span class="badge">${p.badge}</span>` : ""}<div class="ic">${p.icon}</div>
        <div class="amt">${p.coins.toLocaleString("tr-TR")} 🪙</div><div class="price"></div>`;
      b.querySelector(".price").textContent = IAP.price(id);
      b.onclick = () => buyProduct(id);
      grid.appendChild(b);
    });
    // VIP
    const vb = $("vipBuy");
    vb.disabled = P.isVip;
    vb.textContent = P.isVip ? "✔ VIP üyesisin" : `VIP ol — ${IAP.price("vip")}`;
    // Soru paketleri
    const list = $("packList"); list.innerHTML = "";
    (window.PREMIUM_CATEGORIES || []).forEach(c => {
      const open = P.isUnlocked(c.id);
      const el = document.createElement("div");
      el.className = "item" + (open ? " unlocked" : "");
      el.innerHTML = `<div class="ic">${c.icon}</div><div class="body"><div class="t">${c.name}</div><div class="d">${QUESTIONS[c.id].length} soru</div></div><div class="reward"></div>`;
      const r = el.querySelector(".reward");
      if (open) r.textContent = "✔ Açık";
      else { const b = document.createElement("button"); b.className = "claim"; b.textContent = `${c.price} 🪙`; b.onclick = () => askUnlock(c).then(renderShop); r.appendChild(b); }
      list.appendChild(el);
    });
    renderCoins();
  }
  $("starterBuy").onclick = () => buyProduct("baslangic_paketi");
  $("vipBuy").onclick = () => buyProduct("vip");
  $("restoreBtn").onclick = async () => {
    sfx.click();
    const vip = await IAP.restore();
    P.toast(vip ? "💎" : "ℹ️", vip ? "VIP üyeliğin geri yüklendi" : "Geri yüklenecek satın alım bulunamadı", "");
    renderShop();
  };
  document.querySelectorAll("[data-back]").forEach(b => b.onclick = () => { sfx.click(); renderMenu(); show("menu"); });

  // ---------- Günlük görevler ekranı ----------
  let resetTimer;
  function renderQuests() {
    const list = $("questList"); list.innerHTML = "";
    P.getQuests().forEach(q => {
      const doneNow = q.progress >= q.goal;
      const el = document.createElement("div");
      el.className = "item" + (q.claimed ? " done" : "");
      el.innerHTML = `<div class="ic">${q.icon}</div>
        <div class="body"><div class="t"></div><div class="d">${q.progress} / ${q.goal}</div>
        <div class="bar"><div style="width:${q.progress / q.goal * 100}%"></div></div></div>
        <div class="reward"></div>`;
      el.querySelector(".t").textContent = q.text;
      const r = el.querySelector(".reward");
      if (q.claimed) r.textContent = "✔ Alındı";
      else if (doneNow) {
        const btn = document.createElement("button"); btn.className = "claim"; btn.textContent = `+${q.reward} 🪙`;
        btn.onclick = () => { P.claimQuest(q.id); sfx.coin(); renderQuests(); };
        r.appendChild(btn);
      } else r.textContent = `+${q.reward} 🪙`;
      list.appendChild(el);
    });
    // Hepsini bitirme ödülü
    const bonus = document.createElement("div");
    const all = P.allClaimed();
    bonus.className = "item" + (P.bonusClaimed ? " done" : "") + (all ? " unlocked" : "");
    bonus.innerHTML = `<div class="ic">🎁</div><div class="body"><div class="t">Günlük sandık</div><div class="d">3 görevin hepsini tamamla</div></div><div class="reward"></div>`;
    const r = bonus.querySelector(".reward");
    if (P.bonusClaimed) r.textContent = "✔ Alındı";
    else if (all) { const b = document.createElement("button"); b.className = "claim"; b.textContent = `+${P.ALL_BONUS} 🪙`; b.onclick = () => { P.claimBonus(); sfx.win(); renderQuests(); }; r.appendChild(b); }
    else r.textContent = `+${P.ALL_BONUS} 🪙`;
    list.appendChild(bonus);

    const left = P.adsLeftToday();
    $("adCoinsBtn").disabled = left <= 0;
    $("adCoinsBtn").textContent = left <= 0 ? "🎬 Bugünkü haklarının hepsini kullandın"
      : P.isVip ? `💎 VIP: Reklamsız +${P.AD_COINS} 🪙 al (${left} hak)` : `🎬 Reklam izle, +${P.AD_COINS} 🪙 kazan (${left} hak)`;
    const tick = () => { const ms = P.msToReset(), h = ms / 3.6e6 | 0, m = (ms % 3.6e6) / 6e4 | 0; $("resetNote").textContent = `Yeni görevlere: ${h} sa ${m} dk`; };
    tick(); clearInterval(resetTimer); resetTimer = setInterval(tick, 30000);
  }
  $("adCoinsBtn").onclick = async () => {
    if (P.adsLeftToday() <= 0) return;
    const ok = P.isVip ? true : await Ads.showRewarded();
    if (ok) { P.rewardAdWatched(); sfx.coin(); P.toast("🎬", `+${P.AD_COINS} altın kazandın!`, "İzlediğin için teşekkürler"); }
    else P.toast("😕", "Reklam tamamlanmadı", "Şu an reklam yok ya da erken kapatıldı");
    renderQuests();
  };

  // ---------- Başarımlar ekranı ----------
  function renderAchievements() {
    const list = $("achList"); list.innerHTML = "";
    const achs = P.getAchievements();
    $("achCount").textContent = `${achs.filter(a => a.unlocked).length} / ${achs.length} açıldı`;
    [...achs.filter(a => a.unlocked), ...achs.filter(a => !a.unlocked)].forEach(a => {
      const el = document.createElement("div");
      el.className = "item " + (a.unlocked ? "unlocked" : "locked");
      el.innerHTML = `<div class="ic">${a.icon}</div><div class="body"><div class="t"></div><div class="d"></div></div><div class="reward">${a.unlocked ? "🏆" : "+" + a.reward + " 🪙"}</div>`;
      el.querySelector(".t").textContent = a.name; el.querySelector(".d").textContent = a.desc;
      list.appendChild(el);
    });
  }

  // ---------- Oyun ----------
  let S = null, timerId = null;
  let seen = store.get("seen", []);
  function markSeen(q) { const k = qKey(q); seen = seen.filter(x => x !== k); seen.push(k); if (seen.length > 400) seen = seen.slice(-400); store.set("seen", seen); }

  function start(catId) {
    let pool = catId === MIXED.id
      ? ALL_CATS().filter(c => !isPremium(c.id) || P.isUnlocked(c.id)).flatMap(c => QUESTIONS[c.id].map(q => ({ ...q, cat: c.id })))
      : QUESTIONS[catId].map(q => ({ ...q, cat: catId }));
    // Daha önce görülmemiş sorular önce gelsin (tekrarı azaltır)
    const seenSet = new Set(seen);
    pool = [...shuffle(pool.filter(q => !seenSet.has(qKey(q)))), ...shuffle(pool.filter(q => seenSet.has(qKey(q))))];
    S = {
      catId, questions: pool.slice(0, ROUND), reserve: pool.slice(ROUND),
      idx: 0, score: 0, correct: 0, streak: 0, maxStreak: 0,
      timeLeft: TIME, elapsed: 0, locked: false, paused: false,
      jokers: { fifty: true, time: true, skip: true }, jokersUsed: 0, adRefillUsed: false, vipRefills: {},
      fast: 0, fastest: 99, clutch: false,
    };
    $("catName").textContent = catName(catId);
    $("score").textContent = 0;
    $("streak").textContent = "";
    show("game");
    loadQuestion();
  }

  function loadQuestion() {
    const q = S.questions[S.idx], cat = catById(q.cat);
    markSeen(q);
    S.locked = false; S.timeLeft = TIME; S.elapsed = 0;
    S.correctText = q.a[0];
    $("qNum").textContent = `${S.idx + 1} / ${ROUND}`;
    $("qChip").textContent = `${cat.icon} ${cat.name}`;
    $("qChip").style.background = cat.color;
    $("question").textContent = q.q;
    $("qEmoji").textContent = q.e || "";
    $("qEmoji").style.display = q.e ? "" : "none";
    const box = $("answers"); box.innerHTML = "";
    shuffle(q.a).forEach((txt, i) => {
      const b = document.createElement("button");
      b.className = "ans";
      b.innerHTML = `<span class="letter">${LETTERS[i]}</span><span></span>`;
      b.lastChild.textContent = txt;
      b.dataset.correct = txt === S.correctText ? "1" : "";
      b.onclick = () => answer(b);
      box.appendChild(b);
    });
    updateJokers();
    startTimer();
  }

  function startTimer() {
    clearInterval(timerId);
    let lastSec = Math.ceil(S.timeLeft);
    drawTimer();
    timerId = setInterval(() => {
      if (S.paused || S.locked) return;
      S.timeLeft = Math.max(0, S.timeLeft - .1); S.elapsed += .1;
      const sec = Math.ceil(S.timeLeft);
      if (sec !== lastSec) { lastSec = sec; if (sec <= 5 && sec > 0) sfx.tick(); }
      drawTimer();
      if (S.timeLeft <= 0) answer(null);
    }, 100);
  }
  function drawTimer() {
    $("timerBar").style.width = Math.min(100, S.timeLeft / TIME * 100) + "%";
    $("timer").classList.toggle("warn", S.timeLeft <= 5);
    $("timeText").textContent = Math.ceil(S.timeLeft);
  }

  function answer(btn) {
    if (S.locked || S.paused) return;
    S.locked = true; clearInterval(timerId);
    const buttons = [...document.querySelectorAll(".ans")];
    buttons.forEach(b => b.disabled = true);
    const right = buttons.find(b => b.dataset.correct);
    const isOk = btn && btn === right;
    right.classList.add("correct");

    if (isOk) {
      S.correct++; S.streak++; S.maxStreak = Math.max(S.maxStreak, S.streak);
      if (S.elapsed < 5) S.fast++;
      S.fastest = Math.min(S.fastest, S.elapsed);
      if (S.timeLeft <= 1) S.clutch = true;
      let pts = 100 + Math.ceil(Math.min(S.timeLeft, TIME)) * 10;
      if (S.streak >= 3) pts += 50;
      S.score += pts;
      $("score").textContent = S.score;
      floatPoints("+" + pts);
      sfx.ok(); vibrate(30);
      $("streak").textContent = S.streak >= 3 ? `🔥 ${S.streak} doğru üst üste! (+50 bonus)` : "";
    } else {
      if (btn) btn.classList.add("wrong");
      S.streak = 0;
      $("streak").textContent = btn ? "" : "⏰ Süre doldu!";
      sfx.bad(); vibrate([60, 40, 60]);
    }
    setTimeout(next, isOk ? 1100 : 1600);
  }

  function floatPoints(txt) {
    const el = document.createElement("div");
    el.className = "float-pts"; el.textContent = txt;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }

  function next() {
    if (!S || !$("game").classList.contains("active")) return;
    S.idx++;
    if (S.idx >= ROUND) finish(); else loadQuestion();
  }

  // ---------- Jokerler ----------
  const JOKERS = {
    fifty: { el: "jFifty", icon: "✂️", name: "Yarı yarıya" },
    time:  { el: "jTime",  icon: "⏱️", name: "+10 saniye" },
    skip:  { el: "jSkip",  icon: "⏭️", name: "Pas geç" },
  };
  function updateJokers() {
    for (const [k, j] of Object.entries(JOKERS)) {
      const el = $(j.el);
      el.classList.toggle("used", !S.jokers[k]);
      el.querySelector("em").textContent = S.jokers[k] ? "Ücretsiz" : `🎬 / ${JOKER_PRICE} 🪙`;
    }
    $("jSkip").disabled = S.reserve.length === 0;
  }
  function applyJoker(k) {
    S.jokersUsed++; sfx.click();
    if (k === "fifty") {
      shuffle([...document.querySelectorAll(".ans")].filter(b => !b.dataset.correct && !b.classList.contains("hidden"))).slice(0, 2).forEach(b => b.classList.add("hidden"));
    } else if (k === "time") {
      S.timeLeft += 10; drawTimer();
    } else if (k === "skip") {
      S.questions[S.idx] = S.reserve.shift();
      $("streak").textContent = "⏭️ Soru değiştirildi";
      loadQuestion(); return;
    }
    updateJokers();
  }
  async function useJoker(k) {
    if (S.locked || S.paused) return;
    if (k === "fifty" && document.querySelectorAll(".ans.hidden").length >= 2) return; // zaten yarıya inmiş
    if (S.jokers[k]) { S.jokers[k] = false; applyJoker(k); return; }
    // VIP: her jokeri turda bir kez daha ücretsiz kullan
    if (P.isVip && !S.vipRefills[k]) { S.vipRefills[k] = true; P.toast("💎", "VIP: Ücretsiz joker", JOKERS[k].name); applyJoker(k); return; }
    // Joker kullanılmış: reklam ya da altınla tekrar kullan
    S.paused = true;
    const j = JOKERS[k];
    const choice = await dialog({
      icon: j.icon, title: j.name,
      text: "Bu jokeri bu turda kullandın. Bir kez daha kullanmak ister misin?",
      buttons: [
        { label: S.adRefillUsed ? "🎬 Reklam hakkı bu turda kullanıldı" : "🎬 Reklam izle (ücretsiz)", value: "ad", cls: "primary", disabled: S.adRefillUsed },
        { label: `🪙 ${JOKER_PRICE} altın harca (sende ${P.coins})`, value: "coin", cls: "gold", disabled: P.coins < JOKER_PRICE },
        { label: "Vazgeç", value: null },
      ],
    });
    let ok = false;
    if (choice === "ad") { ok = await Ads.showRewarded(); if (ok) S.adRefillUsed = true; else P.toast("😕", "Reklam tamamlanmadı", "Joker verilemedi"); }
    else if (choice === "coin") { ok = P.spendCoins(JOKER_PRICE); if (ok) sfx.coin(); }
    S.paused = false;
    if (ok && !S.locked) applyJoker(k);
  }
  $("jFifty").onclick = () => useJoker("fifty");
  $("jTime").onclick = () => useJoker("time");
  $("jSkip").onclick = () => useJoker("skip");

  // ---------- Sonuç ----------
  let lastEarned = 0, doubled = false;
  function finish() {
    clearInterval(timerId);
    const stars = S.correct >= 9 ? 3 : S.correct >= 6 ? 2 : S.correct >= 3 ? 1 : 0;
    $("stars").innerHTML = [0, 1, 2].map(i => `<span class="${i < stars ? "" : "off"}">⭐</span>`).join("");
    $("resTitle").textContent = ["Bir dahakine!", "Fena değil!", "Çok iyi!", "Muhteşem!"][stars];
    $("resSub").textContent = catName(S.catId);
    $("resScore").textContent = S.score;
    $("resCorrect").textContent = S.correct;
    $("resWrong").textContent = ROUND - S.correct;
    $("resStreak").textContent = S.maxStreak;
    const isRecord = S.score > (best[S.catId] || 0);
    if (isRecord) { best[S.catId] = S.score; store.set("best", best); }
    $("recordWrap").innerHTML = isRecord && S.score > 0 ? `<div class="record">🏆 YENİ REKOR!</div>` : "";

    // Altın ödülü: doğru başına 5 + yıldız bonusu
    lastEarned = S.correct * 5 + [0, 0, 10, 30][stars];
    doubled = false;
    if (P.isVip && lastEarned > 0) {
      doubled = true;
      P.addCoins(lastEarned * 2);
      $("coinsEarned").textContent = `+${lastEarned * 2} 🪙 kazandın (💎 VIP 2 kat)`;
      $("doubleBtn").style.display = "none";
    } else {
      P.addCoins(lastEarned);
      $("coinsEarned").textContent = `+${lastEarned} 🪙 kazandın`;
      $("doubleBtn").disabled = lastEarned === 0;
      $("doubleBtn").style.display = lastEarned > 0 ? "" : "none";
      $("doubleBtn").textContent = `🎬 Reklam izle, altınını 2'ye katla (+${lastEarned})`;
    }

    show("result");
    if (stars >= 2) sfx.win();
    P.onRoundEnd({ cat: S.catId, correct: S.correct, score: S.score, stars, maxStreak: S.maxStreak,
                   jokersUsed: S.jokersUsed, fast: S.fast, fastest: S.fastest, clutch: S.clutch });
  }
  $("doubleBtn").onclick = async () => {
    if (doubled || lastEarned === 0) return;
    const ok = await Ads.showRewarded();
    if (ok) {
      doubled = true; P.addCoins(lastEarned); sfx.coin();
      $("coinsEarned").textContent = `+${lastEarned * 2} 🪙 kazandın (2 kat!)`;
      $("doubleBtn").disabled = true; $("doubleBtn").textContent = "✔ Altının 2 katına çıktı";
    } else P.toast("😕", "Reklam tamamlanmadı", "Şu an reklam yok ya da erken kapatıldı");
  };
  $("againBtn").onclick = () => { sfx.click(); start(S.catId); };
  $("menuBtn").onclick = () => { sfx.click(); renderMenu(); show("menu"); };

  // ---------- Çıkış ----------
  $("quitBtn").onclick = async () => {
    S.paused = true;
    const yes = await dialog({ icon: "🚪", title: "Oyundan çık?", text: "Bu turdaki puanın kaydedilmeyecek.",
      buttons: [{ label: "Çık", value: true, cls: "primary" }, { label: "Devam et", value: false }] });
    if (yes) { clearInterval(timerId); renderMenu(); show("menu"); } else S.paused = false;
  };

  // Uygulama arka plana alınınca süreyi durdur
  let pausedByHide = false;
  document.addEventListener("visibilitychange", () => {
    if (!S) return;
    if (document.hidden && !S.paused) { S.paused = true; pausedByHide = true; }
    else if (!document.hidden && pausedByHide) { S.paused = false; pausedByHide = false; }
  });

  renderMenu();
  Ads.init();
  IAP.init().then(() => renderMenu());
})();
