/* Shared game parts: graphics settings menus, before/after sliders, VFX skill cards. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function each(sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); }
  function loadVideo(v) {
    if (!v.getAttribute('src') && v.dataset.lazy) v.src = v.dataset.lazy;
  }
  var IO = 'IntersectionObserver' in window;
  var hover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  /* Demo mode: while nobody touches a part, it shows itself off. A touch or click hands control back. */
  function demo(el, step, ms) {
    if (reduce || !IO) return;
    var vis = false, paused = false, done = false;
    var t = setInterval(function () { if (vis && !paused && !done && !document.hidden) step(); }, ms);
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }, { threshold: 0.5 }).observe(el);
    function stop() { done = true; clearInterval(t); }
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { el.addEventListener(ev, stop, { passive: true }); });
    el.addEventListener('mouseenter', function () { paused = true; });
    el.addEventListener('mouseleave', function () { paused = false; });
  }
  function playVideo(v) {
    loadVideo(v);
    if (reduce) { v.controls = true; return; }
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }

  /* Graphics settings menu: buttons switch which pass is shown */
  each('[data-gfx]', function (box) {
    var btns = box.querySelectorAll('.gfx-opts button');
    var views = box.querySelectorAll('.gfx-view > [data-p]');
    var notes = box.querySelectorAll('.gfx-note[data-p]');
    var cur = 0;
    function pick(i) {
      cur = i;
      each('.gfx-opts button', function (b) { b.setAttribute('aria-pressed', +b.dataset.p === i); }, box);
      Array.prototype.forEach.call(views, function (v) {
        var on = +v.dataset.p === i; v.classList.toggle('on', on);
        if (v.tagName === 'VIDEO') { if (on) playVideo(v); else v.pause(); }
      });
      Array.prototype.forEach.call(notes, function (n) { n.hidden = +n.dataset.p !== i; });
    }
    Array.prototype.forEach.call(btns, function (b, k) {
      b.addEventListener('click', function () { pick(+b.dataset.p); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return; e.preventDefault();
        var n = btns[(k + d + btns.length) % btns.length]; n.focus(); pick(+n.dataset.p);
      });
    });
    var start = box.querySelector('.gfx-opts button[aria-pressed="true"]');
    pick(start ? +start.dataset.p : 0);
    demo(box, function () {
      var k = 0; Array.prototype.forEach.call(btns, function (b, n) { if (+b.dataset.p === cur) k = n; });
      pick(+btns[(k + 1) % btns.length].dataset.p);
    }, 2600);
  });

  /* Before and after slider */
  each('.ba', function (ba) {
    var r = ba.querySelector('input');
    function set() { ba.style.setProperty('--x', r.value + '%'); }
    r.addEventListener('input', set); set();
    if (reduce || !IO) return;
    var vis = false, done = false, running = false;
    function stop() { done = true; }
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { ba.addEventListener(ev, stop, { passive: true }); });
    function sweep() {
      if (running) return; running = true; var t0 = performance.now();
      (function f(now) {
        if (done || !vis) { running = false; return; }
        r.value = (50 + 38 * Math.sin((now - t0) / 5200 * 2 * Math.PI)).toFixed(1); set();
        requestAnimationFrame(f);
      })(t0);
    }
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) sweep(); }, { threshold: 0.5 }).observe(ba);
  });

  /* VFX skill cards: play by themselves while on screen, and on hover */
  each('.skill', function (card) {
    var vs = card.querySelectorAll('video'); if (!vs.length) return;
    var vis = false;
    function on() { if (card.classList.contains('flipped')) return; Array.prototype.forEach.call(vs, playVideo); card.classList.add('playing'); }
    function off() { Array.prototype.forEach.call(vs, function (v) { v.pause(); }); card.classList.remove('playing'); }
    if (hover) {
      card.addEventListener('mouseenter', on); card.addEventListener('focusin', on);
      card.addEventListener('mouseleave', function () { if (!vis) off(); });
    }
    if (IO) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) on(); else off(); }, { threshold: 0.6 }).observe(card);
  });

  /* Skill cards: SHOW NODES flips the picture to the node graph */
  each('.skill.has-flip', function (card) {
    var btn = card.querySelector('.flipbtn'), note = card.querySelector('.back-note');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var on = !card.classList.contains('flipped');
      card.classList.toggle('flipped', on);
      btn.setAttribute('aria-pressed', on);
      btn.textContent = on ? 'SHOW EFFECT' : 'SHOW NODES';
      if (note) note.hidden = !on;
      each('video', function (v) { if (on) v.pause(); }, card);
    });
  });

  /* 3D collection: jump bar scrolls to a group and lights the group on screen */
  each('.invtabs.jump', function (bar) {
    var links = [].slice.call(bar.querySelectorAll('a[data-jump]'));
    var groups = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    function mark(i) { links.forEach(function (a, k) { a.classList.toggle('on', k === i); if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        var g = groups[i]; if (!g) return; e.preventDefault();
        var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        g.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        mark(i); if (history.replaceState) history.replaceState(null, '', a.getAttribute('href'));
      });
    });
    function onScroll() {
      var y = bar.getBoundingClientRect().bottom + 40, cur = -1;
      groups.forEach(function (g, i) { if (g && g.getBoundingClientRect().top <= y) cur = i; });
      var last = groups[groups.length - 1];
      if (last && last.getBoundingClientRect().bottom < y) cur = -1;
      mark(cur);
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  });

  /* Reels: play muted while on screen; SOUND ON starts it over with sound */
  each('.reel-frame', function (fr) {
    var v = fr.querySelector('video'), b = fr.querySelector('.reel-sound'); if (!v) return;
    function sync() { if (b) { b.setAttribute('aria-pressed', !v.muted); b.textContent = v.muted ? '\u266A SOUND ON' : '\u266A SOUND OFF'; } }
    if (b) b.addEventListener('click', function () {
      loadVideo(v); var turnOn = v.muted; v.muted = !turnOn; if (turnOn) v.currentTime = 0;
      var p = v.play(); if (p && p.catch) p.catch(function () {}); sync();
    });
    v.addEventListener('volumechange', sync);
    if (IO) new IntersectionObserver(function (es) { if (es[0].isIntersecting) playVideo(v); else v.pause(); }, { threshold: 0.35 }).observe(v);
  });

  /* Carousel posts: slide every 1.8 s while on screen; a click or tap shows the next photo */
  each('[data-car]', function (car) {
    var strip = car.querySelector('.cstrip'), dots = car.querySelectorAll('.cdots i'), n = strip.children.length, at = 0, vis = false, touched = false;
    function go(i) { at = (i + n) % n; strip.style.transform = 'translateX(' + (-100 * at) + '%)'; Array.prototype.forEach.call(dots, function (d, k) { d.classList.toggle('on', k === at); }); }
    car.addEventListener('click', function () { touched = true; go(at + 1); });
    go(0);
    if (reduce || !IO) return;
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }, { threshold: 0.5 }).observe(car);
    setInterval(function () { if (vis && !touched && !document.hidden) go(at + 1); }, 1800);
  });

  /* Instagram post phones: play while on screen */
  var phones = document.getElementById('phones');
  if (phones && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { each('video', function (v) { if (e.isIntersecting) playVideo(v); else v.pause(); }, phones); });
    }, { threshold: 0.4 }).observe(phones);
  }
})();
