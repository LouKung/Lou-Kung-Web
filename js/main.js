(function(){
  // ===== 置中靠下漢堡選單 =====
  var dock = document.getElementById('dock');
  var burger = document.getElementById('burger');
  function set(o){
    dock.classList.toggle('open', o);
    burger.setAttribute('aria-expanded', o);
    burger.setAttribute('aria-label', o ? '關閉選單' : '開啟選單');
  }
  burger.addEventListener('click', function(){ set(!dock.classList.contains('open')); });
  dock.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ set(false); }); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') set(false); });
  document.addEventListener('click', function(e){ if (!dock.contains(e.target)) set(false); });

  // 頁面滾動後延遲關閉選單
var scrollCloseTimer;

window.addEventListener('scroll', function() {
  if (dock.classList.contains('open')) {
    clearTimeout(scrollCloseTimer);

    scrollCloseTimer = setTimeout(function() {
      set(false);
    }, 100);
  }
}, { passive: true });

  // ===== 背景音樂 =====
  var AUDIO_SRC = 'audio/bg_music2.mp3';              // 填入你自己的音檔路徑(例如 'audio/bgm.mp3'),留空則使用內建合成氛圍音樂
  var AUTO_START = true; // 預設開啟/關閉 ture/false(瀏覽器限制:訪客第一次點擊、按鍵或觸碰後才會真正出聲)
  var sndBtn = document.getElementById('snd');
  var sndOn = false, actx = null, amaster = null, abus = null, aTimer = null, aci = 0, fileEl = null;
  var BPM = 108, STEP = 60 / BPM / 4;
  var prog = [
    { bass: 130.81, arp: [261.63, 329.63, 392, 523.25] },
    { bass: 98,     arp: [246.94, 293.66, 392, 493.88] },
    { bass: 110,    arp: [220, 261.63, 329.63, 440] },
    { bass: 87.31,  arp: [220, 261.63, 349.23, 440] }
  ];
  var arpSeq = [0, 1, 2, 3, 2, 1, 2, 1];
  var sparkle = [783.99, 880, 987.77, 1046.5, 1174.66];
  var nextT = 0, stepN = 0, noiseBuf = null;

  function sndUI(){
    sndBtn.classList.toggle('on', sndOn);
    sndBtn.setAttribute('aria-pressed', sndOn);
    sndBtn.setAttribute('aria-label', sndOn ? '關閉背景音樂' : '開啟背景音樂');
    sndBtn.querySelector('span').textContent = sndOn ? 'SOUND ON' : 'SOUND OFF';
  }
  function buildSynth(){
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    actx = new AC();
    amaster = actx.createGain(); amaster.gain.value = 0; amaster.connect(actx.destination);
    abus = actx.createBiquadFilter(); abus.type = 'lowpass'; abus.frequency.value = 4500;
    abus.connect(amaster);
    var dl = actx.createDelay(1), fb = actx.createGain(), wet = actx.createGain();
    dl.delayTime.value = 0.417; fb.gain.value = 0.3; wet.gain.value = 0.28;
    abus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(amaster);
    return true;
  }
  function pluck(f, t, v){
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(g); g.connect(abus); o.start(t); o.stop(t + 0.45);
  }
  function bassNote(f, t){
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); g.connect(amaster); o.start(t); o.stop(t + 0.4);
  }
  function kick(t){
    var o = actx.createOscillator(), g = actx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(amaster); o.start(t); o.stop(t + 0.25);
  }
  function hat(t){
    if (!noiseBuf) {
      noiseBuf = actx.createBuffer(1, Math.floor(actx.sampleRate * 0.1), actx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = actx.createBufferSource(), hp = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = noiseBuf; hp.type = 'highpass'; hp.frequency.value = 7000;
    g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    s.connect(hp); hp.connect(g); g.connect(amaster); s.start(t); s.stop(t + 0.1);
  }
  // 每 100ms 排程接下來的幾個 16 分音符
  function tick(){
    if (!actx || actx.state !== 'running') { nextT = 0; return; }
    if (!nextT || nextT < actx.currentTime) nextT = actx.currentTime + 0.08;
    while (nextT < actx.currentTime + 0.35) {
      var s = stepN % 16, ch = prog[Math.floor(stepN / 16) % prog.length];
      if (s % 2 === 0) pluck(ch.arp[arpSeq[s / 2]], nextT, 0.13);
      if (s === 6 || s === 14) pluck(sparkle[Math.floor(Math.random() * sparkle.length)], nextT, 0.05);
      if (s === 0 || s === 8) kick(nextT);
      if (s === 0 || s === 6 || s === 10) bassNote(ch.bass, nextT);
      if (s % 4 === 2) hat(nextT);
      nextT += STEP; stepN++;
    }
  }
  function soundOn(){
    if (AUDIO_SRC) {
      if (!fileEl) { fileEl = new Audio(AUDIO_SRC); fileEl.loop = true; fileEl.volume = 0.6; }
      fileEl.play().catch(function(){});
    } else {
      if (!actx && !buildSynth()) return;
      actx.resume();
      amaster.gain.cancelScheduledValues(actx.currentTime);
      amaster.gain.setTargetAtTime(0.55, actx.currentTime, 0.5);
      stepN = 0; nextT = 0;
      clearInterval(aTimer); aTimer = setInterval(tick, 100);
    }
    sndOn = true; sndUI();
  }
  function soundOff(){
    sndOn = false; sndUI();
    if (AUDIO_SRC) { if (fileEl) fileEl.pause(); return; }
    clearInterval(aTimer);
    amaster.gain.cancelScheduledValues(actx.currentTime);
    amaster.gain.setTargetAtTime(0, actx.currentTime, 0.4);
    setTimeout(function(){ if (!sndOn && actx) actx.suspend(); }, 1800);
  }
  // 解除瀏覽器的自動播放限制(需訪客手勢觸發)
  function unlock(){
    if (!sndOn) return;
    if (AUDIO_SRC) { if (fileEl) fileEl.play().catch(function(){}); }
    else if (actx) actx.resume();
  }
  sndBtn.addEventListener('click', function(e){
    e.stopPropagation();
    var blocked = sndOn && (AUDIO_SRC ? (fileEl && fileEl.paused) : (actx && actx.state === 'suspended' && !document.hidden));
    if (blocked) { unlock(); return; }
    sndOn ? soundOff() : soundOn();
  });
  if (AUTO_START) {
    ['pointerdown', 'keydown', 'touchstart'].forEach(function(ev){
      document.addEventListener(ev, function h(e){
        if (sndBtn.contains(e.target)) return;
        document.removeEventListener(ev, h);
        unlock();
      });
    });
    soundOn();
  }
  document.addEventListener('visibilitychange', function(){
    if (!sndOn || AUDIO_SRC) { if (sndOn && fileEl) { document.hidden ? fileEl.pause() : fileEl.play().catch(function(){}); } return; }
    document.hidden ? actx.suspend() : actx.resume();
  });
  sndUI();

  // 作品分類篩選
  var tabs = document.getElementById('tabs');
  tabs.addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    tabs.querySelectorAll('button').forEach(function(x){ x.classList.remove('on'); });
    b.classList.add('on');
    var f = b.dataset.f;
    document.querySelectorAll('.cards .card').forEach(function(c){
      var show = f === 'all' || c.dataset.c === f;
      c.classList.toggle('hide', !show);
      if (show) {
        c.classList.add('in');
        
      }
    });
  });

  // 置頂按鈕
  var tt = document.getElementById('totop');
  window.addEventListener('scroll', function(){ tt.classList.toggle('show', window.scrollY > 500); }, { passive: true });

  // 3D 水平旋轉輪播
  var ring = document.getElementById('ring');
  var stage = ring.parentNode;
  var allCards = Array.prototype.slice.call(ring.querySelectorAll('.card'));
  var TILT = 7, items = [], cur = 0, step = 0, R = 0, timer = null, moved = false, down = false, hov = false, sx = 0;
  var cnt = document.getElementById('count');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 轉盤固定以「10 個項目」的角度(36°)排列:項目少於 10 個時不會張得更開,
  // 多於 10 個(例如 ALL)時只顯示目前位置前後的 10 格,其餘藏在後方
  var RING_N = 10, STEP = 360 / RING_N, HALF = RING_N / 2;
  function place(c, d, instant){
    var a = Math.max(-(HALF + 1), Math.min(HALF + 1, d)) * STEP;
    var jump = c._a !== undefined && Math.abs(a - c._a) > STEP * 1.5;
    var snap = instant || jump;
    if (snap) c.style.transition = 'none';
    c.style.transform = 'rotateY(' + a + 'deg) translateZ(' + R + 'px) rotateZ(' + (-TILT) + 'deg)';
    c._a = a;
    c.classList.toggle('far', Math.abs(d) > HALF);
    if (snap) { void c.offsetWidth; c.style.transition = ''; }
  }
  function go(i, instant){
    var n = items.length; if (!n) return;
    cur = i;
    var f = ((cur % n) + n) % n;
    items.forEach(function(c, k){
      var d = (((k - cur) % n) + n) % n;
      if (d > n / 2) d -= n;
      place(c, d, instant);
      c.classList.toggle('front', k === f);
    });
    cnt.textContent = (f + 1) + ' / ' + n;
  }
  function layout(reset){
    items = allCards.filter(function(c){ return !c.classList.contains('hide'); });
    if (!items.length) return;
    var w = ring.offsetWidth;
    R = Math.max(w / 2 / Math.tan(Math.PI / RING_N) * 1.2, w * 0.6);
    ring.style.transition = 'none';
    ring.style.transform = 'rotateZ(' + TILT + 'deg) translateZ(' + (-R) + 'px)';
    go(reset ? 0 : cur, true);
  }
  function stop(){ clearInterval(timer); }
  function play(){ stop(); if (!reduce && !hov && !popOpen) timer = setInterval(function(){ go(cur + 1); }, 3600); }

  tabs.addEventListener('click', function(e){ if (e.target.closest('button')) layout(true); });
  document.getElementById('next').addEventListener('click', function(){ go(cur + 1); play(); });
  document.getElementById('prev').addEventListener('click', function(){ go(cur - 1); play(); });
  stage.addEventListener('mouseenter', function(){ hov = true; stop(); });
  stage.addEventListener('mouseleave', function(){ hov = false; play(); });
  ring.addEventListener('pointerdown', function(e){ down = true; moved = false; sx = e.clientX; stop(); });
  window.addEventListener('pointerup', function(e){
    if (!down) return; down = false;
    var dx = e.clientX - sx;
    if (Math.abs(dx) > 40) { moved = true; go(cur + (dx < 0 ? 1 : -1)); }
    play();
  });
  window.addEventListener('pointercancel', function(){ down = false; play(); });
  ring.addEventListener('dragstart', function(e){ e.preventDefault(); });
  ring.addEventListener('click', function(e){
    var card = e.target.closest('.card'); if (!card) return;
    if (moved) { e.preventDefault(); moved = false; return; }
    if (!card.classList.contains('front')) {
      e.preventDefault();
      var n = items.length, d = (items.indexOf(card) - (((cur % n) + n) % n) + n) % n;
      if (d > n / 2) d -= n;
      go(cur + d); play();
    } else {
      e.preventDefault(); if (card.querySelector('.detail')) openPop(card);
    }
  });
  window.addEventListener('resize', function(){ layout(false); });
  layout(true); play();

  // ===== 作品彈窗 =====
  var pop = document.getElementById('pop');
  var popBody = document.getElementById('popBody');
  var popTitle = document.getElementById('popTitle');
  var popX = document.getElementById('popX');
  var popOpen = false, lastFocus = null;
  // 標記有詳細說明(.detail)的作品;沒有的不會開啟彈窗
  var MORE_ICON = '<img src="images/click_more.png" alt="" class="click_more-icon">'
  //var MORE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
  //  + '<path class="ray" d="M3.5 1.5L2 0M8 -1V-3M12.5 1.5L14 0"/>'
  //  + '<path class="ray" d="M5 -.5L4 -2"/><path class="ray" d="M11 -.5L12 -2"/>'
  //  + '<g class="hand"><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/>'
  //  + '<path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></g></svg>';
  allCards.forEach(function(c){
    var has = !!c.querySelector('.detail');
    c.classList.toggle('has-detail', has);
    // 有詳細說明的作品:在卡片右下角加上「更多詳細資訊」按鈕(點擊交給下方卡片 click 處理)
    if (has && !c.querySelector('.more')) {
      var b = document.createElement('span');
      b.className = 'more'; b.setAttribute('role', 'button');
      b.setAttribute('aria-label', '更多詳細資訊');
      //b.innerHTML = '<span class="t">更多詳細資訊<small>More Details</small></span>';
      b.innerHTML = '<span class="t">更多詳細資訊<small>More Details</small></span>' + MORE_ICON;
      c.appendChild(b);
    }
  });
  function openPop(card){
    var h = card.querySelector('h3'), det = card.querySelector('.detail');
    if (!det) return;
    popTitle.textContent = h ? h.textContent : '';
    popBody.innerHTML = det.innerHTML;
    popBody.scrollTop = 0;
    lastFocus = document.activeElement;
    popOpen = true; stop();
    pop.classList.add('open'); pop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('pop-lock');
    popX.focus();
  }
  function closePop(){
    if (!popOpen) return;
    popOpen = false;
    pop.classList.remove('open'); pop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('pop-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    play();
  }
  pop.addEventListener('click', function(e){
    if (e.target.hasAttribute('data-close') || e.target.closest('.pop-x')) closePop();
  });
  document.addEventListener('keydown', function(e){
    if (!popOpen) return;
    if (e.key === 'Escape') { closePop(); return; }
    if (e.key === 'Tab') {                         // 焦點保持在彈窗內
      var f = pop.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // ===== 隨機動態效果(頭像閃光 / 專業項目發光 / 工具抖動)=====
  var motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rnd(a, b){ return a + Math.random() * (b - a); }
  function playClass(el, cls, ms){
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function(){ el.classList.remove(cls); }, ms);
  }
  // box 在畫面內時,每隔隨機時間讓其中一個目標播放一次效果
  function randomFx(box, targets, cls, ms, minGap, maxGap){
    if (!box || !targets.length || !motionOK) return;
    var seen = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function(en){ seen = en[0].isIntersecting; }).observe(box);
    }
    (function loop(){
      setTimeout(function(){
        if (seen && !document.hidden) playClass(targets[Math.floor(Math.random() * targets.length)], cls, ms);
        loop();
      }, rnd(minGap, maxGap));
    })();
  }
  var avatar = document.querySelector('.avatar');
  if (avatar) randomFx(avatar, [avatar], 'flash', 1800, 3500, 9000);
  var proBox = document.querySelector('.pro');
  if (proBox && motionOK) {
    var proIcons = [].slice.call(proBox.querySelectorAll('svg'));
    var proSeen = true, pi = 0;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function(en){ proSeen = en[0].isIntersecting; }).observe(proBox);
    }
    // 由左到右依序發亮,一輪結束後稍作停頓再從第一個開始
    (function glowLoop(){
      var wait = 1800;
      if (proSeen && !document.hidden) {
        playClass(proIcons[pi], 'glow', 3000);
        pi = (pi + 1) % proIcons.length;
        if (pi === 0) wait = 2500;
      }
      setTimeout(glowLoop, wait);
    })();
  }
  var toolBox = document.querySelector('.tl');
  if (toolBox) {
    var tiles = [].slice.call(toolBox.querySelectorAll('.tile'));
    randomFx(toolBox, tiles, 'shake', 650, 1400, 3000);
  }

  var els = document.querySelectorAll('.rv');
  if (!('IntersectionObserver' in window)) { els.forEach(function(e){ e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if (!en.isIntersecting) return;
      en.target.classList.add('in'); io.unobserve(en.target);
    });
  }, { threshold: 0.15 });
  els.forEach(function(e){ io.observe(e); });
})();