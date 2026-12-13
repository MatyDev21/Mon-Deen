'use strict';
/* Islam — application sans serveur. Les textes religieux viennent uniquement des fichiers data/ (voir Sources). */
const DB = {}, pending = {};
window.D = (k, v) => { DB[k] = v; };
const load = k => DB[k] ? Promise.resolve(DB[k]) : pending[k] || (pending[k] = new Promise((ok, ko) => {
  const s = document.createElement('script');
  s.src = 'data/' + k + '.js';
  s.onload = () => ok(DB[k]);
  s.onerror = () => { delete pending[k]; s.remove(); ko(new Error('Fichier introuvable : ' + s.src)); };
  document.head.appendChild(s);
}));

const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'-]/g, ' ');
const store = {
  get(k, d) { try { const v = localStorage.getItem('nour.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('nour.' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } }
};
const main = $('#main');
const page = (title, html) => { $('#title').textContent = title; main.innerHTML = html; };
const link = (href, html) => `<a class="card" href="${href}">${html}</a>`;
const opts = (list, cur) => list.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('');
let route = 0; // ignore les chargements d'une page déjà quittée

/* ---------- Récitateurs et lecture ---------- */
// verse : un fichier par verset (everyayah.com) ; sura : une sourate entière par fichier (mp3quran.net).
const RECITERS = [
  ['dossari', 'Yasser Al-Dossari', 'verse', 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/'],
  ['minshawi', 'Al-Minshawi', 'verse', 'https://everyayah.com/data/Minshawy_Murattal_128kbps/'],
  ['husary', 'Al-Husary', 'verse', 'https://everyayah.com/data/Husary_128kbps/'],
  ['sudais', 'As-Sudais', 'verse', 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/'],
  ['luhaidan', 'Muhammad Al-Luhaidan (sourate entière)', 'sura', 'https://cdn.mp3quran.net/download/audio/muhammad-luhaidan/r1/'],
  ['salimi', 'Mansour Al-Salimi (sourate entière)', 'sura', 'https://cdn.mp3quran.net/download/audio/mansour-salimi/r1/']
];
const reciter = id => RECITERS.find(r => r[0] === (id || store.get('reciter', 'dossari'))) || RECITERS[0];
const recOpts = () => opts(RECITERS.map(r => [r[0], r[1]]), reciter()[0]);
const audio = new Audio();
let play = null;
const three = n => String(n).padStart(3, '0');
// force : impose un récitateur (exemples de tajwid, qui ont besoin d'un verset précis).
function start(s, a, force) {
  const [, name, mode, base] = reciter(force);
  play = { s, a, mode, force };
  audio.src = base + three(s) + (mode === 'verse' ? three(a) : '') + '.mp3';
  audio.play().catch(() => {});
  $('#player').hidden = false;
  $('#pinfo').textContent = `${DB.index[s - 1].t} · ${mode === 'verse' ? 'verset ' + a : 'sourate entière'} · ${name.replace(' (sourate entière)', '')}`;
  mark();
}
function mark() {
  const on = play && play.mode === 'verse';
  document.querySelectorAll('.verse').forEach(e => e.classList.toggle('playing', !!on && e.id === `v${play.s}-${play.a}`));
  const el = on && document.getElementById(`v${play.s}-${play.a}`);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function move(d) {
  if (!play) return;
  if (play.mode === 'sura') { const s = play.s + d; if (s >= 1 && s <= 114) start(s, 1, play.force); else stop(); return; }
  const a = play.a + d;
  if (a >= 1 && a <= DB.index[play.s - 1].v) start(play.s, a, play.force); else stop();
}
function stop() { audio.pause(); play = null; $('#player').hidden = true; mark(); }
audio.onended = () => (play && play.mode === 'sura' ? stop() : move(1));
audio.onerror = () => { if (play) $('#pinfo').textContent = 'Audio indisponible (vérifiez la connexion ou changez de récitateur).'; };
audio.onpause = () => { $('[data-p=toggle]').textContent = '▶'; };
audio.onplay = () => { $('[data-p=toggle]').textContent = '⏸'; };
$('#player').onclick = e => {
  const p = e.target.dataset.p;
  if (p === 'prev') move(-1);
  if (p === 'next') move(1);
  if (p === 'stop') stop();
  if (p === 'toggle') audio.paused ? audio.play().catch(() => {}) : audio.pause();
};

/* ---------- Retours visuels ---------- */
let toastTimer, clock = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1600);
}
const ring = p => `<div class="ring" style="--p:${p}"><i>${p < 10 ? p.toFixed(1) : Math.round(p)} %</i></div>`;
const totalRead = () => Object.values(store.get('done', {})).reduce((s, v) => s + v.length, 0);
addEventListener('scroll', () => {
  const h = document.documentElement.scrollHeight - innerHeight;
  $('#scroll').style.width = h > 0 ? (100 * scrollY / h) + '%' : '0';
}, { passive: true });

/* ---------- Accueil ---------- */
function countdown() {
  const el = $('#count');
  if (!el) return;
  const now = new Date(), today = prayerTimes(now);
  let next = today.list.find(x => x[1] > now && x[0] !== 'Lever du soleil');
  if (!next) next = prayerTimes(new Date(+now + 864e5)).list[0];
  const sec = Math.max(0, Math.floor((next[1] - now) / 1000));
  const two = n => String(n).padStart(2, '0');
  $('#pname').textContent = `${next[0]} à ${today.fmt(next[1])}`;
  el.textContent = `${two(Math.floor(sec / 3600))}:${two(Math.floor(sec / 60) % 60)}:${two(sec % 60)}`;
}
async function home(token) {
  const last = store.get('last', null);
  // Verset du jour : tiré du texte du Coran, change chaque jour.
  let n = (Math.floor(Date.now() / 864e5) * 37) % 6236 + 1, s = 0;
  while (n > DB.index[s].v) n -= DB.index[s++].v;
  const q = await load('q/' + (s + 1));
  if (token !== route) return;
  const pct = totalRead() / 62.36;
  const p = profile();
  page('Mon Deen', `${p ? `<h2 class="greet">Assalamou alaykoum, ${esc(p.prenom)}</h2>` : ''}<a class="card hero" href="#/priere"><div class="mut">Prochaine prière · ${esc(place().name)}</div><b id="pname"></b><div class="count" id="count"></div></a>
  <a class="card split" href="${last ? `#/sourate/${last[0]}/${last[1]}` : '#/coran'}">${ring(pct)}<div><b>${last ? 'Reprendre la lecture' : 'Commencer la lecture'}</b><div class="mut">${last ? `${esc(DB.index[last[0] - 1].t)}, verset ${last[1]}` : 'Votre progression s’affichera ici'}</div></div></a>` +
    [['Au quotidien', [['coran', 'book-open', 'Coran et tafsir'], ['priere', 'landmark', 'Prières'], ['qibla', 'compass', 'Qibla'], ['invocations', 'hand-heart', 'Azkar et invocations'], ['tasbih', 'sparkles', 'Compteur de dhikr'], ['hadiths', 'scroll-text', 'Hadiths']]],
      ['Histoires', [['prophetes', 'moon-star', 'Les prophètes'], ['hommes', 'user-round', 'Hommes du Coran'], ['sahaba', 'users', 'Les Compagnons'], ['femmes', 'flower-2', 'Femmes de l’islam'], ['femmescoran', 'heart', 'Femmes du Coran']]],
      ['Apprendre', [['arabe', 'languages', 'Apprendre l’arabe'], ['tajwid', 'graduation-cap', 'Tajwid']]],
      ['Mon espace', [['progres', 'chart-column', 'Ma progression'], ['favoris', 'star', 'Favoris'], ['profil', 'user-round', 'Profil et notifications'], ['sources', 'info', 'Sources']]]]
      .map(([t, l]) => `<h3>${t}</h3>` + grid(l.map(([h, i, n]) => tile('#/' + h, i, n)).join(''))).join('') +
    `<a class="card" href="#/sourate/${s + 1}/${n}"><b>Verset du jour</b><div class="ar" lang="ar">${esc(q.a[n - 1])}</div><div>${esc(q.f[n - 1])}</div><div class="mut">${esc(DB.index[s].t)} ${s + 1}:${n}</div></a>`);
  countdown();
  clock = setInterval(countdown, 1000);
}

/* ---------- Coran ---------- */
const badge = s => `<span class="badge ${s.type}">${s.type === 'meccan' ? '🕋 La Mecque' : '🕌 Médine'}</span>`;
function filterList(input, sel) {
  input.oninput = () => {
    const q = norm(input.value);
    document.querySelectorAll(sel).forEach(e => { e.hidden = !norm(e.textContent).includes(q); });
  };
}
function quran() {
  const done = store.get('done', {});
  const count = t => DB.index.filter(s => s.type === t).length;
  page('Coran', `<input type="search" id="q" placeholder="Chercher une sourate (nom ou numéro)">
    <div class="chips"><button class="b on" data-t="">Toutes (114)</button><button class="b" data-t="meccan">Mecquoises (${count('meccan')})</button><button class="b" data-t="medinan">Médinoises (${count('medinan')})</button></div><div class="grid">` + DB.index.map(s => {
    const n = (done[s.n] || []).length;
    return `<a class="card tile sourate" data-type="${s.type}" href="#/sourate/${s.n}"><span class="num">${s.n}</span><span class="ar">${esc(s.ar)}</span><b>${esc(s.t)}</b><small class="mut">${esc(s.f)} · ${s.v} v.${n ? ` · ${n} lus` : ''}</small>${badge(s)}</a>`;
  }).join('') + '</div>');
  let type = '';
  const apply = () => {
    const q = norm($('#q').value);
    main.querySelectorAll('.sourate').forEach(e => { e.hidden = (type && e.dataset.type !== type) || !norm(e.textContent).includes(q); });
  };
  $('#q').oninput = apply;
  main.onclick = e => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    type = b.dataset.t;
    main.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b));
    apply();
  };
}

const TAFSIRS = { mk: 'Al-Mukhtasar (français)', ik: 'Ibn Kathir (arabe)', ie: 'Ibn Kathir abrégé (anglais)' };
async function sura(n, target, token) {
  const info = DB.index[n - 1];
  if (!info) return quran();
  const q = await load('q/' + n);
  if (token !== route) return;
  document.body.classList.add('sura');
  const done = new Set(store.get('done', {})[n] || []);
  const tafsir = store.get('tafsir', 'mk');
  page(`${info.n}. ${info.t}`, `<div>${badge(info)} <span class="mut">${info.v} versets</span></div><div class="row">
    <label class="mut">Récitateur <select id="rec">${recOpts()}</select></label>
    <label class="mut">Tafsir <select id="taf">${opts(Object.entries(TAFSIRS), tafsir)}</select></label></div>
    <div class="row"><button class="b" data-act="playall">▶ Écouter la sourate</button><button class="b" data-act="all">Tout marquer comme lu</button><button class="b" data-act="small" aria-label="Réduire le texte arabe">ع−</button><button class="b" data-act="big" aria-label="Agrandir le texte arabe">ع+</button></div>` +
    q.a.map((t, i) => `<article class="card verse" id="v${n}-${i + 1}" data-a="${i + 1}"><div class="layout"><div>
      <div class="mut">${n}:${i + 1}</div><div class="ar" lang="ar">${esc(t)}</div><p>${esc(q.f[i])}</p>
      <div class="row"><button class="b" data-act="play">▶ Écouter</button><button class="b" data-act="tafsir">Tafsir</button>
      <button class="b" data-act="fav" aria-label="Favori">${store.get('fav', []).includes(`${n}:${i + 1}`) ? '★' : '☆'}</button>
      <button class="b ${done.has(i + 1) ? 'on' : ''}" data-act="read">${done.has(i + 1) ? '✓ Lu' : 'Marquer lu'}</button></div>
    </div></div></article>`).join('') +
    `<div class="row">${n > 1 ? `<a class="b card" href="#/sourate/${n - 1}">‹ Sourate précédente</a>` : ''}${n < 114 ? `<a class="b card" href="#/sourate/${n + 1}">Sourate suivante ›</a>` : ''}</div>`);
  $('#rec').onchange = e => { store.set('reciter', e.target.value); if (play) start(play.s, play.a); };
  $('#taf').onchange = e => {
    store.set('tafsir', e.target.value);
    document.querySelectorAll('.layout.open').forEach(l => showTafsir(n, l, true));
  };
  const save = () => {
    const all = store.get('done', {});
    all[n] = [...done].sort((a, b) => a - b);
    store.set('done', all);
  };
  const paint = (art) => {
    const b = art.querySelector('[data-act=read]'), ok = done.has(+art.dataset.a);
    b.classList.toggle('on', ok); b.textContent = ok ? '✓ Lu' : 'Marquer lu';
  };
  main.onclick = e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const art = b.closest('.verse'), a = art && +art.dataset.a, act = b.dataset.act;
    if (act === 'fav') {
      const f = new Set(store.get('fav', [])), k = `${n}:${a}`;
      f.has(k) ? f.delete(k) : f.add(k);
      store.set('fav', [...f]); b.textContent = f.has(k) ? '★' : '☆';
      toast(f.has(k) ? 'Ajouté aux favoris' : 'Retiré des favoris');
    }
    if (act === 'big' || act === 'small') {
      const size = Math.min(44, Math.max(22, store.get('ar', 28) + (act === 'big' ? 3 : -3)));
      store.set('ar', size); document.body.style.setProperty('--ar', size + 'px');
    }
    if (act === 'playall') start(n, 1);
    if (act === 'play') { start(n, a); store.set('last', [n, a]); if (play.mode === 'sura') toast('Ce récitateur lit la sourate entière'); }
    if (act === 'all') { q.a.forEach((_, i) => done.add(i + 1)); save(); document.querySelectorAll('.verse').forEach(paint); toast('Sourate marquée comme lue ✓'); }
    if (act === 'read') { done.has(a) ? done.delete(a) : done.add(a); save(); store.set('last', [n, a]); paint(art); navigator.vibrate?.(20); toast(done.size === info.v ? 'Sourate terminée ✓' : `${done.size} / ${info.v} versets lus`); }
    if (act === 'tafsir') { showTafsir(n, art.querySelector('.layout')); store.set('last', [n, a]); }
  };
  if (target) document.getElementById(`v${n}-${target}`)?.scrollIntoView();
  mark();
}
async function showTafsir(n, layout, refresh) {
  const old = layout.querySelector('.taf');
  if (old) { old.remove(); if (!refresh) { layout.classList.remove('open'); return; } }
  const key = store.get('tafsir', 'mk'), a = +layout.closest('.verse').dataset.a;
  const box = document.createElement('div');
  box.className = 'taf'; box.textContent = 'Chargement…';
  layout.appendChild(box); layout.classList.add('open');
  try {
    const d = await load(`t/${key}/${n}`);
    box.dir = key === 'ik' ? 'rtl' : 'ltr';
    box.textContent = (d.t[d.i[a - 1]] || 'Pas de commentaire pour ce verset dans cette édition.').replace(/<[^>]+>/g, '') + `\n\n— ${TAFSIRS[key]}`;
  } catch (e) { box.textContent = e.message; }
}

