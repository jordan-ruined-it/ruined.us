// spotify ruined: the unlisted year-in-review page (/hb2yng5754).
// Everything comes from the site's saved copy of the work playlist (/api/playlist?scope=year):
// releases out this year, the people on them, and stats worked out from those songs. No extra
// Spotify calls; a fresh arrival asks whether the playlist changed (same once-a-minute rule).
// Optional: /assets/ruined-plays.json adds a "total plays" card (a hand-made snapshot; see README).
(function () {
  var main = document.getElementById('sr');
  if (!main) return;
  var yearEl = document.getElementById('sr-year');
  var status = document.getElementById('sr-status');
  var tries = 0;
  var MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- tiny helpers ----------
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'style') el.setAttribute('style', attrs[k]);
      else el.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function n(x) { return Number(x || 0).toLocaleString('en-US'); }
  function plural(x, one, many) { return n(x) + ' ' + (x === 1 ? one : (many || one + 's')); }
  function len(ms) { var s = Math.round((ms || 0) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function by(list) { return (list || []).join(', '); }
  function date(d) {
    if (!d) return '';
    var p = d.split('-');
    return (p[1] ? MONTHS[Number(p[1]) - 1] + ' ' : '') + (p[2] ? Number(p[2]) + ', ' : '') + p[0];
  }
  function img(src, alt) { return src ? h('img', { src: src, alt: alt || '', decoding: 'async' }) : h('div', { class: 'ph' }); }
  function link(url, text) { return url ? h('a', { href: url, target: '_blank', rel: 'noopener', text: text }) : document.createTextNode(text); }
  function count(x, delay) { return h('span', { 'data-count': x, text: reduce ? n(x) : '0', style: delay ? '--d:' + delay : null }); }
  // a site panel; the first child (the .kicker line) becomes the panel's heading
  function card(variant, kids, extraClass) {
    var c = h('section', { class: 'panel card' + (extraClass ? ' ' + extraClass : '') }, kids.map(function (k) {
      if (k && k.classList && k.classList.contains('kicker')) { var t = h('h2', { class: k.className.replace('kicker', '').trim() || null, text: k.textContent }); if (k.style.cssText) t.style.cssText = k.style.cssText; return t; }
      return k;
    }));
    main.appendChild(c);
    return c;
  }
  function r(el, d) { el.classList.add('r'); if (d) el.style.setProperty('--d', d); return el; }

  // ---------- data ----------
  function arrivedFresh() {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'reload') return true;
    if (nav && nav.type === 'back_forward') return false;
    try { return !document.referrer || new URL(document.referrer).origin !== location.origin; } catch (e) { return true; }
  }
  var asked = new URLSearchParams(location.search).get('y');
  var plays = fetch('/assets/ruined-plays.json', { cache: 'no-cache' }).then(function (res) { return res.ok ? res.json() : null; }).catch(function () { return null; });

  function load(check) {
    fetch('/api/playlist?scope=year' + (asked ? '&y=' + encodeURIComponent(asked) : '') + (check ? '&check=1' : ''), { headers: { Accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; })
      .then(function (data) {
        if (data && data.ready && data.stats) return plays.then(function (p) { render(data, p); });
        if (++tries <= 5) return setTimeout(function () { load(false); }, tries * 5000);
        status.textContent = 'couldn’t pull the playlist right now. try again in a bit.';
      });
  }

  // ---------- the cards ----------
  function render(d, playsData) {
    var s = d.stats;
    document.title = 'spotify ruined ' + d.year + ' | jordan ruined it';
    yearEl.textContent = String(d.year);

    // 1. intro (the page header)
    status.textContent = 'a year of ruining other people’s songs.';

    if (!d.releases.length) {
      card('bone', [h('p', { class: 'lede', text: 'nothing ruined yet this year. give it time.' })]);
      return finish();
    }

    // 2. songs
    card('bone', [
      r(h('p', { class: 'kicker', text: 'this year jordan ruined' })),
      r(h('p', { class: 'big' }, [count(s.songs), h('small', { text: s.songs === 1 ? 'song' : 'songs' })]), 1),
      r(h('p', { class: 'lede', text: 'across ' + plural(d.releases.length, 'release') + ', for ' + plural(d.artists.length, 'artist') + '.' }), 2),
    ]);

    // 3. minutes
    if (s.minutes) {
      var hours = Math.round(s.minutes / 60);
      card('coal', [
        r(h('p', { class: 'kicker', text: 'time spent' })),
        r(h('p', { class: 'big' }, [count(s.minutes), h('small', { text: 'minutes of finished music' })]), 1),
        r(h('p', { class: 'lede', text: hours >= 4
          ? 'that’s ' + plural(hours, 'hour') + '. enough to drive LA to vegas ' + (hours >= 8 ? plural(Math.floor(hours / 4), 'time') : 'and back') + ', listening to nothing else.'
          : 'that’s ' + plural(hours, 'hour') + ' of music. not counting the 400 bounces it took to get there.' }), 2),
      ]);
    }

    // 4. singles / eps / albums
    var k = s.kinds || {};
    var most = ['single', 'ep', 'album'].sort(function (a, b) { return (k[b] || 0) - (k[a] || 0); })[0];
    card('paper', [
      r(h('p', { class: 'kicker', text: 'what got ruined' })),
      r(h('div', { class: 'trio' }, [
        h('div', null, [h('b', null, [count(k.single)]), h('span', { text: k.single === 1 ? 'single' : 'singles' })]),
        h('div', null, [h('b', null, [count(k.ep)]), h('span', { text: k.ep === 1 ? 'ep' : 'eps' })]),
        h('div', null, [h('b', null, [count(k.album)]), h('span', { text: k.album === 1 ? 'album' : 'albums' })]),
      ]), 1),
      r(h('p', { class: 'lede', text: { single: 'mostly singles. commitment issues, but make it streaming.', ep: 'mostly eps. the perfect amount of commitment.', album: 'mostly full albums. respect.' }[most] }), 2),
    ]);

    // 5. top artists
    if (s.topArtists && s.topArtists.length) {
      var list = h('ol', { class: 'rank' });
      s.topArtists.forEach(function (a) {
        list.appendChild(h('li', null, [img(a.image), h('span', { class: 'name' }, [link(a.url, a.name)]), h('span', { class: 'count', text: plural(a.songs, 'song') })]));
      });
      card('ink', [
        r(h('p', { class: 'kicker', text: 'most ruined artists' })),
        r(h('p', { class: 'lede', style: 'margin-top:0', text: s.topArtists[0].name + ' came back ' + (s.topArtists[0].songs > 1 ? plural(s.topArtists[0].songs, 'time') : 'once') + '. some people never learn.' }), 1),
        r(list, 2),
      ]);
    }

    // 6. busiest month
    var max = Math.max.apply(null, s.months || [0]);
    if (max > 0) {
      var top = s.months.indexOf(max);
      var bars = h('div', { class: 'bars', 'aria-hidden': 'true' });
      var labels = h('div', { class: 'months', 'aria-hidden': 'true' });
      s.months.forEach(function (v, i) {
        var pct = Math.round((v / max) * 100) + '%';
        bars.appendChild(h('div', { class: i === top ? 'top' : null, style: '--h:' + pct + ';--d:' + i }, [h('i'), h('b', { text: v ? String(v) : '' })]));
        labels.appendChild(h('span', { text: MONTHS[i].charAt(0) }));
      });
      card('grey', [
        r(h('p', { class: 'kicker', text: 'busiest month' })),
        r(h('p', { class: 'big' }, [document.createTextNode(MONTHS[top]), h('small', { text: plural(max, 'release') + ' in one month' })]), 1),
        r(bars, 2), r(labels, 2),
        s.datedReleases ? r(h('p', { class: 'fine', text: s.fridays + ' of ' + s.datedReleases + ' came out on a friday. the other ' + (s.datedReleases - s.fridays) + ' were feeling rebellious.' }), 3) : null,
      ]);
    }

    // 7. the big one
    var big = s.biggest;
    if (big) {
      card('ink', [
        r(h('p', { class: 'kicker', text: 'the big one' })),
        r(h('div', { class: 'feature' }, [
          img(big.image, big.name),
          h('div', null, [
            h('h3', null, [link(big.url, big.name)]),
            h('p', { text: by(big.artists) + ' · ' + date(big.releaseDate) }),
            h('p', { text: big.inPlaylist > 1 ? plural(big.inPlaylist, 'song') + ' from it got ruined.' : (big.totalTracks > 1 ? plural(big.totalTracks, 'track') + ' deep.' : 'one song. one shot.') }),
          ]),
        ]), 1),
      ]);
    }

    // 8. longest vs shortest
    if (s.longest && s.shortest && s.longest.url !== s.shortest.url) {
      card('bone', [
        r(h('p', { class: 'kicker', text: 'longest vs shortest' })),
        r(h('div', { class: 'pair' }, [song(s.longest, 'longest'), song(s.shortest, 'shortest')]), 1),
        r(h('p', { class: 'fine', text: 'a ' + len(s.longest.durationMs - s.shortest.durationMs) + ' difference. both got the same amount of love. probably.' }), 2),
      ]);
    }

    // 9. fine print
    card('coal', [
      r(h('p', { class: 'kicker', text: 'the fine print' })),
      r(h('div', { class: 'trio', style: 'grid-template-columns:1fr 1fr' }, [
        h('div', null, [h('b', null, [count(s.explicit)]), h('span', { text: 'explicit songs. sorry mom.' })]),
        h('div', null, [h('b', null, [count(s.collabs)]), h('span', { text: 'songs with 2+ artists. nobody ruins alone.' })]),
      ]), 1),
    ]);

    // 10. bookends
    if (s.first && s.latest && s.first.url !== s.latest.url) {
      card('paper', [
        r(h('p', { class: 'kicker', text: 'bookends' })),
        r(h('div', { class: 'pair' }, [release(s.first, 'first out'), release(s.latest, 'latest')]), 1),
      ]);
    }

    // 11. plays (only if there's a snapshot for this year)
    var p = playsData && playsData.tracks && (!playsData.year || playsData.year === d.year) ? playsData : null;
    if (p) {
      // The same recording on a single and an album shares one play count on Spotify, so count it once.
      var total = 0, found = 0, played = [], seen = {};
      var under = {}; (p.under1k || []).forEach(function (id) { under[id] = true; });
      d.songs.forEach(function (t) {
        var id = String(t.url).split('/track/')[1];
        var v = p.tracks[t.url];
        if (typeof v !== 'number') v = p.tracks[id];   // keys can be bare track IDs
        if (typeof v === 'number') {
          found++;
          var key = t.title.toLowerCase() + '|' + v;
          if (seen[key]) return;
          seen[key] = true; total += v; played.push({ t: t, v: v });
        } else if (under[id]) found++;
      });
      played.sort(function (a, b) { return b.v - a.v; });
      var best = played[0] || null;
      var runners = h('ol', { class: 'rank rank--plays' });
      played.slice(1, 6).forEach(function (x) {
        runners.appendChild(h('li', null, [img(x.t.image), h('span', { class: 'name' }, [link(x.t.url, x.t.title), h('small', { text: by(x.t.artists) })]), h('span', { class: 'count', text: n(x.v) + ' plays' })]));
      });
      if (found) {
        card('ink', [
          r(h('p', { class: 'kicker', text: found < d.songs.length ? 'plays we could find' : 'total plays' })),
          r(h('p', { class: 'big' }, [count(total), h('small', { text: 'plays on spotify' })]), 1),
          best ? r(h('p', { class: 'lede' }, ['most played: ', h('em', null, [link(best.t.url, best.t.title)]), ' by ' + by(best.t.artists) + ', ' + n(best.v) + ' plays.']), 2) : null,
          runners.children.length ? r(h('p', { class: 'fine', style: 'letter-spacing:2px', text: 'runners-up' }), 3) : null,
          runners.children.length ? r(runners, 3) : null,
          r(h('p', { class: 'fine', style: '--d:4', text: (found >= d.songs.length ? 'all ' + d.songs.length + ' songs' : found + ' of ' + d.songs.length + ' songs') + ', ' + (p.asOf || 'recently') + '.'
            + ((p.under1k || []).length ? ' ' + p.under1k.length + ' are still under 1,000 plays, so spotify keeps them a secret.' : '')
            + ' songs out as both a single and on an album only count once.' }), 3),
        ]);
      }
    }

    // 12. every cover
    var wall = h('div', { class: 'collage' });
    d.releases.forEach(function (rel) {
      var a = h('a', { href: rel.url, target: '_blank', rel: 'noopener', title: rel.name + ' — ' + by(rel.artists), 'aria-label': rel.name + ' — ' + by(rel.artists) });
      if (rel.image) a.appendChild(h('img', { src: rel.image, alt: '', decoding: 'async' }));
      wall.appendChild(a);
    });
    card('ink', [r(h('p', { class: 'kicker', text: 'the whole year' })), r(wall, 1)], 'card--wall');

    // 13. everyone
    var everyone = h('p', { class: 'everyone' });
    window.ruinedRenderArtists(everyone, d.artists, d.artistUrls);
    card('bone', [
      r(h('p', { class: 'kicker', text: 'everyone who got ruined' })),
      r(h('p', { class: 'lede', style: 'margin-top:0', text: 'thank you, all ' + d.artists.length + ' of you.' }), 1),
      r(everyone, 2),
    ]);

    finish();
  }

  function song(t, label) {
    return h('figure', null, [img(t.image, t.title), h('p', { class: 'when', text: label }), h('span', { class: 'len', text: len(t.durationMs) }),
      h('h3', null, [link(t.url, t.title)]), h('p', { text: by(t.artists) })]);
  }
  function release(rel, label) {
    return h('figure', null, [img(rel.image, rel.name), h('p', { class: 'when', text: label + ' · ' + date(rel.releaseDate) }),
      h('h3', null, [link(rel.url, rel.name)]), h('p', { text: by(rel.artists) })]);
  }

  function finish() {
    card('ink', [
      r(h('p', { class: 'kicker', text: 'that’s a wrap' })),
      r(h('p', { class: 'big', text: 'see you next year.' }), 1),
      r(h('p', { class: 'lede', text: 'want yours ruined?' }), 2),
      r(h('a', { class: 'btn', href: 'mailto:jordan@ruined.us', text: 'email' }), 3),
    ], 'card--outro');
    watch();
  }

  // ---------- motion: reveal cards and count numbers up as they scroll in ----------
  function watch() {
    var cards = main.querySelectorAll('.card');
    if (!('IntersectionObserver' in window) || reduce) {
      cards.forEach(function (c) { c.classList.add('is-in'); });
      main.querySelectorAll('[data-count]').forEach(function (el) { el.textContent = n(el.getAttribute('data-count')); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        e.target.querySelectorAll('[data-count]').forEach(up);
        io.unobserve(e.target);
      });
    }, { threshold: 0.3 });
    cards.forEach(function (c) { io.observe(c); });
  }
  function up(el) {
    var to = Number(el.getAttribute('data-count')) || 0;
    var t0 = null, dur = Math.min(1600, 500 + to * 4);
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      el.textContent = n(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  load(arrivedFresh());
})();
