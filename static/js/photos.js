document.addEventListener('DOMContentLoaded', function () {
  var imgs = Array.prototype.slice.call(document.querySelectorAll('img[data-zoom]'));
  var lb = document.querySelector('[data-lightbox]');
  if (!lb) return;
  var lbImg = lb.querySelector('img');
  var lbTitle = lb.querySelector('[data-lb-title]');
  var lbHeart = lb.querySelector('[data-lb-heart]');
  var current = null;

  // ---- hearts ----
  var mine = {};
  try { mine = JSON.parse(localStorage.getItem('photoLikes') || '{}'); } catch (e) { mine = {}; }
  var counts = {};
  var hearts = Array.prototype.slice.call(document.querySelectorAll('[data-heart]'));

  function paintOne(btn, id) {
    btn.classList.toggle('on', !!mine[id]);
    var n = btn.querySelector('[data-hcount]');
    if (n) n.textContent = counts[id] ? counts[id] : '';
  }
  function paintAll() {
    hearts.forEach(function (b) { paintOne(b, b.getAttribute('data-heart')); });
    if (current) paintOne(lbHeart, current);
  }

  var ids = hearts.map(function (b) { return b.getAttribute('data-heart'); });
  if (ids.length) {
    fetch('/api/vote?ids=' + ids.join(','))
      .then(function (r) { if (!r.ok) throw new Error('no api'); return r.json(); })
      .then(function (all) {
        Object.keys(all).forEach(function (k) { counts[k] = all[k].like || 0; });
        paintAll();
      })
      .catch(function () { hearts.concat([lbHeart]).forEach(function (b) { b.hidden = true; }); lbHeart.dataset.off = '1'; });
  }
  paintAll();

  function toggle(id) {
    var prev = mine[id] ? 'like' : null;
    var next = prev ? null : 'like';
    fetch('/api/vote', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: id, vote: next, prev: prev })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        if (!res) return;
        if (next) mine[id] = 1; else delete mine[id];
        counts[id] = res.like || 0;
        try { localStorage.setItem('photoLikes', JSON.stringify(mine)); } catch (e) {}
        paintAll();
      })
      .catch(function () {});
  }

  hearts.forEach(function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); toggle(b.getAttribute('data-heart')); });
  });
  lbHeart.addEventListener('click', function (e) { e.stopPropagation(); if (current) toggle(current); });

  // ---- lightbox ----
  function open(img) {
    current = img.getAttribute('data-pid') || null;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt || '';
    lbTitle.textContent = img.getAttribute('data-title') || '';
    lbHeart.hidden = !current || lbHeart.dataset.off === '1';
    lb.hidden = false;
    document.body.classList.add('lb-open');
    paintAll();
  }
  function close() {
    lb.hidden = true;
    lbImg.src = '';
    current = null;
    document.body.classList.remove('lb-open');
  }
  imgs.forEach(function (img) { img.addEventListener('click', function () { open(img); }); });
  lb.querySelector('[data-lb-close]').addEventListener('click', close);
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) close(); });
});