/* ---------- Progression ---------- */
function progress() {
  const done = store.get('done', {});
  const total = Object.values(done).reduce((s, v) => s + v.length, 0);
  const rows = DB.index.filter(s => (done[s.n] || []).length);
  const full = rows.filter(s => done[s.n].length === s.v).length;
  const bar = p => `<div class="bar"><i style="width:${p}%"></i></div>`;
  page('Ma progression', `<div class="card split">${ring(total / 62.36)}<div><b>${total} versets lus sur 6236</b><div class="mut">${full} sourate(s) terminée(s)</div></div></div>` +
    (rows.length ? rows.map(s => link('#/sourate/' + s.n, `<b>${esc(s.t)}</b> <span class="mut">${done[s.n].length}/${s.v}</span>${bar(100 * done[s.n].length / s.v)}`)).join('') : '<p>Marquez des versets comme lus pour suivre votre avancée.</p>') +
    `<button class="b" id="reset">Effacer ma progression</button><p class="mut">La progression est enregistrée uniquement sur cet appareil.</p>`);
  $('#reset').onclick = () => { if (confirm('Effacer toute la progression ?')) { store.set('done', {}); store.set('last', null); progress(); } };
}

/* ---------- Prières et qibla ---------- */
const CITIES = [['Dakar', 14.6928, -17.4467], ['Thiès', 14.791, -16.9359], ['Touba', 14.8667, -15.8833], ['Saint-Louis (Sénégal)', 16.0326, -16.4818], ['Kaolack', 14.1652, -16.0758], ['Ziguinchor', 12.5681, -16.2733],
  ['Abidjan', 5.36, -4.0083], ['Bamako', 12.6392, -8.0029], ['Conakry', 9.6412, -13.5784], ['Nouakchott', 18.0735, -15.9582], ['Casablanca', 33.5731, -7.5898], ['Alger', 36.7538, 3.0588], ['Tunis', 36.8065, 10.1815],
  ['Paris', 48.8566, 2.3522], ['Lyon', 45.764, 4.8357], ['Marseille', 43.2965, 5.3698], ['Bruxelles', 50.8503, 4.3517], ['Montréal', 45.5019, -73.5674], ['La Mecque', 21.4225, 39.8262]];
