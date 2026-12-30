'use strict';

// Change the schedule in one place for both languages.
const wedding = {
  date: '2027-09-11',
  provisional: true,
  events: [
    { time: '15:00', pin: '40.174338,44.442404', name: 'church' },
    { time: '17:30', pin: '40.2160722,44.4382854', name: 'o2' }
  ]
};

const copy = {
  en: {
    invitation: 'The wedding of', sergey: 'Sergey', and: '&', greta: 'Greta',
    date: 'Saturday, 11 September 2027', when: '11 September 2027',
    view: 'View agenda', title: 'Wedding agenda', close: 'Close agenda',
    provisional: 'Sample schedule · Times and venues may change.',
    ceremony: 'Ceremony', church: 'Holy Trinity Church',
    churchAddress: 'Svachyan Street, Malatia-Sebastia, Yerevan',
    reception: 'Reception', o2: 'O₂ Gardens Restaurant', o2Address: '2/8 Silikyan 13th Street, Yerevan',
    mapName: 'On Google Maps as O2 Cafe and Bar',
    directions: 'Get directions', photos: 'Gallery', gallery: 'View the O₂ Gardens gallery',
    credit: 'Church photo by Serouj', language: 'Language',
    sound: 'Turn sound on', mute: 'Mute video', pause: 'Pause video', play: 'Play video',
    unavailable: 'The video could not play. Tap play to try again.'
  },
  hy: {
    invitation: 'Հարսանեկան հրավեր', sergey: 'Սերգեյ', and: 'և', greta: 'Գրետա',
    date: 'Շաբաթ, 11 սեպտեմբերի 2027 թ.', when: '11 սեպտեմբերի 2027 թ.',
    view: 'Դիտել ծրագիրը', title: 'Օրվա ծրագիրը', close: 'Փակել ծրագիրը',
    provisional: 'Ծրագրի օրինակ․ ժամերն ու վայրերը կարող են փոխվել։',
    ceremony: 'Պսակադրություն', church: 'Սուրբ Երրորդություն եկեղեցի',
    churchAddress: 'Երևան, Մալաթիա-Սեբաստիա, Սվաճյան փողոց',
    reception: 'Հարսանյաց հանդես', o2: 'O₂ Gardens ռեստորան', o2Address: 'Երևան, Սիլիկյան 13-րդ փողոց, 2/8',
    mapName: 'Google Քարտեզներում՝ O2 Cafe and Bar',
    directions: 'Ցույց տալ երթուղին', photos: 'Նկարներ', gallery: 'Դիտել O₂ Gardens-ի լուսանկարները',
    credit: 'Եկեղեցու լուսանկարը՝ Serouj', language: 'Լեզու',
    sound: 'Միացնել ձայնը', mute: 'Անջատել ձայնը', pause: 'Դադարեցնել տեսանյութը', play: 'Դիտել տեսանյութը',
    unavailable: 'Տեսանյութը չի նվագարկվում։ Կրկին փորձեք։'
  }
};

const root = document.documentElement;
const one = selector => document.querySelector(selector);
const film = one('#film');
const playback = one('#playback');
const audio = one('#audio');
const progress = one('.progress');
const agenda = one('#agenda');
const trigger = one('.agenda-trigger');
const closeButton = one('.close');
const status = one('#status');
const picker = one('.languages');
const gallery = one('.gallery');
const stops = document.querySelectorAll('article');
let words = copy.en;

stops.forEach((stop, index) => {
  const event = wedding.events[index];
  const time = stop.querySelector('time');
  time.dateTime = wedding.date + 'T' + event.time + ':00+04:00';
  time.textContent = event.time;
  stop.querySelector('.directions').href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(event.pin);
});
one('#provisional').hidden = !wedding.provisional;

function updatePlayer() {
  const paused = film.paused || film.ended;
  playback.setAttribute('aria-label', paused ? words.play : words.pause);
  playback.querySelector('use').setAttribute('href', paused ? '#play' : '#pause');
  audio.setAttribute('aria-label', film.muted ? words.sound : words.mute);
  audio.querySelector('use').setAttribute('href', film.muted ? '#muted' : '#audible');
  if (status.textContent) status.textContent = words.unavailable;
}

