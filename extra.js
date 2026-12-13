'use strict';
/* Mon Deen : accueil, profil, notifications, récits sourcés, compagnons, femmes, arabe. */
const icon = n => (window.ICONS && ICONS[n]) || '';
const tile = (href, ic, label, sub) => `<a class="card tile" href="${href}"><span class="ico" aria-hidden="true">${icon(ic)}</span><span>${label}</span>${sub ? `<small class="mut">${sub}</small>` : ''}</a>`;
const grid = html => `<div class="grid">${html}</div>`;

/* ---------- Bienvenue et profil ---------- */
const profile = () => store.get('profile', null);
function profileFields(p) {
  return `<div class="cols">
    <label>Prénom<input name="prenom" required autocomplete="given-name" value="${esc(p.prenom)}"></label>
    <label>Nom<input name="nom" required autocomplete="family-name" value="${esc(p.nom)}"></label>
  </div>
  <fieldset><legend>Sexe</legend><div class="cols">
    ${[['H', 'Homme'], ['F', 'Femme']].map(([v, l]) => `<label class="choice"><input type="radio" name="sexe" value="${v}" required ${p.sexe === v ? 'checked' : ''}><span>${icon('user-round')}${l}</span></label>`).join('')}
  </div></fieldset>`;
}
const readProfile = form => Object.fromEntries(new FormData(form));
function welcome() {
  const p = profile(), w = document.createElement('div');
  w.id = 'welcome';
  w.innerHTML = `<div class="brand"><img src="logo.svg" alt="Logo Mon Deen" width="130" height="130"><h2>Mon Deen</h2></div>` + (p ? `<p class="hello">Assalamou alaykoum, ${esc(p.prenom)}</p>` :
    `<form>${profileFields({ prenom: '', nom: '', sexe: '' })}
    <button type="button" class="b wide" id="wnotif">${icon('alarm-clock')} Activer les notifications</button>
    <p class="mut" id="wmsg">Facultatif. Vos informations restent sur cet appareil.</p>
    <button class="b on wide">Commencer</button></form>`);
  document.body.appendChild(w);
  const close = () => { w.classList.add('gone'); setTimeout(() => w.remove(), 500); };
  if (p) { setTimeout(close, 1400); w.onclick = close; return; }
  w.querySelector('#wnotif').onclick = async e => { const msg = await enableNotifications(); w.querySelector('#wmsg').textContent = msg; };
  w.querySelector('form').onsubmit = e => {
    e.preventDefault();
    store.set('profile', readProfile(e.target));
    close(); go();
  };
}
function profilePage() {
  const p = profile() || { prenom: '', nom: '', sexe: '' };
  page('Mon profil', `<form class="card" id="pf">${profileFields(p)}<button class="b on wide">Enregistrer</button></form>
  <div class="card"><b>Notifications de prière</b><p class="mut">Un rappel à l’heure de chaque prière, pour la ville et la méthode choisies. Elles fonctionnent tant que l’application reste ouverte (même en arrière-plan) ; le téléphone peut les retarder ou les couper.</p>
  <div class="row"><button class="b ${store.get('notify', false) ? 'on' : ''}" id="ntoggle">${store.get('notify', false) ? '✓ Activées' : 'Activer'}</button><button class="b" id="ntest">Tester</button></div><p class="mut" id="nmsg"></p></div>`);
  $('#pf').onsubmit = e => { e.preventDefault(); store.set('profile', readProfile(e.target)); toast('Profil enregistré ✓'); };
  $('#ntoggle').onclick = async () => {
    if (store.get('notify', false)) { store.set('notify', false); profilePage(); return; }
    const msg = await enableNotifications();
    profilePage(); $('#nmsg').textContent = msg;
  };
  $('#ntest').onclick = async () => { $('#nmsg').textContent = await notify('Mon Deen', 'Les notifications fonctionnent.') ? 'Notification envoyée.' : 'Impossible d’envoyer : activez-les d’abord, et utilisez l’adresse en https.'; };
}

