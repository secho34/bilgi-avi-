// =====================================================================
//  Uygulama içi satın almalar (Google Play Billing / Apple StoreKit)
//  Eklenti: @capgo/native-purchases
//  - Telefonda gerçek ödeme ekranını açar.
//  - Tarayıcıda "simülasyon" onay kutusu gösterir (test için).
//
//  Ürün kimlikleri Google Play Console ve App Store Connect'te AYNEN
//  bu adlarla oluşturulmalıdır (README → "Uygulama içi satın almalar").
// =====================================================================
window.IAP = (() => {
  const PRODUCTS = {
    baslangic_paketi: { coins: 1500, once: true, icon: "🎁", title: "Başlangıç Paketi", fallback: "14,99 ₺" },
    altin_500:        { coins: 500,  icon: "💰", title: "Altın Kesesi",  fallback: "19,99 ₺" },
    altin_1500:       { coins: 1500, icon: "🧰", title: "Altın Sandığı", badge: "Popüler", fallback: "49,99 ₺" },
    altin_5000:       { coins: 5000, icon: "👑", title: "Altın Hazinesi", badge: "En avantajlı", fallback: "129,99 ₺" },
    vip:              { vip: true,   icon: "💎", title: "VIP",            fallback: "79,99 ₺" },
  };
  const IDS = Object.keys(PRODUCTS);

  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const call = (m, o = {}) => cap.nativePromise("NativePurchases", m, o);
  const P = window.Progress;
  const prices = {};

  async function init() {
    if (!native) return;
    try {
      const res = await call("getProducts", { productIdentifiers: IDS, productType: "inapp" });
      (res.products || []).forEach(p => { prices[p.identifier] = p.priceString; });
    } catch (e) { console.warn("Ürünler alınamadı:", e); }
    await syncOwned();
  }

  // VIP gibi kalıcı ürünleri mağaza kayıtlarından kontrol et
  async function syncOwned() {
    if (!native) return;
    try {
      const res = await call("getPurchases", { productType: "inapp" });
      if ((res.purchases || []).some(t => t.productIdentifier === "vip")) P.setVip(true);
    } catch (e) { console.warn("Satın alımlar okunamadı:", e); }
  }

  const price = id => prices[id] || PRODUCTS[id].fallback;

  // Ürünün ödülünü ver
  function grant(id) {
    const p = PRODUCTS[id];
    if (p.vip) P.setVip(true);
    if (p.coins) P.addCoins(p.coins);
    if (p.once) P.store.set("starterBought", true);
  }

  // Satın al. Başarılıysa true döner.
  async function buy(id, confirmFn) {
    const p = PRODUCTS[id];
    if (!p) return false;
    if (p.vip && P.isVip) return true;
    if (!native) {
      // Tarayıcı simülasyonu
      const ok = await confirmFn({
        icon: p.icon, title: `${p.title} — ${price(id)}`,
        text: "Tarayıcı simülasyonu: Uygulamada burada App Store / Google Play ödeme ekranı açılır.",
        buttons: [{ label: "Satın al (simülasyon)", value: true, cls: "gold" }, { label: "İptal", value: false }],
      });
      if (ok) grant(id);
      return !!ok;
    }
    try {
      const t = await call("purchaseProduct", {
        productIdentifier: id, productType: "inapp", quantity: 1,
        isConsumable: !p.vip, // Android: altın paketleri tekrar alınabilsin diye tüketilir
      });
      if (!t || !t.transactionId) return false;
      grant(id);
      return true;
    } catch (e) {
      console.warn("Satın alma tamamlanmadı:", e);
      return false;
    }
  }

  // "Satın alımları geri yükle" (Apple bunu zorunlu tutar)
  async function restore() {
    if (!native) return P.isVip;
    try { await call("restorePurchases", {}); } catch (e) { console.warn(e); }
    await syncOwned();
    return P.isVip;
  }

  return { PRODUCTS, init, buy, restore, price, isNative: native };
})();
