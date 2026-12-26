import { pop } from './effects.js';
const dive = document.querySelector('#dive');
const replay = document.querySelector('#replay');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function scatter(container, count, school = false) {
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('i');
    const x = school ? i * 5 : (i * 37 + 5) % 98;
    const y = school ? ((i * 7) % 18) + 'vh' : ((i * 41 + 25) % 88) + '%';
    dot.style.cssText = `--x:${x}%;--y:${y};--size:${7 + ((i * 13) % 24)}px;--delay:-${i * 0.28}s`;
    container.append(dot);
  }
}

function makePlants() {
  const ns = 'http://www.w3.org/2000/svg';
  for (const side of ['left', 'right']) {
    const kelp = document.createElementNS(ns, 'svg');
    kelp.setAttribute('viewBox', '0 0 180 400');
    kelp.setAttribute('class', 'kelp ' + side);
    kelp.setAttribute('aria-hidden', 'true');
    const blade = document.createElementNS(ns, 'path');
    blade.setAttribute(
      'd',
      'M0 400Q60 330 45 227T67 0C54 107 146 210 60 365Q96 330 111 251T180 110C133 202 168 302 66 400Z',
    );
    kelp.append(blade);
    dive.append(kelp);
  }
}

function start() {
  if (reducedMotion.matches || dive.open) return;
  dive.showModal();
  try {
    localStorage.setItem('rustyKrabs.dived', 'yes');
  } catch {
    /* Private browsing */
  }
}

function finish() {
  if (dive.open) dive.close();
}

scatter(dive.querySelector('.bubbles'), 30);
scatter(dive.querySelector('.school'), 8, true);
makePlants();
dive.addEventListener('animationend', (e) => {
  if (e.animationName === 'reveal') finish();
});
document.querySelector('#skip').addEventListener('click', finish);
replay.addEventListener('click', start);
reducedMotion.addEventListener('change', finish);

let visited = false;
try {
  visited = localStorage.getItem('rustyKrabs.dived');
} catch {
  /* No persistent storage */
}
if (!visited && !location.hash) start();

// Separate paths on either side of the diner leave the pipe and sign clear.
// The browser animates both axes. JS only sets a new course at the bottom.
const current = document.querySelector('.hero .bubbles');
const compact = matchMedia('(max-width: 740px)');

function addBubble(lane, phase, diameter) {
  const dot = document.createElement('i');
  const middle = lane === 'middle';
  dot.className = lane;
  dot.style.setProperty('--still', (1 - phase) * 78 + 10 + '%');
  current.append(dot);
  let flight;

  function launch(progress = 0) {
    flight?.cancel();
    dot.classList.remove('popping');
    const fromEdge = 3 + Math.random() * 8;
    const x = middle ? 47.6 + Math.random() : lane === 'left' ? fromEdge : 100 - fromEdge;
    const size = diameter * (0.8 + Math.random() * 0.4);
    dot.style.setProperty('--x', x + '%');
    dot.style.setProperty('--diameter', size + 'cqw');
    dot.style.setProperty('--period', 1.7 + Math.random() * 1.8 + 's');
    dot.style.setProperty('--delay', -Math.random() * 5 + 's');
    if (reducedMotion.matches || (middle && compact.matches)) return;

    const duration = 10600 - size * 750 + Math.random() * 2800;
    flight = dot.animate(
      [
        { transform: 'translateY(0)', opacity: 0 },
        { offset: 0.12, opacity: 1 },
        { offset: 0.77, opacity: 1 },
        { transform: 'translateY(calc(-100cqh - 100%))', opacity: 0 },
      ],
      { duration, delay: -progress * duration, easing: 'linear' },
    );
    flight.onfinish = () => launch();
  }

  dot.addEventListener('pointerenter', () => {
    if (reducedMotion.matches || !flight || flight.playState !== 'running') return;
    flight.pause();
    dot.classList.add('popping');
    pop();
  });
  function afterPop(event) {
    if (event.animationName === 'pop' && dot.classList.contains('popping')) launch();
  }
  dot.addEventListener('animationend', afterPop);
  dot.addEventListener('animationcancel', afterPop);
  const reset = () => launch(phase);
  reducedMotion.addEventListener('change', reset);
  if (middle) compact.addEventListener('change', reset);
  reset();
}

addBubble('left', 0.56, 4.5);
addBubble('left', 0.77, 1.6);
addBubble('left', 0.34, 1.1);
addBubble('left', 0.12, 2.6);
addBubble('right', 0.65, 1.5);
addBubble('right', 0.45, 4.2);
addBubble('right', 0.82, 2.7);
addBubble('right', 0.21, 1.1);
addBubble('middle', 0.3, 2.1);
addBubble('middle', 0.56, 1.1);

// Move only the distant scenery and the foreground. The hit targets stay still.
const hero = document.querySelector('.hero');
hero.addEventListener('pointermove', (event) => {
  if (reducedMotion.matches || event.pointerType !== 'mouse') return;
  const depth = 14 * (event.clientX / innerWidth - 0.5);
  hero.style.setProperty('--depth', Math.round(depth) + 'px');
});
hero.addEventListener('pointerleave', () => hero.style.removeProperty('--depth'));
