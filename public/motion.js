const root = document.documentElement;
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const motion = root.classList.contains('motion');
const wide = matchMedia('(min-width: 900px) and (min-height: 560px)');
// Changing the motion preference swaps whole layouts, so start again.
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());

/* ── Hero word: DOT. → ESTUDIO. → SOFTWARE. ── */
const hero = $('.hero');
const switches = $$('.switch button');
let heroTimer = 0;
const words = $$('.word');
let word = 0;
function setWord(index) {
  if (index === word) return;
  // The word that leaves goes up, the next one comes from below.
  words.forEach((item, i) => {
    item.classList.toggle('was', i === word);
    item.classList.toggle('now', i === index);
  });
  word = index;
  hero.style.setProperty('--word', index);
  switches.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
}
function stopRolling() { clearInterval(heroTimer); heroTimer = 0; }
function startRolling() {
  if (motion && !heroTimer) heroTimer = setInterval(() => {
    if (!document.hidden && scrollY < innerHeight * .5) setWord((word + 1) % words.length);
  }, 3400);
}
// Choosing a word by hand stops the automatic roll for good.
switches.forEach((button, i) => button.addEventListener('click', () => { stopRolling(); setWord(i); }));

/* ── Menu ── */
const menu = $('.nav');
const menuButton = $('.menu-button');
function toggleMenu(open) {
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', open);
  menuButton.textContent = open ? 'Cerrar' : 'Menú';
}
menuButton.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')));
menu.addEventListener('click', event => { if (event.target.closest('a')) toggleMenu(false); });
addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) { toggleMenu(false); menuButton.focus(); }
});
document.addEventListener('click', event => { if (!event.target.closest('.top')) toggleMenu(false); });

const links = $$('.nav a');
const targets = links.map(link => $(link.getAttribute('href')));
let current = -1;
function markSection(index) {
  if (index === current) return;
  current = index;
  links.forEach((link, i) => {
    link.classList.toggle('on', i === index);
    if (i === index) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
  });
  placePill();
}
function placePill() {
  const link = links[current];
  if (!link) return;
  menu.style.setProperty('--x', `${link.offsetLeft}px`);
  menu.style.setProperty('--w', `${link.offsetWidth}px`);
}

/* ── Services ── */
const panels = $$('.svc');
const tabs = $$('.svc-tabs button');
let service = 0;
function setService(index) {
  if (index === service) return;
  service = index;
  panels.forEach((panel, i) => panel.classList.toggle('on', i === index));
  tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === index));
}
tabs.forEach((tab, i) => tab.addEventListener('click', () => setService(i)));

/* ── Tools ── */
const tools = $$('.orbit li');
const pins = $$('.pin');
const toolCard = $('.tool-card');
let tool = 0;
function showTool(index) {
  tools[tool].classList.remove('now');
  tool = index;
  const item = tools[index];
  item.classList.add('now');
  $('.ico', toolCard).replaceChildren($('svg', item).cloneNode(true));
  toolCard.style.setProperty('--c', item.style.getPropertyValue('--c'));
  $('small', toolCard).textContent = item.dataset.c;
  $('b', toolCard).textContent = $('.tn', item).textContent;
  $('em', toolCard).textContent = item.dataset.d;
}
showTool(0);

/* ── Statement: words light up with the scroll ── */
const bio = $('.bio p');
if (motion) {
  const text = bio.textContent;
  // Screen readers get the sentence once, not word by word.
  const full = document.createElement('span');
  full.className = 'sr';
  full.textContent = text;
  const split = document.createElement('span');
  split.setAttribute('aria-hidden', 'true');
  for (const word of text.split(' ')) {
    const span = document.createElement('span');
    span.textContent = word;
    split.append(span, ' ');
  }
  split.style.opacity = 1;
  bio.replaceChildren(full, split);
}
const bioWords = $$('[aria-hidden] > span', bio);

/* ── Scroll-driven scenes ── */
const years = $('.years');
const work = $('.work');
const cards = $$('.work-card');
const picks = $$('.picker li');
const [counter, total] = $$('.count span');
const totalText = total.textContent;
const fan = $('.fan');
const studio = $('.studio');
const world = $('.world');
const here = $('.here');
const steps = $$('.steps li');
const threads = $$('.threads path');
const progress = $('.progress');

// How far a pinned section has travelled, from 0 to 1.
function travel(section) {
  const bounds = section.getBoundingClientRect();
  return clamp(-bounds.top / Math.max(1, bounds.height - innerHeight));
}