const METHODS = [['MuslimWorldLeague', 'Ligue islamique mondiale'], ['Egyptian', 'Autorité égyptienne'], ['UmmAlQura', 'Umm al-Qura'], ['France12', 'France (UOIF, 12°)'], ['NorthAmerica', 'ISNA'], ['Karachi', 'Karachi'], ['Dubai', 'Dubaï'], ['Qatar', 'Qatar'], ['Kuwait', 'Koweït'], ['Turkey', 'Turquie']];
const place = () => store.get('place', { name: 'Dakar', lat: 14.6928, lon: -17.4467, local: false });
function placeForm() {
  const p = place();
  return `<div class="row"><select id="city"><option value="">${esc(p.name)} (actuel)</option>${CITIES.map((c, i) => `<option value="${i}">${esc(c[0])}</option>`).join('')}</select><button class="b" id="gps">Ma position</button></div><div class="mut" id="gpsmsg">${p.lat.toFixed(3)}, ${p.lon.toFixed(3)}</div>`;
}
function bindPlace(redraw) {
  $('#city').onchange = e => { const c = CITIES[e.target.value]; if (c) { store.set('place', { name: c[0], lat: c[1], lon: c[2], local: false }); redraw(); } };
  $('#gps').onclick = () => {
    if (!navigator.geolocation) { $('#gpsmsg').textContent = 'Localisation indisponible : choisissez une ville.'; return; }
    navigator.geolocation.getCurrentPosition(
      r => { store.set('place', { name: 'Ma position', lat: r.coords.latitude, lon: r.coords.longitude, local: true }); redraw(); },
      () => { $('#gpsmsg').textContent = 'Position refusée ou indisponible : choisissez une ville.'; });
  };
}
// Fuseau : heure de l'appareil pour « Ma position », sinon celui de la ville choisie.
const ZONES = { Paris: 'Europe/Paris', Lyon: 'Europe/Paris', Marseille: 'Europe/Paris', Bruxelles: 'Europe/Brussels', 'Montréal': 'America/Toronto', 'La Mecque': 'Asia/Riyadh', Casablanca: 'Africa/Casablanca', Alger: 'Africa/Algiers', Tunis: 'Africa/Tunis' };
function prayerTimes(date) {
  const p = place(), m = store.get('method', 'MuslimWorldLeague'), asr = store.get('asr', 'Shafi');
  const params = m === 'France12' ? new adhan.CalculationParameters('Other', 12, 12) : adhan.CalculationMethod[m]();
  params.madhab = adhan.Madhab[asr];
  params.highLatitudeRule = adhan.HighLatitudeRule.recommended(new adhan.Coordinates(p.lat, p.lon));
  const zone = p.local ? undefined : ZONES[p.name] || 'UTC'; // les autres villes proposées sont en UTC+0
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date).split('-').map(Number);
  const t = new adhan.PrayerTimes(new adhan.Coordinates(p.lat, p.lon), new Date(ymd[0], ymd[1] - 1, ymd[2]), params);
  const list = [['Fajr', t.fajr], ['Lever du soleil', t.sunrise], ['Dhuhr', t.dhuhr], ['Asr', t.asr], ['Maghrib', t.maghrib], ['Isha', t.isha]];
  const fmt = d => isNaN(d) ? '—' : d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: zone });
  return { list, fmt };
}
function prayers() {
  const m = store.get('method', 'MuslimWorldLeague'), asr = store.get('asr', 'Shafi');
  const { list, fmt } = prayerTimes(new Date());
  const next = list.find(x => x[1] > new Date() && x[0] !== 'Lever du soleil');
  page('Horaires de prière', placeForm() + `<div class="card times">${list.map(x => `<div class="${next && next[0] === x[0] ? 'next' : ''}"><span>${x[0]}</span><span>${fmt(x[1])}</span></div>`).join('')}</div>
    <div class="row"><label class="mut">Méthode <select id="met">${opts(METHODS, m)}</select></label><label class="mut">Asr <select id="asr">${opts([['Shafi', 'Standard (malikite, chafiite, hanbalite)'], ['Hanafi', 'Hanafite']], asr)}</select></label></div>
    <p class="mut">Horaires calculés avec la bibliothèque Adhan. Comparez avec ceux de votre mosquée, qui font référence.</p>${link('#/qibla', 'Voir la direction de la qibla')}`);
  bindPlace(prayers);
  $('#met').onchange = e => { store.set('method', e.target.value); prayers(); };
  $('#asr').onchange = e => { store.set('asr', e.target.value); prayers(); };
}
let onOrient = null;
function qibla() {
  const p = place(), angle = adhan.Qibla(new adhan.Coordinates(p.lat, p.lon));
  page('Qibla', placeForm() + `<div id="compass"><div id="needle" style="transform:rotate(${angle}deg)"></div></div>
    <p style="text-align:center"><b>${angle.toFixed(1)}° depuis le nord géographique</b> (sens horaire)</p>
    <div class="row" style="justify-content:center"><button class="b" id="live">Activer la boussole</button></div>
    <p class="mut" id="cmsg">Sans boussole, le haut du cercle représente le nord. La boussole d'un téléphone peut se tromper près d'objets métalliques : vérifiez avec la mosquée.</p>`);
  bindPlace(qibla);
  $('#live').onclick = async () => {
    try {
      if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0;
      stopCompass();
      let got = false;
      onOrient = e => {
        const head = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null);
        const needle = $('#needle');
        if (head === null || !needle) return;
        got = true;
        needle.style.transform = `rotate(${angle - head - (screen.orientation?.angle || 0)}deg)`;
        $('#cmsg').textContent = 'Posez le téléphone à plat : l’aiguille indique la qibla.';
      };
      addEventListener('deviceorientationabsolute', onOrient);
      addEventListener('deviceorientation', onOrient);
      setTimeout(() => { if (!got && $('#cmsg')) $('#cmsg').textContent = 'Aucune boussole détectée. Utilisez l’angle affiché.'; }, 2000);
    } catch { $('#cmsg').textContent = 'Boussole non autorisée. Utilisez l’angle affiché.'; }
  };
}
function stopCompass() {
  if (!onOrient) return;
  removeEventListener('deviceorientationabsolute', onOrient);
  removeEventListener('deviceorientation', onOrient);
  onOrient = null;
}

