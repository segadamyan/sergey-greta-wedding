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
    directions: 'Get directions', gallery: 'View the O₂ Gardens gallery', language: 'Language',
    unavailable: 'The video is unavailable. You can still view the agenda.'
  },
  hy: {
    invitation: 'Հարսանեկան հրավեր', sergey: 'Սերգեյ', and: 'և', greta: 'Գրետա',
    date: 'Շաբաթ, 11 սեպտեմբերի 2027 թ.', when: '11 սեպտեմբերի 2027 թ.',
    view: 'Դիտել ծրագիրը', title: 'Օրվա ծրագիրը', close: 'Փակել ծրագիրը',
    provisional: 'Ժամերն ու վայրերը դեռ հաստատված չեն։',
    ceremony: 'Պսակադրություն', church: 'Սուրբ Երրորդություն եկեղեցի',
    churchAddress: 'Երևան, Մալաթիա-Սեբաստիա, Սվաճյան փողոց',
    reception: 'Հարսանյաց հանդես', o2: 'O₂ Gardens ռեստորան', o2Address: 'Երևան, Սիլիկյան 13-րդ փողոց, 2/8',
    mapName: 'Google Maps-ում՝ O2 Cafe and Bar',
    directions: 'Ցույց տալ երթուղին', gallery: 'Դիտել O₂ Gardens-ի լուսանկարները', language: 'Լեզու',
    unavailable: 'Տեսանյութը հասանելի չէ։ Կարող եք դիտել օրվա ծրագիրը։'
  }
};

const root = document.documentElement;
const one = selector => document.querySelector(selector);
const film = one('#film');
const agenda = one('#agenda');
const panel = one('.panel');
const panelTop = one('.panel-top');
const details = one('.details');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const trigger = one('.agenda-trigger');
const closeButton = one('.close');
const status = one('#status');
const picker = one('.languages');
const gallery = one('.gallery');
const receptionPhoto = gallery.querySelector('img');
// If the venue's thumbnail service is unavailable, try its original photograph.
function loadOriginalPhoto() {
  const original = new URL(receptionPhoto.src).searchParams.get('url');
  if (original) receptionPhoto.src = original;
}
receptionPhoto.addEventListener('error', loadOriginalPhoto, {once:true});
if (receptionPhoto.complete && !receptionPhoto.naturalWidth) loadOriginalPhoto();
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
  receptionPhoto.alt = words.o2;
  one('.picture img').alt = words.church;
  stops.forEach((stop, index) => {
    const name = words[wedding.events[index].name];
    stop.querySelector('.directions').setAttribute('aria-label', words.directions + ' · ' + name);
  });
  if (status.textContent) status.textContent = words.unavailable;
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

// Start sound in the tap handler so mobile browsers recognise the user gesture.
async function enableSound() {
  if (film.error) film.load();
  film.muted = false;
  try {
    await film.play();
  } catch {
    // Keep the moving background if the browser only allows silent playback.
    film.muted = true;
    try { await film.play(); }
    catch { status.textContent = words.unavailable; }
  }
}

const belowScreen = 'translate3d(0,100%,0)';
let motion, drag, closing = false;

// Keep the modal open until the sheet has finished sliding offscreen.
function slide(from, to, duration, finish) {
  motion?.cancel();
  panel.style.transform = '';
  if (reducedMotion.matches || !panel.animate) {
    finish?.();
    return;
  }
  const animation = panel.animate([{transform:from}, {transform:to}], {
    duration, easing:'cubic-bezier(.22,.7,.22,1)', fill:'both'
  });
  motion = animation;
  animation.onfinish = () => {
    if (motion !== animation) return;
    motion = null;
    animation.cancel();
    finish?.();
  };
}

function dismissAgenda() {
  if (!agenda.open || closing) return;
  closing = true;
  drag = null;
  const bounds = panel.getBoundingClientRect();
  const remaining = (agenda.getBoundingClientRect().bottom - bounds.top) / bounds.height;
  root.classList.add('agenda-closing');
  slide(getComputedStyle(panel).transform, belowScreen, Math.max(140, 440 * remaining), () => agenda.close());
}

trigger.addEventListener('click', () => {
  enableSound();
  closing = false;
  agenda.showModal();
  root.classList.add('agenda-visible');
  details.scrollTop = 0;
  slide(belowScreen, 'none', 440);
});
closeButton.addEventListener('click', dismissAgenda);
agenda.addEventListener('cancel', event => {
  event.preventDefault();
  dismissAgenda();
});
agenda.addEventListener('click', event => {
  if (event.target === agenda) dismissAgenda();
});
agenda.addEventListener('close', () => {
  root.classList.remove('agenda-visible', 'agenda-closing');
  trigger.focus({preventScroll:true});
});