const scenes = {
  hero() {
    return clamp(scrollY / (hero.offsetHeight * .7));
  },
  // Starts counting when the panel enters the screen, before it is pinned.
  years() {
    const bounds = years.getBoundingClientRect();
    return clamp((innerHeight - bounds.top) / bounds.height);
  },
  work: () => travel(work),
  services: () => travel($('.services')),
  tools: () => travel($('.tools')),
  studio: () => travel(studio),
};
const draw = {
  hero(p) { hero.style.setProperty('--out', p); },
  years(p) {
    const pinned = innerHeight / years.offsetHeight;
    years.style.setProperty('--open', ease(clamp(p / pinned)));
    // The count slows down as it gets to ten, and ten stays to be read.
    const count = clamp((p - pinned * .55) / (.8 - pinned * .55));
    years.style.setProperty('--at', 9 * (1 - (1 - count) ** 2));
    years.style.setProperty('--say', ease(clamp((count - .55) / .35)));
  },
  work(p) {
    if (!wide.matches) {
      for (const card of cards) { card.style.transform = card.style.opacity = card.style.zIndex = card.style.visibility = ''; }
      fan.style.setProperty('--fan', ease(clamp((innerHeight - fan.getBoundingClientRect().top) / (innerHeight * .55))));
      return;
    }
    const last = cards.length - 1;
    const raw = clamp(p * 1.06 - .03) * last;
    // Each project rests for a moment before the next one takes over.
    const base = Math.floor(raw);
    const at = Math.min(last, base + ease(clamp((raw - base - .2) / .6)));
    const active = Math.round(at);
    const gap = cards[0].offsetHeight * 1.05;
    cards.forEach((card, i) => {
      const d = i - at, away = Math.abs(d);
      card.style.transform = `translateY(calc(-50% + ${d * gap}px)) rotate(${clamp(d, -1, 1) * 2.4}deg) scale(${1 - Math.min(away, 1) * .05})`;
      card.style.opacity = clamp(1 - away * .62);
      card.style.visibility = away > 1.3 ? 'hidden' : '';
      card.style.zIndex = i === active ? 2 : 1;
    });
    picks.forEach((pick, i) => {
      const d = i - at, away = Math.abs(d);
      pick.style.transform = `translate(${-90 * Math.exp(-away * away / 5) + 60}px, ${d * 54}px)`;
      pick.style.opacity = clamp(1.15 - away * .3);
      pick.style.visibility = away > 3.6 ? 'hidden' : '';
      pick.classList.toggle('on', i === active);
      pick.classList.toggle('done', i < active);
    });
    // The last card is not a project, so the count stays at the real total.
    counter.textContent = String(Math.min(active + 1, last)).padStart(2, '0');
    total.textContent = active === last ? '+' : totalText;
    fan.style.setProperty('--fan', ease(clamp((at - last + .6) / .6)));
  },
  services(p) {
    if (!wide.matches) return;
    const stage = $('.services .stage');
    setService(Math.min(2, Math.floor(p * 3)));
    const local = clamp(p * 3 - service);
    stage.style.setProperty('--draw', service === 0 && p < .01 ? .0 : ease(clamp(local * 4 + .25)));
    $('.svc-bar').style.setProperty('--p', p);
  },
  tools(p) {
    if (!wide.matches) return;
    const shown = clamp(p / .72 + .06) * pins.length;
    pins.forEach((pin, i) => pin.classList.toggle('in', i < shown));
    tools.forEach((item, i) => item.classList.toggle('in', i * 2 + .5 < shown));
  },
  studio(p) {
    const stage = $('.studio .stage').getBoundingClientRect();
    const map = world.getBoundingClientRect();
    const origin = here.getBoundingClientRect();
    const big = wide.matches;
    const width = steps[0].offsetWidth;
    const size = big ? Math.min(.8, map.height / 560) : Math.min(.46, (stage.width - 40) / 3 / width * .97);
    const home = { x: origin.left - map.left, y: origin.top - map.top };
    steps.forEach((step, i) => {
      const height = step.offsetHeight;
      // Every card flies in, stays to be read, then pins itself to the map.
      const t = p * 3.5 - i;
      const fly = ease(clamp(t / .35));
      const pin = ease(clamp((t - .78) / .36));
      const centre = { x: stage.width / 2, y: Math.max(big ? 190 : 200, (stage.height - height) / 2 + (big ? 70 : 40)) };
      const slot = big
        ? { x: map.left - stage.left + map.width * [.13, .5, .78][i], y: stage.height - height * size - [70, 44, 76][i] }
        : { x: stage.width / 2 + (i - 1) * (width * size + 8), y: stage.height - height * size - 40 };
      const x = mix(centre.x, slot.x, pin), y = mix(mix(stage.height + 60, centre.y, fly), slot.y, pin);
      const scale = mix(big ? 1.12 : 1, size, pin);
      const tilt = mix([-5, 4, -3][i] * (2 - fly), [-3, 3, -2][i], pin);
      step.style.transform = `translate(${x - width / 2}px, ${y}px) scale(${scale}) rotate(${tilt}deg)`;
      step.style.zIndex = pin < 1 ? 5 + i : 1;
      step.style.visibility = fly > 0 ? 'visible' : 'hidden';
      const end = { x: x + stage.left - map.left, y: y + stage.top - map.top };
      threads[i].setAttribute('d', `M${home.x} ${home.y}Q${(home.x + end.x) / 2} ${Math.min(home.y, end.y) - 26} ${end.x} ${end.y}`);
      threads[i].style.opacity = pin;
    });
  },
};