/* ---------- Invocations ---------- */
const AZKAR = /matin et du soir|avant de dormir|réveil|salut final de la prière/i;
async function invocations(i, token) {
  const c = await load('citadelle');
  if (token !== route) return;
  if (i === undefined) {
    const ics = await load('icons');
    if (token !== route) return;
    const item = (x, k) => tile('#/invocations/' + k, ics[k], esc(x.t), x.d.length + (x.d.length > 1 ? ' invocations' : ' invocation'));
    page('La Citadelle du musulman', `<input type="search" id="q" placeholder="Chercher (matin, voyage, repas…)"><h3>Azkar quotidiens</h3>${grid(c.map((x, k) => AZKAR.test(x.t) ? item(x, k) : '').join(''))}<h3>Tous les chapitres</h3>${grid(c.map(item).join(''))}`);
    filterList($('#q'), 'main .tile');
    return;
  }
  const ch = c[i];
  if (!ch) return;
  page(ch.t, ch.d.map(([a, tr, f, src]) => `<div class="card"><div class="ar" lang="ar">${esc(a)}</div>${tr ? `<p class="mut"><i>${esc(tr)}</i></p>` : ''}<p>${esc(f)}</p><p class="mut">Source : ${esc(src || 'non précisée dans l’édition')}</p><div class="tasbih"><button class="tap" data-count="0" aria-label="Compter">0</button><button class="b" data-reset>↺ Remettre à zéro</button></div></div>`).join(''));
  main.onclick = e => {
    const b = e.target.closest('[data-count]');
    if (b) {
      b.dataset.count = +b.dataset.count + 1; b.textContent = b.dataset.count;
      b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
      navigator.vibrate?.(30);
    }
    const r = e.target.closest('[data-reset]');
    if (r) { const t = r.previousElementSibling; t.dataset.count = 0; t.textContent = 0; toast('Compteur remis à zéro'); }
  };
}

