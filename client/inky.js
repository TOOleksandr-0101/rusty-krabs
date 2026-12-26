// The cashier is drawn in the same coordinates as the helm. His grip follows
// a wooden handle until release, then his arm folds back into a loose curl.
const actor = document.querySelector('.inky');
const body = actor.querySelector('.cashier');
const head = actor.querySelector('.grumble');
const eyes = actor.querySelector('.pupils');
const arm = actor.querySelector('#tentacle');
const hand = actor.querySelector('.grip');
const bubble = document.querySelector('.remark');
const moods = [
  { color: '#c878de', line: 'I’m on break.', reply: 'Thrilling.' },
  { color: '#e470bd', line: 'Again? Really?', reply: 'There. Happy?' },
  { color: '#f56894', line: 'My coffee’s cold.', reply: 'Pick that one.' },
  { color: '#ff606e', line: 'Pick. A. Burger.', reply: 'Don’t you dare.' },
  { color: '#ff4c44', line: 'NOT. AGAIN.', reply: 'STEP AWAY!' },
  { color: '#ff3429', line: 'I QUIT!', reply: 'KEEP THE WHEEL!' },
];
let temper = 0;
function complain(repeats) {
  temper = Math.min(repeats, moods.length - 1);
  const mood = moods[temper];
  actor.style.color = mood.color;
  actor.classList.toggle('irritated', temper >= 2);
  actor.classList.toggle('furious', temper >= 4);
  actor.style.setProperty('--shake', temper + 'px');
  actor.querySelector('.brows').setAttribute('href', 'assets/inky.svg#' + (temper >= 2 ? 'scowl' : 'bored'));
  const mouth = temper >= 4 ? 'yell' : temper >= 2 ? 'teeth' : 'pout';
  actor.querySelector('.mouth').setAttribute('href', 'assets/inky.svg#' + mouth);
  bubble.textContent = repeats < moods.length ? mood.line : 'SPIN #' + (repeats + 1) + '?!';
  return mood.reply;
}

const grabAt = 490;
const pullTime = 145;
const releaseAt = grabAt + pullTime;
const retractTime = 340;
let x, y, scale;
let elapsed = Infinity;
let handle = 0;

function place() {
  const style = getComputedStyle(actor);
  x = Number(style.getPropertyValue('--crew-x'));
  y = Number(style.getPropertyValue('--crew-y'));
  scale = Number(style.getPropertyValue('--crew-scale'));
  body.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + scale + ')');
}

function ease(t) {
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
}

function pose() {
  const reach = ease((elapsed - 195) / (grabAt - 195)) - ease((elapsed - releaseAt) / retractTime);
  const roll = ease(elapsed / 190) - ease((elapsed - 260) / 210);
  const tug = ease((elapsed - grabAt) / pullTime) - ease((elapsed - releaseAt) / 300);
  head.setAttribute('transform', 'rotate(' + ((11 + temper) * roll - (9 + temper) * tug) + ' 144 186)');
  eyes.setAttribute(
    'transform',
    'translate(' + ((20 - temper * 2) * roll - 6) + ' ' + (3 * reach - 8 * roll) + ')',
  );

  const shoulderX = x + 72 * scale;
  const shoulderY = y + 222 * scale;
  const radians = (handle * Math.PI) / 180;
  const restX = shoulderX - 20 * scale;
  const restY = shoulderY + 64 * scale;
  const wristX = restX + reach * (300 + 274 * Math.sin(radians) - restX);
  const wristY = restY + reach * (300 - 274 * Math.cos(radians) - restY);
  const bend = (48 + 44 * reach) * scale;
  const thickness = Math.max(0.75, scale);
  arm.setAttribute(
    'd',
    'M' +
      shoulderX +
      ' ' +
      shoulderY +
      ' C' +
      (shoulderX - bend) +
      ' ' +
      (shoulderY + bend) +
      ' ' +
      (wristX + bend) +
      ' ' +
      (wristY + bend / 2) +
      ' ' +
      wristX +
      ' ' +
      wristY,
  );
  hand.setAttribute(
    'transform',
    'translate(' + wristX + ' ' + wristY + ') rotate(' + (handle - 90) * reach + ') scale(' + thickness + ')',
  );
}

export function startPull(angle, travel, repeats) {
  place();
  const reply = complain(repeats);
  const coastTime = 3050 - temper * 110;
  // The ten handles start at 18 degrees and are spaced every 36 degrees.
  const first = (scale > 0.7 ? 36 : 18) + ((angle + (scale > 0.7 ? 18 : 0)) % 36);
  const pull = scale > 0.7 ? 60 : 42;
  const coast = travel - pull + 360 * Math.floor(temper / 2);
  // Match angular velocity at release to the start of the free spin.
  const power = (3 * coast * pullTime) / (coastTime * pull);
  elapsed = 0;
  handle = first;
  pose();
  return {
    line: bubble.offsetWidth ? 'Round and round…' : '“' + bubble.textContent + '”',
    duration: releaseAt + coastTime,
    distanceAt(ms) {
      const distance =
        ms < releaseAt
          ? pull * Math.max(0, (ms - grabAt) / pullTime) ** power
          : pull + coast * (1 - (1 - (ms - releaseAt) / coastTime) ** 3);
      if (elapsed < releaseAt + retractTime) {
        elapsed = ms;
        handle = first + Math.min(pull, distance);
        pose();
      }
      return distance;
    },
    finish() {
      elapsed = Infinity;
      pose();
      bubble.textContent = reply;
    },
  };
}

new ResizeObserver(() => {
  if (!actor.closest('dialog').open) return;
  place();
  pose();
}).observe(actor);