/* ---------- Notifications ---------- */
async function enableNotifications() {
  if (!('Notification' in window)) return 'Ce navigateur ne permet pas les notifications. Sur iPhone, ajoutez d’abord l’application à l’écran d’accueil.';
  let ok = false;
  try { ok = await Notification.requestPermission() === 'granted'; } catch { /* refusé par le navigateur */ }
  store.set('notify', ok);
  return ok ? 'Notifications activées ✓' : 'Notifications refusées ou indisponibles.';
}
async function notify(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  const opt = { body, icon: 'icon-192.png', tag: title + body };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, opt); else new Notification(title, opt);
    return true;
  } catch { return false; }
}
function checkPrayers() {
  if (!store.get('notify', false)) return;
  const now = Date.now();
  for (const [name, date] of prayerTimes(new Date()).list) {
    if (name === 'Lever du soleil' || !(now >= +date && now - date < 120000)) continue;
    const key = name + date.toISOString().slice(0, 10);
    if (store.get('notified', '') === key) continue;
    store.set('notified', key);
    notify('Mon Deen', `C’est l’heure de la prière : ${name}`);
  }
}

/* ---------- Récits : versets + tafsir Al-Mukhtasar, sans narration ajoutée ---------- */
const MEN = [
  ['Luqman le sage', [['Ses conseils à son fils', '31:12-19']]],
  ['Dhoul-Qarnayn', [['Ses voyages et la barrière', '18:83-98']]],
  ['Les gens de la caverne', [['Le récit de la caverne', '18:9-26']]],
  ['Le serviteur savant rencontré par Moussa', [['Le voyage de Moussa auprès de lui', '18:60-82']]],
  ['Le croyant de la famille de Pharaon', [['Sa défense de Moussa', '40:28-45']]],
  ['L’homme venu du bout de la ville', [['Sourate Ya-Sin', '36:13-30']]],
  ['Talout', [['Sa désignation et l’épreuve', '2:246-251']]],
  ['Les deux fils d’Adam', [['Les deux offrandes', '5:27-31']]],
  ['Zayd', [['Le compagnon nommé dans le Coran', '33:37-40']]]
];
const QWOMEN = [
  ['Hawwa, l’épouse d’Adam', [['Au jardin', '7:19-25']]],
  ['L’épouse d’Ibrahim', [['L’annonce d’un fils', '11:69-73 51:24-30']]],
  ['La mère de Moussa et sa sœur', [['Le nourrisson confié au fleuve', '28:7-13']]],
  ['L’épouse de Pharaon', [['Sa foi', '28:9-9 66:11-11']]],
  ['Les deux femmes de Madyan', [['La rencontre avec Moussa', '28:23-28']]],
  ['La reine de Saba', [['Son échange avec Soulayman', '27:22-44']]],
  ['L’épouse d’Imran', [['Son vœu', '3:35-37']]],
  ['Maryam', [['L’élection de Maryam', '3:42-47 66:12-12'], ['La naissance de ‘Issa', '19:16-34']]],
  ['La femme qui plaidait sa cause', [['Début de la sourate Al-Moujadala', '58:1-4']]]
];
const prophetStory = k => [PROPHETS[k][0], RECITS[k].map(x => [x[0], x[2]])];
const STORIES = {
  prophetes: { title: 'Récits des prophètes', n: () => PROPHETS.length, get: prophetStory, ic: 'moon-star' },
  hommes: { title: 'Les hommes du Coran', n: () => MEN.length, get: k => MEN[k], ic: 'user-round' },
  femmescoran: { title: 'Les femmes du Coran', n: () => QWOMEN.length, get: k => QWOMEN[k], ic: 'flower-2' }
};
async function partHtml(refs, token) {
  let html = '';
  for (const r of refs.split(' ')) {
    const [s, from, to = from] = range(r);
    const [q, t] = await Promise.all([load('q/' + s), load('t/mk/' + s)]);
    if (token !== route) return '';
    let last = -1;
    for (let a = from; a <= to; a++) {
      const id = t.i[a - 1];
      html += `<div class="quote"><div class="ar" lang="ar">${esc(q.a[a - 1])}</div><p class="fr">${esc(q.f[a - 1])}</p><a class="ref" href="#/sourate/${s}/${a}">${esc(DB.index[s - 1].t)} ${s}:${a}</a>
      ${id !== last ? `<div class="expl"><b>Explication (Al-Mukhtasar)</b>${esc(t.t[id])}</div>` : ''}</div>`;
      last = id;
    }
  }
  return html;
}
async function stories(kind, i, token) {
  const S = STORIES[kind];
  if (i === undefined) {
    page(S.title, `<p class="mut">Chaque récit est composé des versets du Coran et de leur explication dans le tafsir Al-Mukhtasar. Aucune narration n’est ajoutée ; les titres ne servent qu’à se repérer.</p><input type="search" id="q" placeholder="Chercher">` +
      grid(Array.from({ length: S.n() }, (_, k) => tile(`#/${kind}/${k}`, S.ic, S.get(k)[0])).join('')));
    filterList($('#q'), 'main .tile');
    return;
  }
  if (i < 0 || i >= S.n()) return;
  const [name, parts] = S.get(i);
  page(name, parts.map(([title, refs], k) => `<details class="card story" data-refs="${refs}"><summary>${k + 1}. ${esc(title)} <span class="mut">${refs}</span></summary><div class="body"></div></details>`).join('') +
    `<div class="row">${i > 0 ? `<a class="b card" href="#/${kind}/${i - 1}">‹ ${esc(S.get(i - 1)[0])}</a>` : ''}${i < S.n() - 1 ? `<a class="b card" href="#/${kind}/${i + 1}">${esc(S.get(i + 1)[0])} ›</a>` : ''}</div>`);
  main.querySelectorAll('details').forEach(d => d.addEventListener('toggle', async () => {
    const body = d.querySelector('.body');
    if (!d.open || body.innerHTML) return;
    body.textContent = 'Chargement…';
    try { body.innerHTML = await partHtml(d.dataset.refs, token); } catch (e) { body.textContent = e.message; }
  }));
  main.querySelector('details').open = true;
}