/* ---------- Hadiths ---------- */
async function hadiths(book, sec, token) {
  const h = await load('hadiths');
  if (token !== route) return;
  if (!book) return page('Hadiths', Object.entries(h).map(([k, v]) => link('#/hadiths/' + k, `<b>${esc(v.label)}</b><div class="mut">${v.sections.reduce((n, s) => n + s[2], 0)} hadiths</div>`)).join(''));
  const b = h[book];
  if (!b) return;
  if (!sec && b.sections.length === 1) sec = b.sections[0][0];
  if (!sec) {
    page(b.label, `<input type="search" id="q" placeholder="Chercher un mot dans tout le recueil">
      <div id="res"></div><div id="secs">${b.sections.map(s => link(`#/hadiths/${book}/${s[0]}`, `Livre ${esc(s[0])} · ${esc(s[1])} <span class="mut">(${s[2]})</span>`)).join('')}</div>`);
    let timer;
    $('#q').oninput = e => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const q = norm(e.target.value.trim()), res = $('#res');
        if (!res) return;
        $('#secs').hidden = q.length >= 3;
        if (q.length < 3) { res.innerHTML = ''; return; }
        res.textContent = 'Recherche…';
        const all = await Promise.all(b.sections.map(s => load(`h/${book}/${s[0]}`)));
        if (token !== route || norm(e.target.value.trim()) !== q) return;
        const found = all.flat().filter(x => norm(x[1]).includes(q));
        res.innerHTML = `<p class="mut">${found.length} résultat(s)${found.length > 50 ? ', 50 affichés' : ''}</p>` + found.slice(0, 50).map(x => card(x, b.label)).join('');
      }, 350);
    };
    return;
  }
  const list = await load(`h/${book}/${sec}`);
  if (token !== route) return;
  page(b.label, list.map(x => card(x, b.label)).join(''));
}
const card = ([n, fr, ar], label) => `<div class="card">${ar ? `<div class="ar" lang="ar">${esc(ar)}</div>` : ''}<p>${esc(fr)}</p><p class="mut">${esc(label)}, n° ${n}</p></div>`;

