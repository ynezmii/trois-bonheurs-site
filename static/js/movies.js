document.addEventListener('DOMContentLoaded', function () {
  var grid = document.querySelector('[data-filter-grid]');
  if (!grid) return;
  var items = Array.prototype.slice.call(grid.querySelectorAll('[data-item]'));
  var selects = Array.prototype.slice.call(document.querySelectorAll('select[data-kind]'));
  var input = document.querySelector('[data-search-input]');
  var unseen = document.querySelector('[data-unseen]');
  var unseenLink = document.querySelector('[data-unseen-link]');
  var count = document.querySelector('[data-count]');
  var empty = grid.querySelector('.empty');
  var allLabel = grid.getAttribute('data-all') || 'All';
  var noResults = grid.getAttribute('data-no-results') || '';

  // Fill the year / genre selects from the items
  selects.forEach(function (sel) {
    var kind = sel.getAttribute('data-kind');
    var values = [];
    items.forEach(function (it) {
      var raw = it.getAttribute('data-' + kind) || '';
      raw.split('|').forEach(function (v) {
        v = v.trim();
        if (v && values.indexOf(v) === -1) values.push(v);
      });
    });
    values.sort();
    if (kind === 'year') values.reverse();
    sel.add(new Option(allLabel, ''));
    values.forEach(function (v) { sel.add(new Option(v, v)); });
  });

  function matches(it, sel) {
    if (!sel.value) return true;
    var kind = sel.getAttribute('data-kind');
    var raw = it.getAttribute('data-' + kind) || '';
    if (kind === 'genre') return raw.indexOf('|' + sel.value + '|') !== -1;
    return raw === sel.value;
  }

  function apply() {
    var q = input ? input.value.trim().toLowerCase() : '';
    var shown = 0;
    items.forEach(function (it) {
      var ok = selects.every(function (s) { return matches(it, s); });
      if (ok && q) ok = (it.getAttribute('data-search') || '').indexOf(q) !== -1;
      it.hidden = !ok;
      if (ok) shown++;
    });
    if (count) count.textContent = shown + ' / ' + items.length;
    var none = shown === 0;
    var showUnseen = none && q.length > 0;
    if (unseen) {
      unseen.hidden = !showUnseen;
      if (showUnseen && unseenLink) {
        var subj = unseen.getAttribute('data-mail-subject') + ': ' + input.value.trim();
        unseenLink.href = 'mailto:' + unseen.getAttribute('data-mail') + '?subject=' + encodeURIComponent(subj);
      }
    }
    if (empty) { empty.hidden = !(none && !showUnseen); empty.textContent = noResults; }
  }

  selects.forEach(function (s) { s.addEventListener('change', apply); });
  if (input) input.addEventListener('input', apply);
  apply();

  // ---- Like / dislike buttons ----
  var boxes = Array.prototype.slice.call(document.querySelectorAll('[data-votes]'));
  if (!boxes.length) return;
  var mine = {};
  try { mine = JSON.parse(localStorage.getItem('movieVotes') || '{}'); } catch (e) { mine = {}; }

  function paint(box, counts) {
    var id = box.getAttribute('data-votes');
    ['like', 'dislike'].forEach(function (k) {
      var btn = box.querySelector('[data-vote="' + k + '"]');
      var n = box.querySelector('[data-count="' + k + '"]');
      if (n && counts) n.textContent = counts[k] || 0;
      if (btn) btn.classList.toggle('on', mine[id] === k);
    });
  }

  var ids = boxes.map(function (b) { return b.getAttribute('data-votes'); });
  fetch('/api/vote?ids=' + ids.join(','))
    .then(function (r) { if (!r.ok) throw new Error('no api'); return r.json(); })
    .then(function (all) { boxes.forEach(function (b) { paint(b, all[b.getAttribute('data-votes')]); }); })
    .catch(function () { boxes.forEach(function (b) { b.hidden = true; }); });

  boxes.forEach(function (box) {
    var id = box.getAttribute('data-votes');
    box.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-vote]');
      if (!btn) return;
      var kind = btn.getAttribute('data-vote');
      var prev = mine[id] || null;
      var next = prev === kind ? null : kind; // clicking again withdraws
      fetch('/api/vote', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: id, vote: next, prev: prev })
      })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (counts) {
          if (!counts) return;
          if (next) mine[id] = next; else delete mine[id];
          try { localStorage.setItem('movieVotes', JSON.stringify(mine)); } catch (e) {}
          paint(box, counts);
        })
        .catch(function () {});
    });
  });
});
