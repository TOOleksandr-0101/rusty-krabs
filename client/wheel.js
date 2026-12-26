import { ringTill, wheelTick } from './effects.js';
import { startPull } from './inky.js';

const wheel = document.querySelector('#wheel');
const rotor = wheel.querySelector('.rotor');
const slices = wheel.querySelector('.slices');
const needle = wheel.querySelector('.needle');
const result = wheel.querySelector('#wheel-result');
const skip = wheel.querySelector('#skip-spin');
const repeat = wheel.querySelector('#respin');
const details = wheel.querySelector('#see-pick');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#ffcf3f', '#57e1d9', '#ff8060', '#a4e963', '#ffa3d3', '#75caff', '#ffaf3d', '#82ebbb'];
let lastPick;
let angle = 0;
let frame = 0;

// Repeat small menus evenly. For large menus draw a fresh random sample per spin.
function lineup(items) {
  if (items.length < 4)
    return Array.from({ length: items.length === 1 ? 5 : 6 }, (_, i) => items[i % items.length]);
  if (items.length <= colors.length) return items;
  const copy = items.slice();
  for (let i = 0; i < colors.length; i++) {
    const j = i + Math.floor(Math.random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, colors.length);
}

function paint(sectors, step, burgerImage) {
  const bands = sectors.map((_, i) => colors[i] + ' ' + i * step + 'deg ' + (i + 1) * step + 'deg');
  slices.style.background = 'conic-gradient(from -' + step / 2 + 'deg,' + bands.join(',') + ')';
  slices.style.setProperty('--edge', -step / 2 + 'deg');
  slices.style.setProperty('--size', Math.min(22, 150 / sectors.length) + '%');
  slices.replaceChildren(
    ...sectors.map((item, i) => {
      const sector = document.createElement('div');
      sector.className = 'wedge';
      sector.style.transform = 'rotate(' + i * step + 'deg)';
      const label = document.createElement('span');
      label.textContent = item.name;
      label.style.maxWidth = Math.min(48, 226 / sectors.length) + '%';
      sector.append(label, burgerImage(item));
      return sector;
    }),
  );
}

export function showWheel(items, burgerImage, openBurger) {
  let spins = 0;
  function spin() {
    const sectors = lineup(items);
    const step = 360 / sectors.length;
    const choices = sectors.map((_, i) => i).filter((i) => items.length === 1 || sectors[i].id !== lastPick);
    const winner = choices[Math.floor(Math.random() * choices.length)];
    const pick = sectors[winner];
    paint(sectors, step, burgerImage);
    wheel.classList.remove('landed');
    repeat.hidden = details.hidden = true;
    skip.hidden = false;
    if (!wheel.open) wheel.showModal();
    skip.focus({ preventScroll: true });

    // Sector zero starts at twelve o'clock. Land its chosen sibling exactly under the pin.
    const start = angle;
    const stop = 360 - winner * step;
    const travel = 4 * 360 + ((stop - start + 360) % 360);
    rotor.style.transform = 'rotate(' + start + 'deg)';
    const inky = startPull(start, travel, spins++);
    result.textContent = inky.line;
    const began = performance.now();
    let tooth = Math.round(start / step);

    function finish() {
      cancelAnimationFrame(frame);
      if (!wheel.open) return;
      angle = stop;
      inky.finish();
      rotor.style.transform = 'rotate(' + angle + 'deg)';
      lastPick = pick.id;
      slices.children[winner].classList.add('winner');
      wheel.classList.add('landed');
      result.textContent = pick.name;
      skip.hidden = true;
      repeat.hidden = items.length === 1;
      details.hidden = false;
      details.focus({ preventScroll: true });
      ringTill();
    }

    function turn(now) {
      if (!wheel.open) return;
      const ms = now - began;
      if (ms >= inky.duration || reduced.matches) return finish();
      const rotation = start + inky.distanceAt(ms);
      rotor.style.transform = 'rotate(' + rotation + 'deg)';
      const next = Math.round(rotation / step);
      if (next !== tooth) {
        tooth = next;
        wheelTick();
        needle.animate([{ rotate: '-13deg' }, { rotate: '4deg' }, { rotate: '0deg' }], {
          duration: 110,
          easing: 'ease-out',
        });
      }
      frame = requestAnimationFrame(turn);
    }

    skip.onclick = finish;
    details.onclick = () => {
      wheel.close();
      openBurger(pick.id);
    };
    if (reduced.matches) finish();
    else frame = requestAnimationFrame(turn);
  }

  repeat.onclick = spin;
  spin();
}

wheel.querySelector('.close').onclick = () => wheel.close();
wheel.addEventListener('close', () => {
  if (wheel.open) return;
  cancelAnimationFrame(frame);
  skip.onclick = repeat.onclick = details.onclick = null;
  slices.replaceChildren();
});
window.addEventListener('hashchange', () => wheel.close());