/* ---------- Compagnons et femmes de l'islam : hadiths d'al-Bukhari et Muslim ---------- */
const PEOPLE = {
  sahaba: { k: 's', title: 'Les Compagnons', ic: 'users' },
  femmes: { k: 'w', title: 'Femmes qui ont marqué l’islam', ic: 'flower-2' }
};
async function people(kind, i, token) {
  const P = PEOPLE[kind], list = await load('p/' + P.k);
  if (token !== route) return;
  if (i === undefined) {
    page(P.title, `<p class="mut">Leur histoire est donnée par les hadiths authentiques qui les mentionnent (al-Bukhari et Muslim), sans texte ajouté. La liste présente des figures principales : les Compagnons se comptent par dizaines de milliers.</p><input type="search" id="q" placeholder="Chercher un nom">` +
      grid(list.map(([n, c], k) => tile(`#/${kind}/${k}`, P.ic, esc(n), c + ' hadiths')).join('')) +
      (kind === 'sahaba' ? `<h3>Les chapitres complets sur leurs mérites</h3>${link('#/hadiths/bukhari/62', 'Al-Bukhari : les Compagnons')}${link('#/hadiths/bukhari/63', 'Al-Bukhari : les Ansar')}${link('#/hadiths/muslim/44', 'Muslim : les mérites des Compagnons')}` : ''));
    filterList($('#q'), 'main .tile');
    return;
  }
  if (!list[i]) return;
  const hs = await load(`p/${P.k}${i}`);
  if (token !== route) return;
  page(list[i][0], `<p class="mut">Hadiths qui mentionnent ce nom, dans l’ordre des recueils. La sélection est automatique : certains ne le citent qu’en passant.</p>` + hs.map(([n, fr, ar, label]) => card([n, fr, ar], label)).join(''));
}

