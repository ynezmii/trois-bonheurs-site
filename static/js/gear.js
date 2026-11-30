document.addEventListener('DOMContentLoaded', function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-gear]'));
  if (!buttons.length) return;
  var grid = document.querySelector('[data-filter-grid]');

  function selectFor(kind) { return document.querySelector('select[data-kind="' + kind + '"]'); }
  function hasOption(sel, v) {
    return Array.prototype.some.call(sel.options, function (o) { return o.value === v; });
  }
  function sync() {
    buttons.forEach(function (b) {
      var sel = selectFor(b.getAttribute('data-gear'));
      var v = b.getAttribute('data-match');
      b.classList.toggle('on', !!sel && sel.value === v);
      b.classList.toggle('none', !sel || !hasOption(sel, v));
    });
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var sel = selectFor(b.getAttribute('data-gear'));
      var v = b.getAttribute('data-match');
      if (!sel || !hasOption(sel, v)) return;
      sel.value = sel.value === v ? '' : v;
      sel.dispatchEvent(new Event('change'));
      sync();
      if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('select[data-kind]'), function (s) {
    s.addEventListener('change', sync);
  });
  setTimeout(sync, 0);
});
