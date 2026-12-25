'use strict';
// ===== Phone browsers: fit around the notch, explain full screen on iPhone, ask to be turned sideways =====
(function () {
  if (window.MMNative || window.MMDesk) return;   // the apps are already full screen
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  const add = (css, html) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:50;display:none;align-items:center;justify-content:center;text-align:center;padding:24px;background:rgba(0,0,0,.94);color:#f0c890;font:bold 17px/1.6 monospace;' + css; d.innerHTML = html; document.body.appendChild(d); return d; };
  const coarse = matchMedia('(pointer: coarse)').matches;
  const turn = add('', '<div>TURN YOUR PHONE SIDEWAYS</div>');
  const guide = add('z-index:51', '<div>FULL SCREEN ON IPHONE<br><br>1. TAP THE SHARE BUTTON IN SAFARI<br>2. TAP "ADD TO HOME SCREEN"<br>3. OPEN MYSTIC MAZE FROM THE NEW ICON<br><br><span style="color:#d02020">TAP TO PLAY IN THE BROWSER</span></div>');
  guide.addEventListener('pointerup', e => { e.preventDefault(); guide.style.display = 'none'; try { sessionStorage.setItem('mm_guide', '1'); } catch (x) { } });
  const layout = () => { turn.style.display = coarse && innerHeight > innerWidth ? 'flex' : 'none'; fit(); };
  addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 300)); layout();
  if (coarse && DISP.touch !== 'off') { document.body.classList.add('touch'); fit(); }   // buttons are there before the first tap
  // iOS only starts sound from a finished tap, and "playback" keeps it audible with the ring switch off
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
  ['touchend', 'pointerup'].forEach(n => addEventListener(n, () => Sfx.unlock(), { passive: true }));
  addEventListener('gesturestart', e => e.preventDefault());
  // iPhone Safari has no full-screen command for web pages, so FULL explains the home screen way
  if (ios && !document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) {
    const b = document.getElementById('fsbtn');
    if (installed) { if (b) b.style.display = 'none'; }
    else {
      if (b) b.addEventListener('pointerdown', () => { guide.style.display = 'flex'; });
      let seen = false; try { seen = !!sessionStorage.getItem('mm_guide'); } catch (e) { }
      if (!seen && !window.MMPAD) guide.style.display = 'flex';
    }
  }
})();