const smooth = {};
let frame = 0;
function render() {
  frame = 0;
  let moving = false;
  const middle = innerHeight * .45;
  let index = 0;
  targets.forEach((target, i) => { if (target.getBoundingClientRect().top <= middle) index = i; });
  markSection(index);
  progress.style.setProperty('--p', scrollY / Math.max(1, root.scrollHeight - innerHeight));
  if (!motion) return;

  for (const name in scenes) {
    const goal = scenes[name]();
    const value = smooth[name] === undefined ? goal : mix(smooth[name], goal, .16);
    const settled = Math.abs(goal - value) < .0004;
    smooth[name] = settled ? goal : value;
    if (!settled) moving = true;
    draw[name](smooth[name]);
  }
  const bounds = bio.getBoundingClientRect();
  const lit = clamp((innerHeight * .82 - bounds.top) / (bounds.height + innerHeight * .28)) * (bioWords.length + 6);
  bioWords.forEach((word, i) => word.style.setProperty('--lit', clamp((lit - i) / 6)));
  if (moving) request();
}
function request() { if (!frame) frame = requestAnimationFrame(render); }
addEventListener('scroll', request, { passive: true });
addEventListener('resize', () => { placePill(); request(); });
addEventListener('load', request);
document.fonts?.ready.then(() => { placePill(); request(); });

/* In the pinned deck, projects are reached by scroll position instead of by anchor. */
function goToProject(index) {
  if (motion && wide.matches) {
    const share = (index / (cards.length - 1) + .03) / 1.06;
    const top = work.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + clamp(share) * (work.offsetHeight - innerHeight), behavior: 'smooth' });
  } else {
    // A stuck card reports where it is stuck, so add up the cards before it.
    const deck = $('.deck').getBoundingClientRect().top + scrollY;
    const offset = cards.slice(0, index).reduce((sum, card) => sum + card.offsetHeight + 26, 0);
    if (motion) scrollTo({ top: deck + offset - 74, behavior: 'smooth' });
    else cards[index].scrollIntoView();
  }
}
picks.forEach((pick, i) => $('button', pick).addEventListener('click', () => goToProject(i)));
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  const index = link ? cards.findIndex(card => `#${card.id}` === link.hash) : -1;
  if (index < 0) return;
  event.preventDefault();
  goToProject(index);
  history.pushState(null, '', link.hash);
});
// Keyboard focus inside a project brings that project to the front.
cards.forEach((card, i) => card.addEventListener('focusin', event => {
  if (motion && wide.matches && event.target.matches(':focus-visible') && counter.textContent !== String(i + 1).padStart(2, '0')) goToProject(i);
}));
addEventListener('load', () => {
  const index = cards.findIndex(card => `#${card.id}` === location.hash);
  if (index >= 0) goToProject(index);
});