/* ---------- Apprendre l'arabe ---------- */
const LETTERS = [['ا', 'Alif', 'â', 'support du son long « a »'], ['ب', 'Ba', 'b', 'comme « b »'], ['ت', 'Ta', 't', 'comme « t »'], ['ث', 'Tha', 'th', 'le « th » anglais de « think »'], ['ج', 'Jim', 'j', 'comme « dj »'], ['ح', 'Ha', 'ḥ', 'h soufflé du milieu de la gorge'], ['خ', 'Kha', 'kh', 'comme la jota espagnole'], ['د', 'Dal', 'd', 'comme « d »'], ['ذ', 'Dhal', 'dh', 'le « th » anglais de « this »'], ['ر', 'Ra', 'r', 'r roulé'], ['ز', 'Zay', 'z', 'comme « z »'], ['س', 'Sin', 's', 'comme « s »'], ['ش', 'Chin', 'ch', 'comme « ch »'], ['ص', 'Sad', 'ṣ', 's emphatique'], ['ض', 'Dad', 'ḍ', 'd emphatique'], ['ط', 'Ta emphatique', 'ṭ', 't emphatique'], ['ظ', 'Dha emphatique', 'ẓ', '« dh » emphatique'], ['ع', '‘Ayn', '‘', 'son serré au milieu de la gorge'], ['غ', 'Ghayn', 'gh', 'proche du « r » français'], ['ف', 'Fa', 'f', 'comme « f »'], ['ق', 'Qaf', 'q', '« k » du fond de la gorge'], ['ك', 'Kaf', 'k', 'comme « k »'], ['ل', 'Lam', 'l', 'comme « l »'], ['م', 'Mim', 'm', 'comme « m »'], ['ن', 'Noun', 'n', 'comme « n »'], ['ه', 'Ha léger', 'h', 'h expiré'], ['و', 'Waw', 'w / oû', 'comme « w », ou « ou » long'], ['ي', 'Ya', 'y / î', 'comme « y », ou « i » long']];
// Exemples : [sourate, verset, squelette du mot, prononciation] — le mot est extrait du texte Tanzil.
const LESSONS = [
  ['Les voyelles courtes', 'La fatha (trait au-dessus) donne « a », la kasra (trait en dessous) « i », la damma (petite boucle au-dessus) « ou ».', [[2, 30, 'قال', 'qâla'], [1, 2, 'رب', 'rabbi']]],
  ['Le soukoun', 'Un petit rond : la lettre n’a pas de voyelle, on la ferme sur la syllabe précédente.', [[1, 7, 'أنعمت', 'an‘amta']]],
  ['La chadda', 'Elle double la lettre : on appuie dessus.', [[1, 2, 'رب', 'rabbi'], [1, 5, 'إياك', 'iyyâka']]],
  ['Le tanwin', 'Voyelle doublée en fin de mot, qui ajoute le son « n » : an, in, oun.', [[112, 1, 'أحد', 'ahadoun'], [2, 2, 'هدى', 'houdan']]],
  ['Le madd (allongement)', 'Alif après fatha, waw après damma, ya après kasra : le son dure deux temps.', [[2, 30, 'قال', 'qâla'], [2, 8, 'يقول', 'yaqoûlou'], [2, 11, 'قيل', 'qîla']]],
  ['Les madd plus longs', 'Le signe ~ au-dessus d’une lettre annonce un allongement plus long, devant une hamza ou un soukoun.', [[110, 1, 'جاء', 'jâ’a'], [1, 7, 'الضالين', 'ad-dâllîn']]],
  ['Lettres solaires et lunaires', 'Avec l’article « al », le lam se prononce devant une lettre lunaire et disparaît devant une lettre solaire.', [[1, 2, 'الحمد', 'al-hamdou'], [1, 1, 'الرحمن', 'ar-rahmâni']]]
];
const bare = w => w.normalize('NFD').replace(/[ً-ٰٟۖ-ۭـ]/g, '').normalize('NFC').replace(/ٱ/g, 'ا');
function speak(text) {
  const voice = window.speechSynthesis?.getVoices().find(v => v.lang.startsWith('ar'));
  if (!window.speechSynthesis) return toast('Lecture vocale indisponible');
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ar-SA'; u.rate = .8; if (voice) u.voice = voice;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
  if (!voice) toast('Voix arabe non détectée sur cet appareil');
}
const forms = l => {
  const joins = !'ادذرزو'.includes(l);
  return [['Isolée', l], ['Début', joins ? l + 'ـ' : l], ['Milieu', joins ? 'ـ' + l + 'ـ' : 'ـ' + l], ['Fin', 'ـ' + l]];
};
async function arabic(sub, i, token) {
  if (sub === 'lettre') {
    const k = +i, L = LETTERS[k];
    if (!L) return;
    page(`Lettre ${L[1]}`, `<div class="card center"><div class="giant" lang="ar">${L[0]}</div><b>${L[1]} · ${L[2]}</b><p>${L[3]}</p><button class="b on" data-say="${L[1] === 'Alif' ? 'أَلِف' : L[0] + 'َ'}">▶ Écouter</button></div>
      <div class="forms">${forms(L[0]).map(([n, f]) => `<div class="card center"><div class="ar" lang="ar">${f}</div><small class="mut">${n}</small></div>`).join('')}</div>
      <div class="card center"><b>Avec les voyelles</b><div class="row center">${['َ', 'ِ', 'ُ', 'ْ'].map(v => `<button class="b arbtn" data-say="${L[0] === 'ا' ? 'أ' + v : L[0] + v}">${L[0] === 'ا' ? 'أ' + v : L[0] + v}</button>`).join('')}</div></div>
      <div class="row">${k > 0 ? `<a class="b card" href="#/arabe/lettre/${k - 1}">‹ Précédente</a>` : ''}${k < 27 ? `<a class="b card" href="#/arabe/lettre/${k + 1}">Suivante ›</a>` : ''}</div>`);
  } else if (sub === 'lecon') {
    const L = LESSONS[+i];
    if (!L) return;
    const data = await Promise.all(L[2].map(x => load('q/' + x[0])));
    if (token !== route) return;
    page(L[0], `<div class="card"><p>${L[1]}</p></div>` + L[2].map(([s, a, skel, say], k) => {
      const word = data[k].a[a - 1].split(' ').find(w => bare(w).includes(bare(skel))) || '';
      return `<div class="card center"><div class="giant" lang="ar">${word}</div><b>${say}</b><br><a class="ref" href="#/sourate/${s}/${a}">${esc(DB.index[s - 1].t)} ${s}:${a}</a><br><button class="b" data-say="${word}">▶ Écouter le mot</button></div>`;
    }).join('') + `<button class="b on wide" id="ldone">J’ai compris cette leçon</button>`);
    $('#ldone').onclick = () => { store.set('lessons', [...new Set([...store.get('lessons', []), +i])]); toast('Leçon terminée ✓'); history.back(); };
  } else if (sub === 'quiz') {
    let score = 0, total = 0;
    const next = () => {
      const k = Math.floor(Math.random() * 28), choices = new Set([k]);
      while (choices.size < 4) choices.add(Math.floor(Math.random() * 28));
      page('Quiz des lettres', `<div class="card center"><div class="mut">Score : ${score}/${total}</div><div class="giant" lang="ar">${LETTERS[k][0]}</div></div>` +
        grid([...choices].sort(() => Math.random() - .5).map(c => `<button class="card tile" data-c="${c}">${LETTERS[c][1]}</button>`).join('')));
      main.onclick = e => {
        const b = e.target.closest('[data-c]');
        if (!b) return;
        total++;
        if (+b.dataset.c === k) { score++; toast('Bravo ✓'); } else toast('C’était ' + LETTERS[k][1]);
        next();
      };
    };
    next();
    return;
  } else {
    const done = store.get('lessons', []);
    page('Apprendre l’arabe', `<p class="mut">Cours d’initiation rédigé pour l’application (ce n’est pas un texte religieux). La prononciation juste s’apprend avec un enseignant ; la voix automatique n’est qu’un repère.</p>
      <h3>Les 28 lettres</h3><div class="letters">${LETTERS.map((L, k) => `<a class="card center" href="#/arabe/lettre/${k}"><span class="ar" lang="ar">${L[0]}</span><small>${L[1]}</small></a>`).join('')}</div>
      <h3>Les leçons (${done.length}/${LESSONS.length})</h3>${LESSONS.map((L, k) => link('#/arabe/lecon/' + k, `<b>${done.includes(k) ? '✓ ' : ''}${L[0]}</b>`)).join('')}
      ${link('#/arabe/quiz', '<b>Quiz des lettres</b>')}${link('#/tajwid', '<b>Aller plus loin : le tajwid</b>')}`);
  }
  main.onclick = e => { const b = e.target.closest('[data-say]'); if (b) speak(b.dataset.say); };
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('nav [data-icon]').forEach(x => { x.innerHTML = icon(x.dataset.icon); });
  welcome();
  setInterval(checkPrayers, 20000);
});
