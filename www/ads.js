(function(){
  const BANNER_ID = 'ca-app-pub-3940256099942544/6300978111';
  const INTER_ID  = 'ca-app-pub-3940256099942544/1033173712';
  function getAdMob(){
    return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob;
  }
  async function initAds(){
    const AdMob = getAdMob();
    if(!AdMob) return;
    try{
      await AdMob.initialize({ initializeForTesting: true });
      await AdMob.showBanner({
        adId: BANNER_ID,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: true
      });
    }catch(e){}
  }
  window.showInterstitialAd = async function(){
    const AdMob = getAdMob();
    if(!AdMob) return;
    try{
      await AdMob.prepareInterstitial({ adId: INTER_ID, isTesting: true });
      await AdMob.showInterstitial();
    }catch(e){}
  };
  document.addEventListener('deviceready', initAds, false);
  window.addEventListener('load', () => setTimeout(initAds, 1200));
})();