/* ---------- Prophètes : liste (les récits sont dans extra.js) ---------- */
const PROPHETS = [
  ['Adam', '2:30-39 7:11-25 20:115-123'], ['Idris', '19:56-57 21:85-86'], ['Nouh (Noé)', '11:25-49 71:1-28'], ['Houd', '7:65-72 11:50-60'],
  ['Salih', '7:73-79 11:61-68'], ['Ibrahim (Abraham)', '6:74-83 19:41-50 21:51-73 37:83-113'], ['Lout (Loth)', '7:80-84 11:77-83'],
  ['Ismaïl (Ismaël)', '2:125-129 19:54-55 37:101-107'], ['Ishaq (Isaac)', '11:69-73 37:112-113'], ['Yaqoub (Jacob)', '2:132-133 12:83-87'],
  ['Youssouf (Joseph)', '12:4-101'], ['Chouayb', '7:85-93 11:84-95'], ['Ayyoub (Job)', '21:83-84 38:41-44'], ['Dhoul-Kifl', '21:85-86 38:48-48'],
  ['Moussa (Moïse)', '20:9-98 28:3-43'], ['Haroun (Aaron)', '7:142-151 20:29-36'], ['Daoud (David)', '21:78-80 38:17-26'],
  ['Soulayman (Salomon)', '27:15-44 38:30-40'], ['Ilyas (Élie)', '6:85-85 37:123-132'], ['Al-Yasa (Élisée)', '6:86-86 38:48-48'],
  ['Younous (Jonas)', '10:98-98 21:87-88 37:139-148'], ['Zakariya (Zacharie)', '3:37-41 19:2-11'], ['Yahya (Jean)', '19:12-15 21:89-90'],
  ['Issa (Jésus)', '3:45-59 5:110-118 19:16-36'], ['Muhammad ﷺ', '3:144-144 33:40-40 47:2-2 48:29-29 93:1-11']
];
const range = r => r.split(/[:-]/).map(Number); // "2:30-33" -> [2, 30, 33]
const refLink = r => { const [s, a] = range(r); return `<a class="ref" href="#/sourate/${s}/${a}">${r}</a>`; };
/* ---------- Tajwid ---------- */
// Résumés rédigés pour l'application (à vérifier avec un enseignant). Exemples : versets chargés depuis le texte Tanzil.
const RULES = [
  ['Noun sakin et tanwin : izhar (clarté)', 'Devant les six lettres de gorge (ء ه ع ح غ خ), le noun est prononcé clairement.', 1, 7, '« an‘amta »'],
  ['Idgham (fusion) avec ghunna', 'Devant ي ن م و, le noun se fond dans la lettre suivante avec un son nasal (entre deux mots).', 2, 8, '« man yaqoulou »'],
  ['Idgham sans ghunna', 'Devant ل et ر, le noun se fond dans la lettre sans son nasal.', 2, 2, '« houdan lil-mouttaqin »'],
  ['Iqlab (transformation)', 'Devant ب, le noun devient un son « m » nasalisé.', 2, 27, '« min ba‘di »'],
  ['Ikhfa (dissimulation)', 'Devant les quinze autres lettres, le noun est à demi caché, avec ghunna.', 2, 3, '« younfiqoun »'],
  ['Noun et mim avec chadda', 'Le noun ou le mim doublé porte une ghunna (environ deux temps).', 78, 1, '« ‘amma »'],
  ['Mim sakin : ikhfa chafawi', 'Devant ب, le mim est dissimulé avec ghunna.', 105, 4, '« tarmihim bi-hijara »'],
  ['Mim sakin : idgham', 'Devant un autre mim, les deux se fondent avec ghunna.', 106, 4, '« at‘amahoum min »'],
  ['Mim sakin : izhar chafawi', 'Devant les autres lettres, le mim est prononcé clairement.', 105, 2, '« alam yaj‘al »'],
  ['Lam qamariyya', 'Le lam de l’article est prononcé devant les lettres « lunaires ».', 1, 2, '« al-hamdou »'],
  ['Lam chamsiyya', 'Le lam de l’article est assimilé à la lettre « solaire » qui suit.', 1, 1, '« ar-rahmân »'],
  ['Qalqala (rebond)', 'Les lettres ق ط ب ج د sans voyelle (ou à l’arrêt) sont prononcées avec un léger rebond.', 112, 1, '« ahad » à l’arrêt'],
  ['Madd tabi‘i (naturel)', 'Allongement de deux temps avec ا و ي, sans hamza ni soukoun après.', 2, 30, '« qâla »'],
  ['Madd mouttasil', 'La hamza suit la lettre d’allongement dans le même mot : allongement obligatoire (4 à 5 temps).', 110, 1, '« jâ’a »'],
  ['Madd mounfasil', 'La hamza est au début du mot suivant : allongement permis (4 à 5 temps, ou 2 selon la voie de lecture).', 108, 1, '« innâ a‘taynâka »'],
  ['Madd lazim', 'Un soukoun permanent (ou une chadda) suit la lettre d’allongement : six temps.', 1, 7, '« ad-dâllîn »']
];
async function tajwid(token) {
  const data = await Promise.all(RULES.map(r => load('q/' + r[2])));
  const tuhfa = await load('tuhfa');
  if (token !== route) return;
  page('Règles de tajwid', `<p class="mut">Résumés rédigés pour l’application, d’après le plan du poème « Tuhfat al-Atfal » de Sulayman al-Jamzouri (texte arabe plus bas). Le tajwid s’apprend à l’oral : faites vérifier par un enseignant.</p>` +
    RULES.map(([t, d, s, a, ex], k) => `<div class="card"><b>${t}</b><p>${d}</p><div class="mut">Exemple : ${ex} (${s}:${a})</div><div class="ar" lang="ar">${esc(data[k].a[a - 1])}</div><button class="b" data-s="${s}" data-a="${a}">▶ Écouter le verset</button></div>`).join('') +
    `<h3>Tuhfat al-Atfal (texte arabe)</h3><p class="mut">Édition numérisée du corpus OpenITI ; elle peut contenir des coquilles.</p>` +
    tuhfa.map(([t, v]) => `<details class="card"><summary dir="rtl">${esc(t)}</summary>${v.map(h => `<div class="ar" lang="ar" style="font-size:22px">${h.map(esc).join(' ۞ ')}</div>`).join('')}</details>`).join(''));
  main.onclick = e => { const b = e.target.closest('[data-s]'); if (b) start(+b.dataset.s, +b.dataset.a, reciter()[2] === 'sura' ? 'husary' : undefined); };
}