/* ── Entrances and timed details ── */
if (motion) {
  const rising = [...$$('.contact-card > *'), ...$$('.foot-grid > *')];
  rising.forEach(element => {
    element.classList.add('rise');
    element.style.setProperty('--d', [...element.parentElement.children].indexOf(element));
  });
  const footWord = $('.foot-word');
  [...footWord.children].forEach((letter, i) => letter.style.setProperty('--n', i));
  footWord.style.setProperty('--in', 0);
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      if (target === footWord) footWord.style.setProperty('--in', 1); else target.classList.add('in');
      observer.unobserve(target);
    }
  }, { threshold: .15 });
  [...rising, footWord].forEach(element => observer.observe(element));

  // Small screens show the services and the tools one after another, only while visible.
  let touched = false;
  tabs.forEach(tab => tab.addEventListener('click', () => { touched = true; }));
  const visible = new Set();
  const watch = new IntersectionObserver(entries => entries.forEach(entry => visible[entry.isIntersecting ? 'add' : 'delete'](entry.target)), { threshold: .35 });
  const diagram = $('.diagram'), orbit = $('.orbit');
  watch.observe(diagram);
  watch.observe(orbit);
  setInterval(() => { if (!wide.matches && !touched && visible.has(diagram)) setService((service + 1) % panels.length); }, 5200);
  setInterval(() => { if (!wide.matches && visible.has(orbit)) showTool((tool + 1) % tools.length); }, 2400);
}

const clock = $('.clock');
const time = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Argentina/Buenos_Aires' });
const tick = () => { clock.textContent = ` · ${time.format(new Date())} hora local`; };
tick();
setInterval(tick, 20000);

/* ── Opening: "DOT" rises, the dot falls into place and opens the page from there ── */
async function playOpening() {
  if (!root.classList.contains('opening-pending')) return;
  // The title is measured, so wait for its font. The dark screen stays up meanwhile.
  await Promise.race([document.fonts?.load('800 100px Inter', 'DOT.'), new Promise(done => setTimeout(done, 900))]).catch(() => {});
  if (!root.classList.contains('opening-pending')) return;
  if (scrollY > 0 || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    root.classList.remove('opening-pending');
    return;
  }

  // A light copy of the hero word sits exactly over the real one, so the circle uncovers the same word.
  const roll = $('.roll');
  const place = roll.getBoundingClientRect();
  const overlay = document.createElement('div');
  overlay.className = 'opening';
  overlay.setAttribute('aria-hidden', 'true');
  const title = roll.cloneNode(false);
  title.append($('.w0', roll).cloneNode(true));
  Object.assign(title.style, { top: `${place.top}px`, left: `${place.left}px`, right: 'auto', bottom: 'auto', width: `${place.width}px` });
  overlay.append(title);
  document.body.append(overlay);
  root.classList.remove('opening-pending');

  const controller = new AbortController();
  const { signal } = controller;
  const startWidth = innerWidth;
  function finish() {
    controller.abort();
    overlay.remove();
  }
  for (const event of ['scroll', 'focusin', 'pointerdown', 'hashchange', 'pagehide']) addEventListener(event, finish, { signal });
  // Phone toolbars change only the height, which must not cut the opening short.
  addEventListener('resize', () => { if (innerWidth !== startWidth) finish(); }, { signal });

  try {
    const dot = $('.pt > span', title);
    const baseline = document.createElement('i');
    dot.append(baseline);
    const bounds = dot.getBoundingClientRect();
    const style = getComputedStyle(dot);
    const context = document.createElement('canvas').getContext('2d');
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const glyph = context.measureText('.');
    const x = bounds.left + (glyph.actualBoundingBoxRight - glyph.actualBoundingBoxLeft) / 2;
    const y = baseline.getBoundingClientRect().bottom + (glyph.actualBoundingBoxDescent - glyph.actualBoundingBoxAscent) / 2;

    await dot.animate([
      { transform: `translateY(${-y - bounds.height}px)`, visibility: 'visible' },
      { transform: 'translateY(0)', visibility: 'visible' },
    ], { duration: 720, delay: 420, easing: 'cubic-bezier(.55, .05, .85, .45)', fill: 'forwards' }).finished;
    if (signal.aborted) return;

    const width = overlay.clientWidth, height = overlay.clientHeight + 200;
    const start = (glyph.actualBoundingBoxAscent + glyph.actualBoundingBoxDescent) / 2;
    const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 2;
    // The first path draws the dark screen. The circular subpath cuts a hole.
    const mask = r => `path(evenodd, "M0 0H${width}V${height}H0Z M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z")`;
    // The hole starts at the size of the dot: the real blue dot is right behind it.
    await overlay.animate([{ clipPath: mask(start) }, { clipPath: mask(radius) }], { duration: 1150, easing: 'cubic-bezier(.5, 0, .35, 1)', fill: 'forwards' }).finished;
  } finally {
    finish();
  }
}

render();
playOpening().catch(() => root.classList.remove('opening-pending')).finally(startRolling);
