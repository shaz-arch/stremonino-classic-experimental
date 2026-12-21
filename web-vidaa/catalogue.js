(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  var first = ['Northern','Silent','Hidden','Golden','Midnight','Last','Distant','Wild'];
  var second = ['Harbour','Signal','Horizon','Valley','Orbit','River'];
  var loaded = 0, errors = 0, opens = 0, count = 0, total = 0, max = 0, rating = 0, last = null;
  var ratings = ['?', 'Yes', 'No'];
  var grid = el('catalogue'), detail = el('posterDetail'), report = el('report');
  function refresh() { el('stats').textContent = 'Posters: ' + loaded + '/48 · Failed: ' + errors + ' · Details opened: ' + opens; }
  function showDetail(button) {
    last = button;
    opens++; refresh();
    el('detailImage').src = button.getAttribute('data-src');
    el('detailTitle').textContent = button.getAttribute('data-title');
    grid.hidden = true; detail.hidden = false; el('backGrid').focus();
  }
  for (var i = 0; i < 48; i++) {
    var name = first[i % 8] + ' ' + second[Math.floor(i / 8)];
    var path = 'posters/poster-' + ('00' + (i+1)).slice(-3) + '.jpg';
    var button = document.createElement('button'), img = document.createElement('img');
    button.className = 'poster'; button.setAttribute('data-focus',''); button.setAttribute('data-title',name); button.setAttribute('data-src',path);
    img.alt = ''; img.width = 300; img.height = 450;
    img.onload = function () { loaded++; refresh(); }; img.onerror = function () { errors++; refresh(); };
    img.src = path;
    var title = document.createElement('span'); title.className = 'titleline'; title.textContent = name;
    var meta = document.createElement('span'); meta.className = 'meta'; meta.textContent = 'Fictional · ' + (1998 + i % 28);
    button.appendChild(img); button.appendChild(title); button.appendChild(meta);
    button.onclick = function () { showDetail(this); }; grid.appendChild(button);
  }
  refresh();
  el('backGrid').onclick = function () { detail.hidden = true; grid.hidden = false; if (last) last.focus(); };
  el('rating').onclick = function () { rating = (rating + 1) % 3; this.textContent = 'Responsive: ' + ratings[rating]; };
  el('showReport').onclick = function () {
    el('reportText').textContent = 'Stremonino Modern UI probe 0.2\nBrowser: ' + navigator.userAgent + '\nViewport: ' + innerWidth + '×' + innerHeight + '\nPosters loaded: ' + loaded + '/48 · errors: ' + errors + '\nDetail screens opened: ' + opens + '\nRemote focus moves sampled: ' + count + '\nMean / max next-frame callback: ' + (count ? (total/count).toFixed(1) + ' / ' + max.toFixed(1) + ' ms' : 'not measured') + '\nResponsive (manual): ' + ratings[rating];
    report.hidden = false; el('hideReport').focus(); report.scrollIntoView();
  };
  el('hideReport').onclick = function () { report.hidden = true; el('showReport').focus(); };
  document.addEventListener('keydown', function (event) {
    var k = event.keyCode;
    if ([37,38,39,40].indexOf(k) === -1) return;
    var current = document.activeElement, list = document.querySelectorAll('[data-focus]'), origin = current.getBoundingClientRect(), best = null, score = Infinity;
    var x = origin.left + origin.width/2, y = origin.top + origin.height/2;
    for (var n = 0; n < list.length; n++) {
      var b = list[n]; if (b === current || !b.offsetWidth || !b.offsetHeight) continue;
      var r = b.getBoundingClientRect(), dx = r.left + r.width/2 - x, dy = r.top + r.height/2 - y;
      var forward = k === 37 ? -dx : k === 39 ? dx : k === 38 ? -dy : dy;
      var sideways = (k === 37 || k === 39) ? Math.abs(dy) : Math.abs(dx);
      if (forward > 2 && forward + sideways * 4 < score) { score = forward + sideways * 4; best = b; }
    }
    if (!best) return;
    event.preventDefault(); var start = performance.now();
    best.focus();
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { var delta = performance.now() - start; count++; total += delta; max = Math.max(max, delta); });
  });
  el('rating').focus();
}());