/* ---------- Sources ---------- */
function sources() {
  const s = [
    ['Texte arabe du Coran', 'Tanzil (tanzil.net), édition Uthmani, reproduite sans modification.'],
    ['Traduction française', 'Muhammad Hamidullah, édition révisée diffusée par QuranEnc.com (copie fawazahmed0/quran-api).'],
    ['Tafsir', 'Al-Mukhtasar (français), Ibn Kathir (arabe) et Ibn Kathir abrégé (anglais), via spa5k/tafsir_api.'],
    ['Hadiths', 'fawazahmed0/hadith-api : al-Bukhari, Muslim, 40 an-Nawawi, 40 qudsi. Le traducteur français n’y est pas nommé. Les recueils qudsi et Nawawi ne sont pas des recueils « Sahih » : vérifiez le degré d’un hadith auprès d’un savant.'],
    ['Invocations', '« La Citadelle du musulman », Sa‘id al-Qahtani, édition arabe-français de Badr B. (diffusion libre, vente interdite), github.com/Kiwifu/la-citadelle-du-musulman.'],
    ['Tuhfat al-Atfal', 'Corpus OpenITI.'],
    ['Récitations', 'everyayah.com (Al-Dossari, Al-Minshawi, Al-Husary, As-Sudais) et mp3quran.net (Al-Luhaidan, Al-Salimi). Connexion Internet nécessaire.'],
    ['Récits (prophètes, hommes et femmes du Coran)', 'Versets (Tanzil, Hamidullah) et explications du tafsir Al-Mukhtasar. Aucune narration ajoutée ; seuls les titres et le choix des passages sont de l’application.'],
    ['Compagnons et femmes de l’islam', 'Hadiths d’al-Bukhari et Muslim (fawazahmed0/hadith-api), sélectionnés automatiquement par le nom.'],
    ['Apprendre l’arabe et tajwid', 'Explications rédigées pour l’application, à vérifier avec un enseignant. Les mots d’exemple viennent du texte Tanzil.'],
    ['Icônes', 'Lucide (licence ISC).'],
    ['Horaires et qibla', 'Bibliothèque Adhan (Batoul Apps, licence MIT).']
  ];
  page('Sources', s.map(x => `<div class="card"><b>${x[0]}</b><p>${x[1]}</p></div>`).join(''));
}

