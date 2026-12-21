if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      entry.target.classList.replace("reveal-pending", "reveal-visible");
      observer.unobserve(entry.target);
    }
  });

  for (const element of document.querySelectorAll(".project, .timeline, .hire, .contact")) {
    if (element.getBoundingClientRect().top < window.innerHeight) continue;

    element.classList.add("reveal-pending");
    observer.observe(element);
  }
}

// Keep every card in normal document flow so long content remains readable.
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const stackGroups = [
  [...document.querySelectorAll('#proyectos > .project')],
];
let scrollFrame = 0;
function updateStacks() {
  scrollFrame = 0;
  const header = document.querySelector('.top').getBoundingClientRect().height;
  for (const cards of stackGroups) {
    cards.forEach((card, index) => {
      const top = Math.min(header + 24, innerHeight - card.offsetHeight - 28);
      card.style.setProperty('--stack-top', `${top}px`);
      const next = cards[index + 1];
      const progress = next ? Math.max(0, Math.min(1, (innerHeight - next.getBoundingClientRect().top) / (innerHeight - header))) : 0;
      card.style.setProperty('--stack-scale', 1 - progress * .035);
      card.style.setProperty('--stack-shade', progress * .07);
    });
    // Finish masking the previous card as the incoming card reaches its sticky
    // position, which can differ when the cards have different heights.
    cards.forEach((card, index) => {
      const next = cards[index + 1];
      if (!next) return;
      const bounds = card.getBoundingClientRect();
      const nextTop = next.getBoundingClientRect().top;
      const stickyTop = Math.min(header + 24, innerHeight - next.offsetHeight - 28);
      const overlap = Math.max(0, Math.min(bounds.height, bounds.bottom - nextTop));
      const takeover = Math.max(0, 1 - Math.max(0, nextTop - stickyTop) / 48);
      const covered = Math.max(overlap / (bounds.height || 1), takeover);
      card.style.setProperty('--stack-covered', `${card.offsetHeight * covered}px`);
    });
  }
}
function requestStackFrame() {
  if (!scrollFrame && !motionPreference.matches) scrollFrame = requestAnimationFrame(updateStacks);
}
function configureStacks() {
  stackGroups.forEach(cards => cards.forEach((card, index) => {
    card.classList.toggle('scroll-card', !motionPreference.matches);
    card.style.zIndex = motionPreference.matches ? '' : index + 1;
  }));
  requestStackFrame();
}
addEventListener('scroll', requestStackFrame, { passive: true });
addEventListener('resize', requestStackFrame);
addEventListener('load', requestStackFrame);
addEventListener('animationend', requestStackFrame);
motionPreference.addEventListener('change', configureStacks);
if ('ResizeObserver' in window) {
  const resize = new ResizeObserver(requestStackFrame);
  stackGroups.flat().forEach(card => resize.observe(card));
}
configureStacks();

const navigation = document.querySelector('.top');
let previousScroll = Math.max(0, scrollY);
let directionDistance = 0;
addEventListener('scroll', () => {
  const current = Math.max(0, scrollY);
  const delta = current - previousScroll;
  previousScroll = current;
  if (current < 80) {
    navigation.classList.remove('nav-hidden');
    directionDistance = 0;
    return;
  }
  if (Math.sign(delta) !== Math.sign(directionDistance)) directionDistance = 0;
  directionDistance += delta;
  if (Math.abs(directionDistance) > 10) {
    navigation.classList.toggle('nav-hidden', directionDistance > 0 && !navigation.contains(document.activeElement));
    directionDistance = 0;
  }
}, { passive: true });
navigation.addEventListener('focusin', () => navigation.classList.remove('nav-hidden'));

async function playOpening() {
  const root = document.documentElement;
  if (!root.classList.contains('opening-pending')) return;
  root.classList.remove('opening-pending');
  if (scrollY > 0 || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;

  const heading = document.getElementById('nombre');
  const bounds = heading.getBoundingClientRect();
  const overlay = document.createElement('div');
  overlay.className = 'opening';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = '<h1 class="opening-title"><span class="opening-word"><span>Dot</span></span><span class="opening-dot">.<span></span></span></h1>';

  const title = overlay.firstElementChild;
  const headingStyle = getComputedStyle(heading);
  title.style.left = `${bounds.left}px`;
  title.style.top = `${bounds.top}px`;
  title.style.fontSize = headingStyle.fontSize;
  document.body.append(overlay);

  const controller = new AbortController();
  function finish() {
    controller.abort();
    overlay.remove();
  }

  for (const event of ['scroll', 'focusin', 'pointerdown', 'hashchange', 'pagehide']) {
    window.addEventListener(event, finish, { signal: controller.signal });
  }
  // Only a width change moves the title. Height changes come from mobile
  // toolbars and embedding frames, and should not cancel the opening.
  const openingWidth = innerWidth;
  window.addEventListener('resize', () => { if (innerWidth !== openingWidth) finish(); }, { signal: controller.signal });
  motionPreference.addEventListener('change', finish, { signal: controller.signal });

  try {
    const dot = title.querySelector('.opening-dot');
    const baseline = dot.firstElementChild.getBoundingClientRect().top;
    const context = document.createElement('canvas').getContext('2d');
    context.font = `${headingStyle.fontWeight} ${headingStyle.fontSize} ${headingStyle.fontFamily}`;
    const glyph = context.measureText('.');
    const dotBounds = dot.getBoundingClientRect();
    const x = dotBounds.left + (glyph.actualBoundingBoxRight - glyph.actualBoundingBoxLeft) / 2;
    const y = baseline + (glyph.actualBoundingBoxDescent - glyph.actualBoundingBoxAscent) / 2;

    // Move the glyph without moving its inline layout box.
    await dot.animate([
      { transform: `translateY(-${dotBounds.bottom}px)`, visibility: 'visible' },
      { transform: 'translateY(0)', visibility: 'visible' },
    ], { duration: 710, delay: 240, easing: 'cubic-bezier(.55, .05, .85, .45)', fill: 'forwards' }).finished;
    if (controller.signal.aborted) return;

    const width = overlay.clientWidth;
    const height = overlay.clientHeight;
    const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 2;
    // The first path draws the dark screen. The circular subpath cuts a hole.
    const mask = r => `path(evenodd, "M0 0H${width}V${height}H0Z M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z")`;
    await overlay.animate([
      { clipPath: mask(1) },
      { clipPath: mask(radius) },
    ], { duration: 720, easing: 'cubic-bezier(.34, .65, .42, 1)', fill: 'forwards' }).finished;
  } finally {
    finish();
  }
}

playOpening().catch(() => {});
