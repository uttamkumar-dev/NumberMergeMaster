html = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<title>Number Merge Master</title>
<link rel="stylesheet" href="style.css"/>
</head>
<body>
<div class="app">
  <header class="top-bar">
    <div class="score-box"><span class="lbl">SCORE</span><span id="scoreVal">0</span></div>
    <div class="preview-pill" id="previewPill">2248</div>
    <div class="score-box"><span class="lbl">BEST</span><span id="bestVal">0</span></div>
  </header>
  <div class="board-wrap">
    <div id="board"></div>
    <svg id="lineSvg"></svg>
  </div>
  <footer class="booster-bar">
    <button id="hammerBtn" class="bst-btn">🔨 Hammer (<span id="hammerCount">2</span>)</button>
    <button id="swapBtn" class="bst-btn">🔄 Swap (<span id="swapCount">2</span>)</button>
    <button id="newBtn" class="bst-btn">↻ New</button>
  </footer>
</div>
<script src="ads.js"></script>
<script src="game.js"></script>
</body>
</html>"""

css = """*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none}
html,body{width:100%;height:100%;background:#0b0e17;color:#fff;font-family:system-ui,-apple-system,sans-serif;overflow:hidden}
.app{display:flex;flex-direction:column;justify-content:space-between;height:100%;max-width:480px;margin:0 auto;padding:14px 14px 68px}
.top-bar{display:flex;align-items:center;justify-content:space-between;gap:10px}
.score-box{background:#161b2c;border:1px solid #262f49;border-radius:14px;padding:8px 14px;min-width:86px;text-align:center}
.score-box .lbl{display:block;font-size:10px;letter-spacing:1px;color:#8e9bb8;font-weight:700}
.score-box span:last-child{font-size:20px;font-weight:900}
.preview-pill{background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:10px 26px;border-radius:999px;font-size:22px;font-weight:900;box-shadow:0 4px 18px rgba(124,58,237,.45)}
.board-wrap{position:relative;width:100%;aspect-ratio:5/7;max-height:66vh;margin:auto 0;touch-action:none}
#board{position:relative;z-index:2;width:100%;height:100%;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(7,1fr);gap:8px}
#lineSvg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:20;filter:drop-shadow(0 0 8px rgba(255,255,255,.85))}
.tile{border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:21px;font-weight:900;color:#fff;transition:transform .1s ease,box-shadow .1s ease;box-shadow:0 4px 0 rgba(0,0,0,.28)}
.booster-bar{display:flex;gap:8px;justify-content:space-between}
.bst-btn{flex:1;background:#161b2c;border:1px solid #262f49;color:#fff;padding:12px 6px;border-radius:14px;font-size:13px;font-weight:700;cursor:pointer}
.bst-btn:active{transform:scale(.96)}"""

ads = """(function(){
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
})();"""

open("www/index.html","w").write(html)
open("www/style.css","w").write(css)
open("www/ads.js","w").write(ads)
print("Part 1 OK")
