// Unlisted "this year" page: a collage of covers for releases out this year (one per album /
// single, newest first), and everyone credited on those songs. Uses the same saved playlist as
// the home and info pages; a fresh arrival asks Spotify whether the playlist changed (same rules:
// at most once a minute, site-wide).
(function () {
  var wall = document.getElementById('year-releases');
  var artistsEl = document.getElementById('year-artists');
  var title = document.getElementById('year-title');
  var count = document.getElementById('year-count');
  if (!wall) return;
  var tries = 0;

  function arrivedFresh() {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'reload') return true;
    if (nav && nav.type === 'back_forward') return false;
    try { return !document.referrer || new URL(document.referrer).origin !== location.origin; } catch (e) { return true; }
  }

  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  function render(data) {
    title.textContent = String(data.year);
    count.textContent = plural(data.releases.length, 'release') + '  ·  ' + plural(data.artists.length, 'artist');
    wall.textContent = '';
    data.releases.forEach(function (r) {
      var a = document.createElement('a');
      a.href = r.url; a.target = '_blank'; a.rel = 'noopener';
      var label = r.name + (r.artists && r.artists.length ? ' — ' + r.artists.join(', ') : '');
      a.title = label; a.setAttribute('aria-label', label);
      if (r.image) {
        var img = document.createElement('img');
        img.src = r.image; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
        img.addEventListener('error', function () { img.remove(); });
        a.appendChild(img);
      }
      wall.appendChild(a);
    });
    window.ruinedRenderArtists(artistsEl, data.artists, data.artistUrls);
  }

  function load(check) {
    fetch('/api/playlist?scope=year' + (check ? '&check=1' : ''), { headers: { Accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; })
      .then(function (data) {
        if (data && data.ready && data.releases) return render(data);
        if (++tries <= 5) return setTimeout(function () { load(false); }, tries * 5000);
        count.textContent = 'couldn’t load the playlist right now, try again in a bit.';
      });
  }

  load(arrivedFresh());
})();
