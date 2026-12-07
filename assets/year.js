// Unlisted "this year" page: songs added to the work playlist this year, and their artists.
// Uses the same saved playlist as the home and info pages; a fresh arrival asks Spotify
// whether the playlist changed (same rules: at most once a minute, site-wide).
(function () {
  var songs = document.getElementById('year-songs');
  var artistsEl = document.getElementById('year-artists');
  var title = document.getElementById('year-title');
  var count = document.getElementById('year-count');
  if (!songs) return;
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
    count.textContent = plural(data.tracks.length, 'song') + '  ·  ' + plural(data.artists.length, 'artist');
    songs.textContent = '';
    data.tracks.forEach(function (t) {
      var li = document.createElement('li');
      var span = document.createElement('span');
      var a = document.createElement('a');
      a.href = t.url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = t.title;
      var by = document.createElement('small');
      by.textContent = t.artists.join(', ');
      span.appendChild(a); span.appendChild(by);
      li.appendChild(span);
      songs.appendChild(li);
    });
    artistsEl.textContent = data.artists.join('  /  ');
  }

  function load(check) {
    fetch('/api/playlist?scope=year' + (check ? '&check=1' : ''), { headers: { Accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; })
      .then(function (data) {
        if (data && data.ready && data.tracks) return render(data);
        if (++tries <= 5) return setTimeout(function () { load(false); }, tries * 5000);
        count.textContent = 'couldn’t load the playlist right now, try again in a bit.';
      });
  }

  load(arrivedFresh());
})();
