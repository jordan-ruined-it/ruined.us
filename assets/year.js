// spotify ruined: the unlisted year-in-review page (/hb2yng5754), as a deck of square cards that
// can be saved as 1080 x 1080 images for Instagram.
// Everything comes from the site's saved copy of the work playlist (/api/playlist?scope=year), so
// there are no extra Spotify calls; a fresh arrival asks whether the playlist changed (same
// once-a-minute rule). /assets/ruined-plays.json adds the plays card (hand-made snapshot; see README).
(function () {
  var deck = document.getElementById('sr');
  if (!deck) return;
  var status = document.getElementById('sr-status');
  var saveAll = document.getElementById('save-all');
  var tries = 0;
  var MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- helpers ----------
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    for (var k in attrs || {}) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'text') el.textContent = attrs[k]; else el.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function n(x) { return Number(x || 0).toLocaleString('en-US'); }
  function plural(x, one, many) { return n(x) + ' ' + (x === 1 ? one : (many || one + 's')); }
  function len(ms) { var s = Math.round((ms || 0) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function by(list) { return (list || []).join(', '); }
  function day(d) { var p = (d || '').split('-'); return p[1] ? MONTHS[p[1] - 1].slice(0, 3) + (p[2] ? ' ' + Number(p[2]) : '') : p[0]; }
  // Spotify's cover addresses carry the size: 1e02 is 300px, b273 is the 640px version of the same picture.
  function big(src) { return src ? src.replace('ab67616d00001e02', 'ab67616d0000b273') : src; }
  function img(src, cls) { return h('img', { src: src, alt: '', class: cls, crossorigin: 'anonymous', decoding: 'async' }); }
  function link(url, text) { return url ? h('a', { href: url, target: '_blank', rel: 'noopener', text: text }) : document.createTextNode(text); }
  function count(x) { return h('span', { 'data-count': x, text: reduce ? n(x) : '0' }); }
  function p(cls, text) { return h('p', { class: cls, text: text }); }

  function card(name, tone, kids) {
    var c = h('section', { class: 'sq sq--' + tone, 'data-name': name }, kids);
    deck.appendChild(h('div', { class: 'slot' }, [c]));
    return c;
  }
  function inner(kids) { return h('div', { class: 'in' }, kids); }

  // ---------- data ----------
  function arrivedFresh() {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'reload') return true;
    if (nav && nav.type === 'back_forward') return false;
    try { return !document.referrer || new URL(document.referrer).origin !== location.origin; } catch (e) { return true; }
  }
  var asked = new URLSearchParams(location.search).get('y');
  var playsFile = fetch('/assets/ruined-plays.json', { cache: 'no-cache' }).then(function (res) { return res.ok ? res.json() : null; }).catch(function () { return null; });

  function load(check) {
    fetch('/api/playlist?scope=year' + (asked ? '&y=' + encodeURIComponent(asked) : '') + (check ? '&check=1' : ''), { headers: { Accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; })
      .then(function (data) {
        if (data && data.ready && data.stats) return playsFile.then(function (f) { render(data, countPlays(data, f)); });
        if (++tries <= 5) return setTimeout(function () { load(false); }, tries * 5000);
        status.textContent = 'couldn’t pull the playlist right now. try again in a bit.';
      });
  }

  // The same recording on a single and an album shares one play count on Spotify, so count it once.
  function countPlays(d, f) {
    if (!f || !f.tracks || (f.year && f.year !== d.year)) return null;
    var out = { total: 0, found: 0, list: [], asOf: f.asOf || '' }, seen = {}, under = {};
    (f.under1k || []).forEach(function (id) { under[id] = true; });
    d.songs.forEach(function (t) {
      var id = String(t.url).split('/track/')[1];
      var v = typeof f.tracks[t.url] === 'number' ? f.tracks[t.url] : f.tracks[id];
      if (typeof v !== 'number') { if (under[id]) out.found++; return; }
      out.found++;
      var key = t.title.toLowerCase() + '|' + v;
      if (seen[key]) return;
      seen[key] = true; out.total += v; out.list.push({ t: t, v: v });
    });
    out.list.sort(function (a, b) { return b.v - a.v; });
    return out.list.length ? out : null;
  }

  // ---------- the cards ----------
  function render(d, plays) {
    var s = d.stats, year = String(d.year);
    document.title = 'spotify ruined ' + year + ' | jordan ruined it';
    document.getElementById('sr-year').textContent = year;
    status.textContent = '';
    if (!d.releases.length) { status.textContent = 'nothing ruined yet this year. give it time.'; return; }

    // 1. summary (the photo and title are already in the page)
    var sum = document.getElementById('sr-summary');
    [[n(s.songs), s.songs === 1 ? 'song' : 'songs'], [n(d.releases.length), 'releases'], [n(d.artists.length), 'artists'], [n(s.minutes), 'minutes'],
      plays && [(plays.total >= 1e6 ? (Math.floor(plays.total / 1e5) / 10) + 'm' : n(plays.total)), 'plays']].forEach(function (x) {
      if (x) sum.appendChild(h('div', null, [h('dt', { text: x[1] }), h('dd', { text: x[0] })]));
    });

    // 2. songs
    var band = h('div', { class: 'band' });
    d.releases.slice(0, 12).forEach(function (r) { if (r.image) band.appendChild(img(r.image)); });
    card('songs', 'dark', [inner([
      h('h2', { text: 'this year jordan ruined' }),
      h('p', { class: 'num', style: 'margin-top:5cqw' }, [count(s.songs)]),
      h('p', { class: 'say', style: 'margin-top:3cqw', text: 'songs, across ' + plural(d.releases.length, 'release') }),
    ]), band]);

    // 3. minutes
    var longest = Math.max.apply(null, d.songs.map(function (t) { return t.durationMs || 0; })) || 1;
    var wave = h('div', { class: 'wave', 'aria-hidden': 'true' });
    d.songs.forEach(function (t, i) { wave.appendChild(h('i', { style: '--h:' + Math.max(3, Math.round((t.durationMs || 0) / longest * 100)) + '%;--d:' + i })); });
    var hours = Math.round(s.minutes / 60);
    card('minutes', 'light', [inner([
      h('h2', { text: 'minutes of finished music' }),
      h('p', { class: 'num', style: 'margin-top:5cqw' }, [count(s.minutes)]),
      p('meta', (hours >= 4 ? 'about ' + plural(hours, 'hour') + ', enough to drive LA to vegas.' : 'about ' + plural(hours, 'hour') + '.') + ' each bar is a song, as tall as it is long.'),
    ]), wave]);
    deck.lastChild.querySelector('.meta').style.marginTop = '4cqw';

    // 4. what got ruined
    var k = s.kinds || {}, units = h('div', { class: 'units', 'aria-hidden': 'true' });
    ['album', 'ep', 'single'].forEach(function (kind) { for (var i = 0; i < (k[kind] || 0); i++) units.appendChild(h('i', { class: kind })); });
    units.style.gridTemplateColumns = 'repeat(' + Math.max(8, Math.ceil(Math.sqrt(units.children.length * 2))) + ', 1fr)';   // wide enough to leave room for the counts
    var most = ['single', 'ep', 'album'].sort(function (a, b) { return (k[b] || 0) - (k[a] || 0); })[0];
    card('formats', 'grey', [inner([
      h('h2', { text: { single: 'mostly singles. commitment issues.', ep: 'mostly eps. just enough commitment.', album: 'mostly full albums. respect.' }[most] }),
      h('div', { style: 'margin-top:6cqw' }, [units]),
      h('div', { class: 'key push' }, [['single', 'singles'], ['ep', 'eps'], ['album', 'albums']].map(function (x) {
        return h('div', { class: x[0] }, [h('b', null, [count(k[x[0]])]), h('span', null, [h('i'), k[x[0]] === 1 ? x[0] : x[1]])]);
      })),
    ])]);

    // 5. most ruined artists
    var top = s.topArtists || [];
    if (top.length) {
      card('artists', 'dark', [
        h('div', { class: 'one' }, [img(big(top[0].image)), h('div', null, [
          p('unit', 'most ruined artist'),
          h('h3', { class: 'push' }, [link(top[0].url, top[0].name)]),
          h('p', { class: 'unit', style: 'margin-top:1.5cqw', text: plural(top[0].songs, 'song') + '. never learns.' }),
        ])]),
        h('ol', { class: 'list', start: '2' }, top.slice(1).map(function (a) {
          return h('li', null, [img(a.image), h('b', { class: 'clip' }, [link(a.url, a.name)]), h('span', { text: plural(a.songs, 'song') })]);
        })),
      ]);
    }

    // 6. busiest month
    var max = Math.max.apply(null, s.months || [0]);
    if (max > 0) {
      var at = s.months.indexOf(max);
      card('month', 'plain', [inner([
        h('h2', { text: 'busiest month' }),
        h('p', { class: 'num', style: 'margin-top:4cqw;font-size:' + (MONTHS[at].length > 7 ? 18.4 : 25) + 'cqw;line-height:1', text: MONTHS[at] }),
        h('p', { class: 'meta', style: 'margin-top:2cqw', text: plural(max, 'release') + '. ' + s.fridays + ' of the year’s ' + s.datedReleases + ' came out on a friday.' }),
      ]), h('div', { class: 'bars', 'aria-hidden': 'true' }, s.months.map(function (v, i) {
        return h('div', { class: i === at ? 'top' : null }, [v ? String(v) : '', h('i', { style: '--h:' + Math.round(v / max * 78) + '%;--d:' + i }), MONTHS[i].charAt(0)]);
      }))]);
    }

    // 7. the big one
    var b = s.biggest;
    if (b && b.image) {
      card('the-big-one', 'full', [img(big(b.image), 'full'), h('div', { class: 'shade' }), inner([
        h('p', { class: 'unit push', text: 'the big one' }),
        h('h3', { style: 'margin-top:1.5cqw' }, [link(b.url, b.name)]),
        h('p', { class: 'unit', style: 'margin-top:2.5cqw', text: by(b.artists) + '. ' + (b.inPlaylist > 1 ? plural(b.inPlaylist, 'song') + ', all ruined.' : 'one song, one shot.') }),
      ])]);
    }

    // 8. longest and shortest
    if (s.longest && s.shortest && s.longest.url !== s.shortest.url) {
      card('longest-shortest', 'light', [
        h('div', { class: 'two', style: 'top:0' }, [img(big(s.longest.image)), img(big(s.shortest.image))]),
        h('div', { class: 'duo', style: 'bottom:0' }, [['longest', s.longest], ['shortest', s.shortest]].map(function (x) {
          return h('div', null, [p('meta', x[0]), h('b', { text: len(x[1].durationMs) }), h('h3', null, [link(x[1].url, x[1].title)]), p('meta clip', by(x[1].artists))]);
        })),
      ]);
    }

    // 9. the fine print
    card('fine-print', 'grey', [
      h('div', { class: 'half half--top' }, [h('p', { class: 'num' }, [count(s.explicit)]), p('say', (s.explicit === 1 ? 'explicit song.' : 'explicit songs.') + ' sorry mom.')]),
      h('div', { class: 'half half--bottom' }, [h('p', { class: 'num' }, [count(s.collabs)]), p('say', 'songs with two or more artists. nobody ruins alone.')]),
    ]);

    // 10. first and latest
    if (s.first && s.latest && s.first.url !== s.latest.url) {
      card('first-latest', 'dark', [
        h('div', { class: 'duo', style: 'top:0' }, [['first out', s.first], ['latest', s.latest]].map(function (x) {
          return h('div', null, [p('meta', x[0]), h('b', { class: 'day', text: day(x[1].releaseDate) }), h('h3', null, [link(x[1].url, x[1].name)]), p('meta clip', by(x[1].artists))]);
        })),
        h('div', { class: 'two', style: 'bottom:0' }, [img(big(s.first.image)), img(big(s.latest.image))]),
      ]);
    }

    // 11. plays
    if (plays) {
      card('plays', 'light', [inner([
        h('h2', { text: plays.found >= d.songs.length ? 'total plays on spotify' : 'plays we could find' }),
        h('p', { class: 'num num--long', style: 'margin-top:1.5cqw;' + (n(plays.total).length > 9 ? 'font-size:' + (184 / n(plays.total).length).toFixed(1) + 'cqw' : '') }, [count(plays.total)]),
        h('ol', { class: 'plays push' }, plays.list.slice(0, 5).map(function (x) {
          return h('li', null, [img(x.t.image), h('div', null, [h('b', { class: 'clip' }, [link(x.t.url, x.t.title)]), h('small', { class: 'clip', text: by(x.t.artists) })]), h('span', { text: n(x.v) })]);
        })),
        h('p', { class: 'meta', style: 'margin-top:3cqw', text: (plays.found >= d.songs.length ? '' : plays.found + ' of ' + d.songs.length + ' songs, ') + plays.asOf }),
      ])]);
    }

    // 12. the whole year: a square grid of covers with the title in the cells left over
    var total = d.releases.length, side = Math.ceil(Math.sqrt(total + 6)), spare = side * side - total, w = 3, tall = 1;
    for (var a = 3; a <= side; a++) for (var c = 1; c <= 4; c++) if (a * c <= spare && a * c > w * tall) { w = a; tall = c; }
    var col = Math.floor((side - w) / 2) + 1, row = Math.floor((side - tall) / 2) + 1;
    card('the-whole-year', 'dark', [h('div', { class: 'wall', style: '--k:' + side }, [
      h('div', { class: 'title', style: 'grid-area:' + row + '/' + col + '/span ' + tall + '/span ' + w }, [h('h2', { text: 'the whole year' }), p('meta', plural(total, 'release'))]),
    ].concat(d.releases.map(function (r) {
      return h('a', { href: r.url, target: '_blank', rel: 'noopener', title: r.name, 'aria-label': r.name + ', ' + by(r.artists) }, [r.image ? img(r.image) : null]);
    })))]);

    // 13. everyone
    var everyone = h('p', { class: 'everyone push' });
    d.artists.forEach(function (name, i) {
      if (i) everyone.appendChild(document.createTextNode(', '));
      everyone.appendChild(link((d.artistUrls || {})[name], name));
    });
    var chars = d.artists.join(', ').length;
    everyone.style.fontSize = Math.min(7, Math.max(3, Math.sqrt(9900 / chars))).toFixed(2) + 'cqw';
    card('everyone', 'plain', [inner([h('h2', { text: 'thank you, all ' + d.artists.length + ' of you' }), everyone])]);

    // 14. outro
    card('outro', 'dark sq--outro', [inner([
      h('img', { class: 'sword', src: '/assets/icon.svg', alt: '' }),
      h('h2', { class: 'push', text: 'see you next year' }),
      h('p', { class: 'say', style: 'margin-top:5cqw' }, ['want yours ruined? ', h('a', { href: 'mailto:jordan@ruined.us', text: 'jordan@ruined.us' })]),
    ])]);

    addSaving(year);
    watch();
  }

  // ---------- saving cards as 1080 x 1080 images ----------
  var tools = null, fontCss = null;
  function script(src) {
    return new Promise(function (ok, no) { var s = h('script', { src: src }); s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  function getTools() {
    if (!tools) tools = Promise.all([
      script('/assets/vendor/save-cards.js'),
      fetch('/assets/fonts/playfair-display-latin-400-normal.woff2').then(function (res) { return res.blob(); }).then(function (blob) {
        return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.readAsDataURL(blob); });
      }).then(function (data) { fontCss = "@font-face{font-family:'Playfair Display';font-weight:400;src:url(" + data + ") format('woff2')}"; }),
    ]).catch(function (e) { tools = null; throw e; });
    return tools;
  }
  function picture(cardEl) {
    var host = h('div', { style: 'position:fixed;left:-2000px;top:0;width:540px' });
    var copy = cardEl.cloneNode(true);
    copy.classList.add('still', 'is-in');
    copy.querySelectorAll('[data-count]').forEach(function (el) { el.textContent = n(el.getAttribute('data-count')); });
    host.appendChild(copy);
    document.body.appendChild(host);
    var opts = { width: 540, height: 540, pixelRatio: 2, fontEmbedCSS: fontCss };
    return Promise.all([].map.call(copy.querySelectorAll('img'), function (i) { return i.decode().catch(function () {}); }))
      .then(function () { return window.htmlToImage.toBlob(copy, opts); })
      .then(function () { return window.htmlToImage.toBlob(copy, opts); })   // Safari only draws pictures from the second pass on
      .then(function (blob) { host.remove(); return blob; }, function (e) { host.remove(); throw e; });
  }
  function download(blob, name) {
    var a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  // On a phone, hand the pictures to the share sheet (save to photos, or straight to instagram).
  function hand(files, fallback) {
    var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (!touch || !navigator.canShare || !navigator.canShare({ files: files })) return Promise.resolve(fallback());
    return navigator.share({ files: files }).catch(function (e) { if (e.name !== 'AbortError') return fallback(); });
  }
  function addSaving(year) {
    var cards = [].slice.call(deck.querySelectorAll('.sq'));
    var fileName = function (c) { return 'spotify-ruined-' + year + '-' + String(cards.indexOf(c) + 1).padStart(2, '0') + '-' + c.getAttribute('data-name') + '.png'; };
    cards.forEach(function (c) {
      var btn = h('button', { class: 'save', type: 'button', text: 'save image', 'aria-label': 'save image: ' + c.getAttribute('data-name').replace(/-/g, ' ') });
      btn.addEventListener('click', function () {
        btn.disabled = true; btn.textContent = 'saving…';
        getTools().then(function () { return picture(c); }).then(function (blob) { return hand([new File([blob], fileName(c), { type: 'image/png' })], function () { download(blob, fileName(c)); }); })
          .then(function () { btn.textContent = 'save image'; })
          .catch(function () { btn.textContent = 'didn’t save, try again'; }).then(function () { btn.disabled = false; });
      });
      c.parentNode.appendChild(btn);
    });
    saveAll.hidden = false;
    saveAll.addEventListener('click', function () {
      saveAll.disabled = true;
      getTools().then(function () {
        var files = [];
        return cards.reduce(function (chain, c, i) {
          return chain.then(function () { status.textContent = 'saving ' + (i + 1) + ' of ' + cards.length + '…'; return picture(c); })
            .then(function (blob) { files.push(new File([blob], fileName(c), { type: 'image/png' })); });
        }, Promise.resolve()).then(function () {
          return hand(files, function () {
            var zip = new window.JSZip();
            files.forEach(function (f) { zip.file(f.name, f); });
            return zip.generateAsync({ type: 'blob' }).then(function (blob) { download(blob, 'spotify-ruined-' + year + '.zip'); });
          });
        });
      }).then(function () { status.textContent = cards.length + ' images, 1080 × 1080, numbered in posting order.'; })
        .catch(function () { status.textContent = 'that didn’t save. try again, or save cards one at a time.'; })
        .then(function () { saveAll.disabled = false; });
    });
  }

  // ---------- motion ----------
  function watch() {
    var cards = deck.querySelectorAll('.sq');
    function show(c) { c.classList.add('is-in'); c.querySelectorAll('[data-count]').forEach(up); }
    if (!('IntersectionObserver' in window) || reduce) { cards.forEach(function (c) { c.classList.add('is-in'); c.querySelectorAll('[data-count]').forEach(function (el) { el.textContent = n(el.getAttribute('data-count')); }); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.3 });
    cards.forEach(function (c) { io.observe(c); });
  }
  function up(el) {
    var to = Number(el.getAttribute('data-count')) || 0, t0 = null, dur = Math.min(1400, 400 + to * 4);
    requestAnimationFrame(function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      el.textContent = n(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    });
  }

  load(arrivedFresh());
})();
