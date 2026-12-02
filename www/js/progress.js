// =====================================================================
//  İlerleme: altın 🪙, istatistikler, günlük görevler ve başarımlar
//  Tüm veriler yalnızca cihazda (localStorage) saklanır.
// =====================================================================
window.Progress = (() => {
  const store = {
    get(k, d) { try { const v = localStorage.getItem("bilgiavi." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("bilgiavi." + k, JSON.stringify(v)); } catch {} },
  };

  // ---------- Altın ----------
  let coins = store.get("coins", 100); // başlangıç hediyesi
  const listeners = [];
  const onChange = fn => listeners.push(fn);
  const emit = () => listeners.forEach(fn => fn());
  function addCoins(n) { coins += n; store.set("coins", coins); emit(); }
  function spendCoins(n) { if (coins < n) return false; coins -= n; store.set("coins", coins); emit(); return true; }

  // ---------- VIP ve açılan soru paketleri ----------
  let vip = store.get("vip", false);
  function setVip(v) { vip = !!v; store.set("vip", vip); emit(); }
  let packs = store.get("packs", {});
  const isUnlocked = id => !!packs[id];
  function unlockPack(id, price) {
    if (packs[id]) return true;
    if (!spendCoins(price)) return false;
    packs[id] = Date.now(); store.set("packs", packs); emit();
    return true;
  }

  // ---------- İstatistikler ----------
  const stats = Object.assign({
    rounds: 0, totalCorrect: 0, perfectRounds: 0, questsDone: 0,
    catsPlayed: {}, threeStars: {},
  }, store.get("stats", {}));
  const saveStats = () => store.set("stats", stats);

  // ---------- Günlük görevler ----------
  // track(s): bir tur bitince görevin ilerlemesine eklenecek miktar.
  // s = { cat, correct, score, stars, maxStreak, jokersUsed, fast }
  const QUEST_POOL = [
    { id: "play3",     icon: "🎮", text: "3 tur oyna",                              goal: 3,  reward: 40, track: () => 1 },
    { id: "correct20", icon: "✅", text: "Toplam 20 doğru cevap ver",               goal: 20, reward: 50, track: s => s.correct },
    { id: "streak5",   icon: "🔥", text: "Bir turda 5'li seri yap",                 goal: 1,  reward: 60, track: s => s.maxStreak >= 5 ? 1 : 0 },
    { id: "good8",     icon: "🎯", text: "Bir turda en az 8 doğru yap",             goal: 1,  reward: 70, track: s => s.correct >= 8 ? 1 : 0 },
    { id: "nojoker",   icon: "🃏", text: "Joker kullanmadan bir tur bitir",         goal: 1,  reward: 50, track: s => s.jokersUsed === 0 ? 1 : 0 },
    { id: "score1500", icon: "⭐", text: "Bir turda 1500+ puan topla",              goal: 1,  reward: 60, track: s => s.score >= 1500 ? 1 : 0 },
    { id: "stars3",    icon: "🌟", text: "Bir turda 3 yıldız al",                   goal: 1,  reward: 80, track: s => s.stars === 3 ? 1 : 0 },
    { id: "fast5",     icon: "⚡", text: "5 soruyu 5 saniyeden kısa sürede bil",    goal: 5,  reward: 50, track: s => s.fast },
    { id: "mixed2",    icon: "🎲", text: "Karışık modda 2 tur oyna",                goal: 2,  reward: 40, track: s => s.cat === "karisik" ? 1 : 0 },
  ];
  const ALL_BONUS = 100;
  const AD_COINS = 25, AD_DAILY_LIMIT = 3;

  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  function seeded(seedStr) { // tarihe göre her gün aynı görevleri seçen basit rastgele sayı üreteci
    let h = 2166136261; for (const c of seedStr) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }
  function buildDaily() {
    const rnd = seeded(today());
    const pool = [...QUEST_POOL].sort(() => rnd() - .5).slice(0, 2);
    // 3. görev: rastgele bir kategoride 2 tur oyna
    const cat = CATEGORIES[Math.floor(rnd() * CATEGORIES.length)];
    const catQuest = { id: "cat_" + cat.id, icon: cat.icon, text: `${cat.name} kategorisinde 2 tur oyna`, goal: 2, reward: 50 };
    return { date: today(), bonusClaimed: false, adsWatched: 0,
             quests: [...pool.map(q => ({ id: q.id, progress: 0, claimed: false })), { id: catQuest.id, progress: 0, claimed: false, cat: cat.id }] };
  }
  let daily = store.get("daily", null);
  function ensureDaily() { if (!daily || daily.date !== today()) { daily = buildDaily(); store.set("daily", daily); } return daily; }

  function questDef(q) {
    if (q.id.startsWith("cat_")) {
      const cat = CATEGORIES.find(c => c.id === q.cat) || CATEGORIES[0];
      return { id: q.id, icon: cat.icon, text: `${cat.name} kategorisinde 2 tur oyna`, goal: 2, reward: 50, track: s => s.cat === cat.id ? 1 : 0 };
    }
    return QUEST_POOL.find(p => p.id === q.id);
  }
  function getQuests() {
    ensureDaily();
    return daily.quests.map(q => ({ ...questDef(q), progress: q.progress, claimed: q.claimed }));
  }
  function claimQuest(id) {
    ensureDaily();
    const q = daily.quests.find(x => x.id === id);
    if (!q) return 0;
    const def = questDef(q);
    if (q.claimed || q.progress < def.goal) return 0;
    q.claimed = true; store.set("daily", daily);
    stats.questsDone++; saveStats();
    addCoins(def.reward);
    checkAchievements();
    return def.reward;
  }
  const allClaimed = () => ensureDaily().quests.every(q => q.claimed);
  function claimBonus() {
    if (!allClaimed() || daily.bonusClaimed) return 0;
    daily.bonusClaimed = true; store.set("daily", daily); addCoins(ALL_BONUS); return ALL_BONUS;
  }
  const claimableCount = () => getQuests().filter(q => !q.claimed && q.progress >= q.goal).length + (allClaimed() && !daily.bonusClaimed ? 1 : 0);
  const adsLeftToday = () => AD_DAILY_LIMIT - ensureDaily().adsWatched;
  function rewardAdWatched() { ensureDaily(); daily.adsWatched++; store.set("daily", daily); addCoins(AD_COINS); }
  function msToReset() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); return m - n; }

  // ---------- Başarımlar ----------
  const ACHIEVEMENTS = [
    { id: "first",     icon: "🐣", name: "İlk Adım",       desc: "İlk turunu tamamla",                         reward: 20,  check: () => stats.rounds >= 1 },
    { id: "rounds25",  icon: "💪", name: "Azimli",         desc: "25 tur oyna",                                reward: 100, check: () => stats.rounds >= 25 },
    { id: "rounds100", icon: "🏋️", name: "Bağımlı",        desc: "100 tur oyna",                               reward: 300, check: () => stats.rounds >= 100 },
    { id: "c100",      icon: "📚", name: "Bilgi Kurdu",    desc: "Toplam 100 doğru cevap ver",                 reward: 100, check: () => stats.totalCorrect >= 100 },
    { id: "c500",      icon: "🎓", name: "Âlim",           desc: "Toplam 500 doğru cevap ver",                 reward: 300, check: () => stats.totalCorrect >= 500 },
    { id: "perfect",   icon: "💯", name: "Kusursuz",       desc: "Bir turda 10 sorunun hepsini bil",           reward: 150, check: (s) => s && s.correct === 10 },
    { id: "streak7",   icon: "🔥", name: "Seri Ustası",    desc: "Bir turda 7 doğruyu üst üste yap",            reward: 80,  check: (s) => s && s.maxStreak >= 7 },
    { id: "speed",     icon: "⚡", name: "Hız Canavarı",   desc: "Bir soruyu 2 saniyeden kısa sürede bil",     reward: 50,  check: (s) => s && s.fastest <= 2 },
    { id: "clutch",    icon: "😅", name: "Son Saniye",     desc: "Son saniyede doğru cevap ver",               reward: 50,  check: (s) => s && s.clutch },
    { id: "nojoker8",  icon: "🧠", name: "Jokersiz",       desc: "Joker kullanmadan 8+ doğru yap",             reward: 100, check: (s) => s && s.jokersUsed === 0 && s.correct >= 8 },
    { id: "score2500", icon: "🚀", name: "Rekortmen",      desc: "Bir turda 2500+ puan topla",                 reward: 150, check: (s) => s && s.score >= 2500 },
    { id: "explorer",  icon: "🧭", name: "Kaşif",          desc: "Tüm kategorilerde en az bir tur oyna",       reward: 100, check: () => CATEGORIES.every(c => stats.catsPlayed[c.id]) },
    { id: "music3",    icon: "🎵", name: "Müzik Kulağı",   desc: "Müzik kategorisinde 3 yıldız al",            reward: 80,  check: () => stats.threeStars.muzik },
    { id: "fan3",      icon: "🏟️", name: "Taraftar",       desc: "Futbol Kulüpleri kategorisinde 3 yıldız al", reward: 80,  check: () => stats.threeStars.kulupler },
    { id: "allstars",  icon: "👑", name: "Her Şeyi Bilen", desc: "Tüm kategorilerde 3 yıldız al",              reward: 500, check: () => CATEGORIES.every(c => stats.threeStars[c.id]) },
    { id: "quests10",  icon: "🎯", name: "Görev Avcısı",   desc: "10 günlük görev tamamla",                    reward: 150, check: () => stats.questsDone >= 10 },
  ];
  let unlocked = store.get("achievements", {});
  function checkAchievements(summary) {
    const fresh = [];
    for (const a of ACHIEVEMENTS) {
      if (unlocked[a.id]) continue;
      let ok = false; try { ok = !!a.check(summary); } catch {}
      if (ok) { unlocked[a.id] = Date.now(); fresh.push(a); addCoins(a.reward); }
    }
    if (fresh.length) { store.set("achievements", unlocked); fresh.forEach(a => toast(a.icon, "Başarım açıldı: " + a.name, `+${a.reward} 🪙`)); }
    return fresh;
  }
  const getAchievements = () => ACHIEVEMENTS.map(a => ({ ...a, unlocked: !!unlocked[a.id] }));

  // ---------- Tur sonu ----------
  function onRoundEnd(s) {
    stats.rounds++; stats.totalCorrect += s.correct;
    if (s.correct === 10) stats.perfectRounds++;
    if (s.cat !== "karisik") stats.catsPlayed[s.cat] = true;
    if (s.stars === 3 && s.cat !== "karisik") stats.threeStars[s.cat] = true;
    saveStats();

    ensureDaily();
    let questReady = false;
    for (const q of daily.quests) {
      if (q.claimed) continue;
      const def = questDef(q);
      const before = q.progress;
      q.progress = Math.min(def.goal, q.progress + (def.track(s) || 0));
      if (before < def.goal && q.progress >= def.goal) { questReady = true; setTimeout(() => toast(def.icon, "Görev tamamlandı!", def.text + " — ödülünü al"), 400); }
    }
    store.set("daily", daily);
    checkAchievements(s);
    return questReady;
  }

  // ---------- Bildirim ----------
  const toastQueue = []; let toastBusy = false;
  function toast(icon, title, sub) { toastQueue.push({ icon, title, sub }); if (!toastBusy) nextToast(); }
  function nextToast() {
    const t = toastQueue.shift(); if (!t) { toastBusy = false; return; }
    toastBusy = true;
    const el = document.getElementById("toast");
    el.innerHTML = `<div class="ic">${t.icon}</div><div><b></b><small></small></div>`;
    el.querySelector("b").textContent = t.title; el.querySelector("small").textContent = t.sub || "";
    el.classList.add("show");
    setTimeout(() => { el.classList.remove("show"); setTimeout(nextToast, 400); }, 2000);
  }

  return {
    store, get coins() { return coins; }, addCoins, spendCoins, onChange,
    get isVip() { return vip; }, setVip, isUnlocked, unlockPack,
    getQuests, claimQuest, claimBonus, allClaimed, claimableCount, get bonusClaimed() { return ensureDaily().bonusClaimed; },
    adsLeftToday, rewardAdWatched, msToReset, AD_COINS, ALL_BONUS,
    getAchievements, onRoundEnd, toast,
  };
})();
