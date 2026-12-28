let gameOverAdCount = 0;

async function initAdMob() {
  try {
    const { AdMob, BannerAdSize, BannerAdPosition } = window.Capacitor.Plugins;
    if (!AdMob) return;
    await AdMob.initialize({ initializeForTesting: true });
    await AdMob.showBanner({
      adId: 'ca-app-pub-3940256099942544/6300978111',
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: true
    });
    await AdMob.prepareInterstitial({
      adId: 'ca-app-pub-3940256099942544/1033173712',
      isTesting: true
    });
  } catch (e) {
    console.log('AdMob web fallback:', e);
  }
}

window.showGameOverAd = async function () {
  gameOverAdCount++;
  if (gameOverAdCount % 3 !== 0) return;
  try {
    const { AdMob } = window.Capacitor.Plugins;
    if (!AdMob) return;
    await AdMob.showInterstitial();
    await AdMob.prepareInterstitial({
      adId: 'ca-app-pub-3940256099942544/1033173712',
      isTesting: true
    });
  } catch (e) {
    console.log('Interstitial skip:', e);
  }
};

document.addEventListener('DOMContentLoaded', initAdMob);