function setLanguage(lang) {
  words = copy[lang];
  root.lang = lang;
  document.title = [words.sergey, words.and, words.greta, '·', words.when].join(' ');
  document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = words[el.dataset.copy]; });
  document.querySelectorAll('[data-lang]').forEach(el => {
    el.setAttribute('aria-pressed', String(lang === el.dataset.lang));
  });
  picker.setAttribute('aria-label', words.language);
  closeButton.setAttribute('aria-label', words.close);
  gallery.href = 'https://o2gardensrestaurant.am/' + lang + '/';
  gallery.setAttribute('aria-label', words.gallery);
  one('.picture img').alt = words.church;
  stops.forEach((stop, index) => {
    const name = words[wedding.events[index].name];
    stop.querySelector('.directions').setAttribute('aria-label', words.directions + ' · ' + name);
  });
  updatePlayer();
}

let selected = navigator.language.startsWith('hy') ? 'hy' : 'en';
try {
  const saved = localStorage.getItem('sg-language');
  if (saved === 'en' || saved === 'hy') selected = saved;
} catch { /* Private browsing can disable storage. */ }
setLanguage(selected);
picker.addEventListener('click', event => {
  const button = event.target.closest('[data-lang]');
  if (!button) return;
  setLanguage(button.dataset.lang);
  try { localStorage.setItem('sg-language', root.lang); } catch {}
});

// Only the overlay changes. The video stays mounted, with its playhead and mute state.
trigger.addEventListener('click', () => {
  agenda.showModal();
  root.classList.add('agenda-visible');
  frameAboveAgenda();
  one('.details').scrollTop = 0;
});
closeButton.addEventListener('click', () => agenda.close());
agenda.addEventListener('click', event => {
  if (event.target === agenda) agenda.close();
});
agenda.addEventListener('close', () => {
  root.classList.remove('agenda-visible');
  trigger.focus({preventScroll:true});
});

// Shot start, vertical crop on widescreens, and focal point in the portrait source.
const framing = [
  [0,72,.58], [3.267,50,.43], [5.567,50,.61], [7.833,47,.46],
  [12.5,29,.32], [16.067,30,.32], [18.9,44,.43], [20.167,49,.52],
  [21.533,42,.42], [24.333,36,.34], [27.233,32,.38], [30.767,55,.46]
];
const wash = one('#wash');
const ctx = wash.getContext('2d', {alpha:false});
const wide = matchMedia('(min-aspect-ratio: 1/1)');
let shot = framing[0], lastPaint = -1;
const panel = one('.panel');
function frameAboveAgenda() {
  if (!agenda.open) return;
  const height = film.clientHeight;
  const scaledHeight = Math.max(height, film.clientWidth * 16 / 9);
  const focalPoint = scaledHeight * shot[2] - (scaledHeight - height) * shot[1] / 100;
  const target = (height - panel.offsetHeight) * .5;
  film.style.setProperty('--lift', Math.min(0, target - focalPoint) + 'px');
}
new ResizeObserver(frameAboveAgenda).observe(panel);
window.addEventListener('resize', frameAboveAgenda);
function paint(time) {
  let idx = framing.length - 1;
  while (idx > 0 && framing[idx][0] > time + 0.01) idx--;
  if (shot !== framing[idx]) {
    shot = framing[idx];
    root.style.setProperty('--focus-y', shot[1] + '%');
    frameAboveAgenda();
  }
  if (ctx && wide.matches && film.readyState >= 2 && Math.abs(lastPaint - time) > .12) {
    // A small, blurred copy of the current frame extends its colors behind the lettering.
    ctx.drawImage(film, 0, 0, wash.width, wash.height);
    lastPaint = time;
  }
  if (film.duration) progress.style.strokeDashoffset = 100 * (1 - time / film.duration);
}
function nextFrame(now, metadata) {
  paint(metadata.mediaTime);
  film.requestVideoFrameCallback(nextFrame);
}
if ('requestVideoFrameCallback' in film) film.requestVideoFrameCallback(nextFrame);
else film.addEventListener('timeupdate', () => paint(film.currentTime));
film.addEventListener('loadeddata', () => paint(film.currentTime));
wide.addEventListener('change', () => { lastPaint = -1; paint(film.currentTime); });
['play','pause','volumechange','ended','error'].forEach(name => film.addEventListener(name, updatePlayer));
film.addEventListener('playing', () => { status.textContent = ''; });

async function playFilm() {
  if (film.error) film.load();
  try { await film.play(); }
  catch { status.textContent = words.unavailable; updatePlayer(); }
}
playback.addEventListener('click', () => film.paused ? playFilm() : film.pause());
audio.addEventListener('click', () => {
  film.muted = !film.muted;
  if (!film.muted && film.paused) playFilm();
});
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  film.autoplay = false;
  film.pause();
}