/* ---------- Tasbih et favoris ---------- */
function tasbih() {
  const WORDS = [['أَسْتَغْفِرُ اللَّهَ', 'Astaghfiroullah'], ['سُبْحَانَ اللَّهِ', 'Soubhan Allah'], ['الْحَمْدُ لِلَّهِ', 'Al-hamdou lillah'], ['لَا إِلَٰهَ إِلَّا اللَّهُ', 'La ilaha illa Allah'], ['اللَّهُ أَكْبَرُ', 'Allahou akbar'], ['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'Soubhan Allahi wa bihamdih'], ['لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'La hawla wa la qouwwata illa billah']];
  const day = new Date().toLocaleDateString('fr-CA');
  let saved = store.get('dhikr', {});
  if (saved.day !== day) saved = { day, c: {} };
  let w = 0, goal = 33;
  page('Compteur de dhikr', `<div class="chips">${WORDS.map((x, i) => `<button class="b" data-w="${i}">${x[1]}</button>`).join('')}</div>
    <div class="ar center" id="word"></div><button class="tap" id="big" aria-label="Compter"></button>
    <div class="bar"><i id="gbar"></i></div><p class="mut center" id="total"></p>
    <div class="row center">${[33, 99, 100].map(g => `<button class="b" data-g="${g}">Objectif ${g}</button>`).join('')}<button class="b" data-g="0">↺ Remettre à zéro</button></div>
    ${link('#/invocations/130', 'Les mérites du tasbih, avec leurs sources')}${link('#/invocations/129', 'La demande de pardon, avec ses sources')}`);
  const paint = () => {
    const n = saved.c[w] || 0;
    $('#word').textContent = WORDS[w][0]; $('#big').textContent = n;
    $('#gbar').style.width = Math.min(100, 100 * n / goal) + '%';
    $('#total').textContent = `Total aujourd’hui : ${Object.values(saved.c).reduce((a, b) => a + b, 0)}`;
    main.querySelectorAll('[data-w]').forEach(b => b.classList.toggle('on', +b.dataset.w === w));
    main.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', +b.dataset.g === goal));
    store.set('dhikr', saved);
  };
  main.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'big') {
      const n = saved.c[w] = (saved.c[w] || 0) + 1;
      b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
      navigator.vibrate?.(n === goal ? [80, 60, 80] : 20);
      if (n === goal) toast('Objectif atteint ✓');
    } else if (b.dataset.w) w = +b.dataset.w;
    else if (+b.dataset.g) goal = +b.dataset.g;
    else saved.c[w] = 0;
    paint();
  };
  paint();
}
async function favorites(token) {
  const fav = store.get('fav', []).map(k => k.split(':').map(Number));
  const data = await Promise.all(fav.map(f => load('q/' + f[0])));
  if (token !== route) return;
  page('Mes favoris', fav.map(([s, a], i) => link(`#/sourate/${s}/${a}`, `<div class="mut">${esc(DB.index[s - 1].t)} ${s}:${a}</div><div class="ar" lang="ar">${esc(data[i].a[a - 1])}</div>${esc(data[i].f[a - 1])}`)).join('') || '<p>Touchez ☆ sous un verset pour l’ajouter ici.</p>');
}
document.body.style.setProperty('--ar', store.get('ar', 28) + 'px');

/* ---------- Navigation ---------- */
async function go() {
  const [, name = '', a, b] = location.hash.split('/');
  const token = ++route;
  main.onclick = null;
  stopCompass();
  clearInterval(clock);
  main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
  document.body.classList.remove('sura');
  $('#back').hidden = !name;
  document.querySelectorAll('nav a').forEach(x => x.classList.toggle('on', x.getAttribute('href') === '#/' + name));
  scrollTo(0, 0);
  const num = a === undefined ? undefined : +a;
  try {
    await load('index');
    await load('q/1');
    const views = {
      '': () => home(token), coran: quran, sourate: () => sura(num, +b || 0, token), progres: progress, priere: prayers, qibla,
      invocations: () => invocations(num, token), hadiths: () => hadiths(a, b, token), prophetes: () => stories('prophetes', num, token), hommes: () => stories('hommes', num, token), femmescoran: () => stories('femmescoran', num, token),
      sahaba: () => people('sahaba', num, token), femmes: () => people('femmes', num, token), arabe: () => arabic(a, b, token), profil: profilePage, tasbih, favoris: () => favorites(token), tajwid: () => tajwid(token), sources
    };
    await (views[name] || views[''])();
  } catch (e) {
    page('Erreur', `<div class="card">${esc(e.message)}<p>Vérifiez que le dossier a été entièrement extrait du fichier ZIP.</p></div>`);
  }
}
$('#back').onclick = () => history.length > 1 ? history.back() : (location.hash = '#/');
addEventListener('hashchange', go);
go();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
