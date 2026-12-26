// Each house illustration has its own stack, from the bottom bun upwards.
const stacks = new Map([
  ['classic', ['bottom', 'greens', 'beef', 'cheese', 'beef', 'pickles', 'tomato', 'sauce', 'bun']],
  ['fish', ['bottom', 'greens', 'slaw', 'fried', 'sauce', 'bun', 'flag']],
  ['chicken', ['bottom', 'greens', 'fried', 'hot', 'bun', 'chili']],
  ['garden', ['bottom', 'greens', 'veggie', 'cheese', 'onion', 'avocado', 'bun']],
  ['shrimp', ['bottom', 'greens', 'slaw', 'sauce', 'shrimp', 'bun']],
  ['bbq', ['bottom', 'greens', 'beef', 'cheese', 'beef', 'bbq', 'bacon', 'rings', 'bun', 'pickle']],
]);
const variants = {
  greens: ['greens', '#a4c725'],
  slaw: ['greens', '#bc51ac'],
  veggie: ['fried', '#cb7418'],
  fried: ['fried', '#ffa81e'],
  sauce: ['sauce', '#fff9d9'],
  hot: ['sauce', '#ea3221'],
  bbq: ['sauce', '#962b17'],
};
const ns = 'http://www.w3.org/2000/svg';
export function addLayers(art, image) {
  const url = new URL(image.src);
  if (url.origin !== location.origin) return false;
  const key = /\/assets\/(\w+)\.webp$/.exec(url.pathname)?.[1];
  const stack = stacks.get(key);
  if (!stack) return false;
  const bun = { fish: '#39456a', garden: '#86ad69' }[key] || '#ffa225';
  const sketch = document.createElementNS(ns, 'svg');
  sketch.setAttribute('viewBox', '0 0 200 310');
  sketch.setAttribute('aria-hidden', 'true');
  sketch.classList.add('layers');
  // Keep gaps even, with extra space above the bun for the flag or skewer.
  const hasTop = stack.at(-1) !== 'bun';
  const fillingCount = stack.length - (hasTop ? 3 : 2);
  const bunY = hasTop ? 74 : 32;
  const spacing = (254 - bunY - 46) / (fillingCount - 1);
  stack.forEach((part, i) => {
    const [id, color] = variants[part] || [part, bun];
    const use = document.createElementNS(ns, 'use');
    const layer = document.createElementNS(ns, 'g');
    const top = hasTop && i === stack.length - 1;
    let y = 254 - (i - 1) * spacing;
    let height = Math.min(0.81, spacing / 62);
    if (part === 'bottom') {
      y = 289;
      height = 0.68;
    }
    if (part === 'bun') {
      y = bunY;
      height = 0.74;
    }
    if (top) {
      y = 26;
      height = 0.65;
    }
    layer.setAttribute('transform', 'translate(0 ' + y + ') scale(1 ' + height + ')');
    use.setAttribute('href', 'assets/layers.svg#' + id);
    use.style.color = color;
    use.setAttribute('y', part === 'bun' ? '-65' : top ? '-73' : '-81');
    use.style.setProperty('--fold', ((155 - y) * 0.56) / height + 'px');
    layer.append(use);
    sketch.append(layer);
  });
  art.append(sketch);
  return true;
}
