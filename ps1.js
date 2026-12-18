/* Shared game parts: graphics settings menus, before/after sliders, VFX skill cards. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function each(sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); }
  function loadVideo(v) {
    if (!v.getAttribute('src') && v.dataset.lazy) v.src = v.dataset.lazy;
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
    function pick(i) {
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
  });

  /* Before and after slider */
  each('.ba', function (ba) {
    var r = ba.querySelector('input');
    function set() { ba.style.setProperty('--x', r.value + '%'); }
    r.addEventListener('input', set); set();
  });

  /* VFX skill cards: play on hover, or when on screen for touch screens */
  var hover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  each('.skill', function (card) {
    var vs = card.querySelectorAll('video'); if (!vs.length) return;
    function on() { if (card.classList.contains('flipped')) return; Array.prototype.forEach.call(vs, playVideo); card.classList.add('playing'); }
    function off() { Array.prototype.forEach.call(vs, function (v) { v.pause(); }); card.classList.remove('playing'); }
    if (hover) {
      card.addEventListener('mouseenter', on); card.addEventListener('mouseleave', off);
      card.addEventListener('focusin', on); card.addEventListener('focusout', off);
    } else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) on(); else off(); }); }, { threshold: 0.6 }).observe(card);
    }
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

  /* 3D collection filter */
  each('.invtabs', function (bar) {
    var inv = document.getElementById('inv'); if (!inv) return;
    each('button', function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.f;
        each('button', function (o) { o.setAttribute('aria-pressed', o === b); }, bar);
        each('.item', function (it) { it.hidden = f !== 'ALL' && it.dataset.t !== f; }, inv);
      });
    }, bar);
  });

  /* Instagram post phones: play while on screen */
  var phones = document.getElementById('phones');
  if (phones && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { each('video', function (v) { if (e.isIntersecting) playVideo(v); else v.pause(); }, phones); });
    }, { threshold: 0.4 }).observe(phones);
  }
})();
