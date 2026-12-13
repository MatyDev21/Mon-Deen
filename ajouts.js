'use strict';
/* Ajouts : récitateurs supplémentaires, mode clair/sombre, adhan. Chargé après app.js, sans le modifier. */

/* ---------- Récitateurs (verset par verset, everyayah.com) ---------- */
[['alafasy', 'Mishary Al-Afasy', 'Alafasy_128kbps'],
 ['abdulbasit', 'Abdul Basit (murattal)', 'Abdul_Basit_Murattal_192kbps'],
 ['maher', 'Maher Al-Muaiqly', 'MaherAlMuaiqly128kbps'],
 ['shuraym', 'Saoud Ash-Shuraym', 'Saood_ash-Shuraym_128kbps'],
 ['shatri', 'Abu Bakr Ash-Shatri', 'Abu_Bakr_Ash-Shaatree_128kbps'],
 ['ghamdi', 'Saad Al-Ghamdi', 'Ghamadi_40kbps'],
 ['ajamy', 'Ahmed Al-Ajamy', 'ahmed_ibn_ali_al_ajamy_128kbps'],
 ['qatami', 'Nasser Al-Qatami', 'Nasser_Alqatami_128kbps'],
 ['rifai', 'Hani Ar-Rifai', 'Hani_Rifai_192kbps'],
 ['hudhaify', 'Ali Al-Hudhaify', 'Hudhaify_128kbps'],
 ['ayyoub', 'Muhammad Ayyoub', 'Muhammad_Ayyoub_128kbps']
].forEach(([id, name, dir]) => RECITERS.push([id, name, 'verse', `https://everyayah.com/data/${dir}/`]));

/* ---------- Mode clair / sombre ---------- */
const themeBtn = document.createElement('button');
themeBtn.id = 'theme';
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  themeBtn.innerHTML = (window.ICONS && ICONS[t === 'dark' ? 'sun' : 'moon']) || (t === 'dark' ? '☀' : '☾');
  themeBtn.setAttribute('aria-label', t === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre');
  document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#3d2e23' : '#94705a';
}
document.querySelector('header').appendChild(themeBtn);
applyTheme(store.get('theme', 'light'));
themeBtn.onclick = () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('theme', t);
  applyTheme(t);
};

/* ---------- Adhan ---------- */
const ADHANS = [['makkah', 'La Mecque'], ['madinah', 'Médine'], ['alafasy', 'Mishary Al-Afasy']];
const adhanAudio = new Audio();
const adhanStop = document.createElement('button');
adhanStop.id = 'adhanstop';
adhanStop.className = 'b on';
adhanStop.textContent = '■ Arrêter l’adhan';
adhanStop.hidden = true;
document.body.appendChild(adhanStop);
const stopAdhan = () => { adhanAudio.pause(); adhanStop.hidden = true; };
adhanStop.onclick = stopAdhan;
adhanAudio.onended = stopAdhan;
function playAdhan(fajr) {
  audio.pause(); // met la récitation en pause
  adhanAudio.src = `audio/adhan/${store.get('adhanVoice', 'makkah')}${fajr ? '-fajr' : ''}.mp3`;
  adhanAudio.muted = false;
  adhanStop.hidden = false;
  adhanAudio.play().catch(() => { adhanStop.hidden = true; toast('Touchez l’écran une fois pour autoriser le son'); });
}
// Les navigateurs exigent un premier geste avant de jouer un son automatiquement.
document.addEventListener('click', () => {
  if (!store.get('adhan', false) || adhanAudio.src) return;
  adhanAudio.src = `audio/adhan/${store.get('adhanVoice', 'makkah')}.mp3`;
  adhanAudio.muted = true;
  adhanAudio.play().then(() => { if (adhanAudio.muted) adhanAudio.pause(); }).catch(() => {});
}, true);
function checkAdhan() {
  if (!store.get('adhan', false)) return;
  const now = Date.now();
  for (const [name, date] of prayerTimes(new Date()).list) {
    if (name === 'Lever du soleil' || !(now >= +date && now - date < 120000)) continue;
    const key = name + date.toISOString().slice(0, 10);
    if (store.get('adhanPlayed', '') === key) continue;
    store.set('adhanPlayed', key);
    playAdhan(name === 'Fajr');
  }
}
setInterval(checkAdhan, 10000);

// Ajoute la carte « Adhan » sous les horaires, sans changer le reste de la page.
const prayersSansAdhan = prayers;
prayers = function () {
  prayersSansAdhan();
  const on = store.get('adhan', false);
  main.insertAdjacentHTML('beforeend', `<div class="card"><b>Adhan aux heures de prière</b>
    <div class="row"><button class="b ${on ? 'on' : ''}" id="adon">${on ? '✓ Activé' : 'Activer'}</button>
    <label class="mut">Voix <select id="advoice">${opts(ADHANS, store.get('adhanVoice', 'makkah'))}</select></label></div>
    <div class="row"><button class="b" id="adtest">▶ Écouter</button><button class="b" id="adtestf">▶ Écouter le Fajr</button></div>
    <p class="mut">L’adhan se déclenche uniquement quand l’application est ouverte.</p></div>`);
  $('#adon').onclick = () => { store.set('adhan', !on); if (on) stopAdhan(); prayers(); };
  $('#advoice').onchange = e => { stopAdhan(); store.set('adhanVoice', e.target.value); };
  $('#adtest').onclick = () => playAdhan(false);
  $('#adtestf').onclick = () => playAdhan(true);
};