function startDrag(point) {
  if (closing) return;
  drag = {x:point.clientX, y:point.clientY, start:performance.now(), distance:0};
}

function moveDrag(point, event) {
  if (!drag) return;
  const dy = point.clientY - drag.y;
  if (drag.offset === undefined) {
    const dx = Math.abs(point.clientX - drag.x);
    if (Math.max(dx, Math.abs(dy)) < 7) return;
    // Give sideways gestures and upward scrolling to the browser.
    if (dy <= dx || !event.cancelable) { drag = null; return; }
    drag.offset = panel.getBoundingClientRect().bottom - agenda.getBoundingClientRect().bottom;
    motion?.cancel();
  }
  if (event.cancelable) event.preventDefault();
  drag.distance = Math.max(0, dy);
  panel.style.transform = 'translate3d(0,' + (drag.offset + drag.distance) + 'px,0)';
}

function endDrag(event) {
  const pull = drag;
  drag = null;
  if (pull?.offset === undefined) return;
  if (event?.cancelable) event.preventDefault();
  const flick = pull.distance >= 42 && pull.distance > (performance.now() - pull.start) * .5;
  const farEnough = pull.distance >= Math.min(110, panel.offsetHeight * .2);
  if (event && !event.type.endsWith('cancel') && (flick || farEnough)) {
    dismissAgenda();
  } else {
    slide(panel.style.transform, 'none', 250);
  }
}

// A swipe that starts in a scrolled list belongs to the list for its whole duration.
agenda.addEventListener('touchstart', event => {
  if (event.touches.length !== 1) { endDrag(); return; }
  if (details.contains(event.target) && details.scrollTop > 1) return;
  startDrag(event.touches[0]);
}, {passive:true});
agenda.addEventListener('touchmove', event => moveDrag(event.touches[0], event), {passive:false});
agenda.addEventListener('touchend', endDrag, {passive:false});
agenda.addEventListener('touchcancel', endDrag);

// Let a mouse or stylus pull the same handle in compact layouts.
panelTop.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' || event.button !== 0 || closeButton.contains(event.target)) return;
  if (getComputedStyle(panelTop, '::before').content === 'none') return;
  panelTop.setPointerCapture(event.pointerId);
  startDrag(event);
});
panelTop.addEventListener('pointermove', event => {
  if (event.pointerType !== 'touch' && panelTop.hasPointerCapture(event.pointerId)) moveDrag(event, event);
});
for (const type of ['pointerup', 'pointercancel']) {
  panelTop.addEventListener(type, event => {
    if (event.pointerType !== 'touch' && panelTop.hasPointerCapture(event.pointerId)) endDrag(event);
  });
}

// The same widescreen crop is used on the invitation and under the agenda.
const framing = [
  [0,72], [3.267,50], [5.567,50], [7.833,47], [12.5,29], [16.067,30],
  [18.9,44], [20.167,49], [21.533,42], [24.333,36], [27.233,32], [30.767,55]
];
const wash = one('#wash');
const ctx = wash.getContext('2d', {alpha:false});
const wide = matchMedia('(min-aspect-ratio: 1/1)');
let shot = framing[0], lastPaint = -1;
function paint(time) {
  let idx = framing.length - 1;
  while (idx > 0 && framing[idx][0] > time + 0.01) idx--;
  if (shot !== framing[idx]) {
    shot = framing[idx];
    root.style.setProperty('--focus-y', shot[1] + '%');
  }
  if (ctx && wide.matches && film.readyState >= 2 && Math.abs(lastPaint - time) > .12) {
    // A small, blurred copy of the current frame extends its colors behind the lettering.
    ctx.drawImage(film, 0, 0, wash.width, wash.height);
    lastPaint = time;
  }
}
function nextFrame(now, metadata) {
  paint(metadata.mediaTime);
  film.requestVideoFrameCallback(nextFrame);
}
if ('requestVideoFrameCallback' in film) film.requestVideoFrameCallback(nextFrame);
else film.addEventListener('timeupdate', () => paint(film.currentTime));
film.addEventListener('loadeddata', () => paint(film.currentTime));
wide.addEventListener('change', () => { lastPaint = -1; paint(film.currentTime); });
film.addEventListener('playing', () => { status.textContent = ''; });
if (reducedMotion.matches) {
  film.autoplay = false;
  film.pause();
}
