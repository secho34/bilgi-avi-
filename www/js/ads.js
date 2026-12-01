// =====================================================================
//  Ödüllü reklamlar (Google AdMob)
//  - Telefonda (Capacitor) gerçek AdMob reklamı gösterir.
//  - Tarayıcıda 5 saniyelik bir "reklam simülasyonu" gösterir (test için).
//
//  ⚠️ YAYINDAN ÖNCE: AdMob panelinden kendi reklam birimi kimliklerini alıp
//  aşağıdaki REWARDED_IDS alanına yaz ve TEST_MODE değerini false yap.
//  Şu anki kimlikler Google'ın resmi TEST kimlikleridir (para kazandırmaz).
// =====================================================================
window.Ads = (() => {
  const TEST_MODE = true;
  const REWARDED_IDS = {
    android: "ca-app-pub-3940256099942544/5224354917", // Google test kimliği
    ios:     "ca-app-pub-3940256099942544/1712485313", // Google test kimliği
  };

  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const platform = native ? cap.getPlatform() : "web";
  const call = (method, opts = {}) => cap.nativePromise("AdMob", method, opts);

  let ready = false, loaded = false, loading = null, showing = false;

  async function init() {
    if (!native) { ready = true; return; }
    try {
      await call("initialize", {});
      // Avrupa (GDPR) vb. bölgelerde izin formu gerekir — Google UMP formu
      try {
        const info = await call("requestConsentInfo", {});
        if (info && info.isConsentFormAvailable && info.status === "REQUIRED") await call("showConsentForm", {});
      } catch (e) { console.warn("Onay formu:", e); }
      // iOS: App Tracking Transparency izni (izin formundan sonra sorulmalı)
      if (platform === "ios") {
        try {
          const st = await call("trackingAuthorizationStatus", {});
          if (st && st.status === "notDetermined") await call("requestTrackingAuthorization", {});
        } catch (e) { console.warn("ATT:", e); }
      }
      ready = true;
      preload();
    } catch (e) { console.warn("AdMob başlatılamadı:", e); }
  }

  function preload() {
    if (!native || loaded || loading) return loading;
    loading = call("prepareRewardVideoAd", { adId: REWARDED_IDS[platform], isTesting: TEST_MODE })
      .then(() => { loaded = true; })
      .catch(e => { console.warn("Reklam yüklenemedi:", e); loaded = false; })
      .finally(() => { loading = null; });
    return loading;
  }

  // Reklamı gösterir. Kullanıcı reklamı sonuna kadar izlerse true döner.
  async function showRewarded() {
    if (showing) return false;
    showing = true;
    try {
      return native ? await showNative() : await showSimulated();
    } finally { showing = false; }
  }

  async function showNative() {
    if (!ready) return false;
    if (!loaded) {
      // 8 saniye içinde yüklenmezse vazgeç
      await Promise.race([preload(), new Promise(r => setTimeout(r, 8000))]);
      if (!loaded) return false;
    }
    return new Promise(resolve => {
      let rewarded = false, done = false;
      const handles = [];
      const finish = ok => {
        if (done) return; done = true;
        handles.forEach(h => h && h.remove && h.remove());
        loaded = false; preload();
        resolve(ok);
      };
      handles.push(cap.addListener("AdMob", "onRewardedVideoAdReward", () => { rewarded = true; }));
      handles.push(cap.addListener("AdMob", "onRewardedVideoAdDismissed", () => finish(rewarded)));
      handles.push(cap.addListener("AdMob", "onRewardedVideoAdFailedToShow", () => finish(false)));
      call("showRewardVideoAd", {}).then(() => { rewarded = true; }).catch(() => finish(false));
    });
  }

  // Tarayıcı simülasyonu: gerçek uygulamada burada AdMob videosu oynar.
  function showSimulated() {
    return new Promise(resolve => {
      const el = document.getElementById("adSim");
      const cnt = document.getElementById("adSimCount");
      const close = document.getElementById("adSimClose");
      let left = 5;
      cnt.textContent = left;
      el.classList.add("open");
      const t = setInterval(() => {
        left--; cnt.textContent = left > 0 ? left : "✓";
        if (left <= 0) { clearInterval(t); setTimeout(() => end(true), 500); }
      }, 1000);
      const end = ok => { clearInterval(t); el.classList.remove("open"); close.onclick = null; resolve(ok); };
      close.onclick = () => end(false); // erken kapatırsa ödül yok
    });
  }

  return { init, showRewarded, isNative: native };
})();
