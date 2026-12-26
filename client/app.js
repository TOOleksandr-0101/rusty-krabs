import { addLayers } from './layers.js';
import { api } from './api.js';
import { ringTill } from './effects.js';
import { showWheel } from './wheel.js';

const $ = (selector) => document.querySelector(selector);
const preview = new URLSearchParams(location.search).get('demo') === '1';
const menu = preview ? (await import('./demo.js')).demo : api;
const manage = $('#manage');
const results = $('#results');
const grid = $('#burgers');
const dialog = $('#item');
const editor = $('#editor');
const actions = $('#actions');
const fields = editor.elements;
const categories = ['Beef', 'Chicken', 'Seafood', 'Veggie'];
const price = new Intl.NumberFormat('kk-KZ', { maximumFractionDigits: 2 });
let burgers = [];
let category = '';
let manager = false;
let loading = false;
let failure = null;
let requestId = 0;
let searchTimer;
let remoteQuery = '';
let saving = false;
let toastTimer;
let selection = 0;

function element(tag, css, text) {
  const node = document.createElement(tag);
  node.className = css;
  if (text != null) node.textContent = text;
  return node;
}

function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const use = document.createElementNS(ns, 'use');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', 'icons.svg#' + name);
  svg.append(use);
  return svg;
}

function button(label, handler, css = 'btn') {
  const node = element('button', css, label);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}

function imageSource(path) {
  if (!path?.trim()) return null;
  try {
    const url = new URL(path, location.href);
    if (url.origin === location.origin || url.protocol === 'https:') return url.href;
  } catch {
    /* Invalid path */
  }
  return null;
}

function burgerImage(item, loading = 'eager') {
  const image = new Image();
  image.alt = '';
  image.loading = loading;
  image.referrerPolicy = 'no-referrer';
  image.onerror = () => {
    image.onerror = null;
    image.src = 'assets/crab.svg';
    image.alt = 'Image unavailable';
  };
  image.src = imageSource(item.image) || 'assets/crab.svg';
  return image;
}

function picture(item, mode) {
  const art = element('div', 'art');
  art.dataset.kind = item.category.toLowerCase();
  const image = burgerImage(item, 'lazy');
  art.append(
    image,
    element('span', item.available ? 'status' : 'status sold', item.available ? 'Available' : 'Sold out'),
  );
  if (mode && addLayers(art, image) && mode === 'detail') {
    const toggle = button(
      'See layers',
      () => {
        const opened = art.classList.toggle('unstacked');
        toggle.textContent = opened ? 'Stack it' : 'See layers';
        toggle.setAttribute('aria-pressed', String(opened));
      },
      'layer-switch',
    );
    toggle.setAttribute('aria-pressed', 'false');
    art.append(toggle);
  }
  return art;
}

function card(item) {
  const card = button('', () => openItem(item.id), 'card');
  const info = element('div', 'info');
  const arrow = element('span', 'arrow', 'Details');
  arrow.append(icon('arrow'));
  const cost = element('strong', '', price.format(item.price) + ' ₸');
  if (cost.textContent.length > 7) cost.classList.add('long');
  info.append(element('h3', '', item.name), cost, arrow);
  card.append(picture(item, 'card'), info);
  return card;
}

function row(item) {
  const row = element('article', 'row');
  const info = element('div', 'summary');
  const controls = element('div', 'controls');
  info.append(element('h3', '', item.name), element('p', '', item.category));
  const availability = element(
    'span',
    item.available ? 'stamp' : 'stamp sold',
    item.available ? 'Available' : 'Sold out',
  );
  const cost = element('strong', '', price.format(item.price) + ' ₸');
  controls.append(
    button('Edit', () => openItem(item.id, 'edit'), 'btn'),
    button('Delete', () => openItem(item.id, 'delete'), 'plain danger'),
  );
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', item.name);
  row.append(picture(item), info, availability, cost, controls);
  return row;
}

function matchingBurgers() {
  const query = $('#search').value.trim().toLowerCase();
  return burgers.filter(
    (item) =>
      (!category || item.category === category) &&
      (!$('#available').checked || item.available) &&
      [item.name, item.description].some((value) => value.toLowerCase().includes(query)),
  );
}

// Keep the chef's recommendations inside the current selection.
function recommend() {
  const options = matchingBurgers().filter((item) => item.available);
  if (!options.length) return;
  if (dialog.open) dialog.close();
  showWheel(options, burgerImage, (id) => openItem(id, 'pick'));
}

function updateDisplay(matches) {
  const available = matches.filter((item) => item.available).length;
  const count = (n) => (loading || failure ? '–' : String(n).padStart(2, '0'));
  $('#shown').textContent = count(matches.length);
  $('#stock').textContent = count(available);
  $('#out').textContent = count(matches.length - available);
}

function illustration(name) {
  const img = new Image();
  img.className = 'notice-art';
  img.src = 'assets/' + name + '.webp';
  img.alt = '';
  return img;
}

function showError(target, error) {
  const picture = error.status === 404 ? 'lost' : error.status >= 500 ? 'grill' : null;
  target.replaceChildren();
  if (picture) target.append(illustration(picture));
  target.append(element('p', 'notice-message', error.message));
}

function render() {
  $('#pick').hidden = true;
  grid.replaceChildren();
  results.replaceChildren();
  grid.setAttribute('aria-busy', String(loading));
  const matches = loading || failure ? [] : matchingBurgers();
  if (manager) updateDisplay(matches);
  if (loading) {
    results.textContent = 'Loading menu…';
    return;
  }
  if (failure) {
    showError(results, failure);
    results.append(button('Try again', () => load()));
    return;
  }

  $('#pick').hidden = manager || !matches.some((item) => item.available);
  if (!burgers.length && !remoteQuery) {
    results.append(
      illustration('empty'),
      element(
        'p',
        '',
        manager ? 'Your menu is empty. Add the first burger above.' : 'No burgers on the menu yet.',
      ),
    );
  } else if (!matches.length) {
    results.append(
      illustration('empty'),
      element('p', '', 'No burgers match these filters.'),
      button('Clear filters', () => reset()),
    );
  } else {
    grid.append(...matches.map(manager ? row : card));
  }
}

function filters() {
  const types = [...new Set([...categories, ...burgers.map((item) => item.category)])];
  if (!types.includes(category)) category = '';
  $('#types').replaceChildren(...types.map((type) => new Option(type, type)));
  const chips = ['', ...types].map((type) => {
    const chip = button(
      type || 'All burgers',
      () => {
        category = type;
        for (const node of $('#categories').children)
          node.setAttribute('aria-pressed', String(node === chip));
        render();
      },
      'chip',
    );
    chip.setAttribute('aria-pressed', String(category === type));
    if (!type || categories.includes(type)) chip.prepend(icon(type.toLowerCase() || 'all'));
    return chip;
  });
  $('#categories').replaceChildren(...chips);
}

function reset(reload = true) {
  clearTimeout(searchTimer);
  $('#search').value = '';
  $('#available').checked = false;
  category = '';
  if (reload && (remoteQuery || searchTimer)) return load();
  filters();
  render();
}

async function load() {
  clearTimeout(searchTimer);
  searchTimer = null;
  const token = ++requestId;
  remoteQuery = preview ? '' : $('#search').value.trim();
  loading = true;
  failure = null;
  $('#add').disabled = true;
  render();
  try {
    const data = await menu.list(remoteQuery);
    if (token !== requestId) return;
    if (!Array.isArray(data) || !data.every(validItem))
      throw new Error('Unexpected menu data. Check the API format.');
    burgers = data;
  } catch (error) {
    if (token !== requestId) return;
    failure = error;
    burgers = [];
  }
  loading = false;
  $('#add').disabled = Boolean(failure);
  if (!remoteQuery) filters();
  render();
}

function validItem(item) {
  return (
    Number.isFinite(item?.id) &&
    Number.isFinite(item.price) &&
    typeof item.available === 'boolean' &&
    ['name', 'description', 'category', 'image'].every((key) => typeof item[key] === 'string')
  );
}

function switchView() {
  $('#toast').replaceChildren();
  if (dialog.open && !saving) dialog.close();
  if (!manager && location.hash === '#menu' && $('#categories').children.length) return;
  manager = location.hash === '#manage';
  document.body.classList.toggle('manager', manager);
  $('#heading').textContent = manager ? 'Manage menu' : 'Our Menu';
  $('#add').hidden = !manager;
  manage.href = manager ? '#home' : '#manage';
  manage.querySelector('span').textContent = manager ? 'View menu' : 'Manage menu';
  reset();
  if (location.hash !== '#menu') window.scrollTo(0, 0);
}

function toast(message, item) {
  clearTimeout(toastTimer);
  const receipt = $('#toast');
  receipt.replaceChildren(
    element('b', '', message),
    element('span', '', item.name),
    element('strong', '', price.format(item.price) + ' ₸'),
  );
  ringTill();
  toastTimer = setTimeout(() => {
    $('#toast').textContent = '';
  }, 3400);
}

function fillEditor(item) {
  editor.reset();
  for (const name of ['name', 'description', 'price', 'category', 'image']) {
    fields[name].value = item?.[name] ?? '';
  }
  fields.available.checked = item?.available ?? true;
  if (!item) {
    fields.category.value = 'Beef';
    fields.image.value = 'assets/classic.webp';
  }
  highlightImage();
  editor.hidden = false;
  fields.name.focus();
}

function highlightImage() {
  for (const node of $('#pictures').children) {
    node.setAttribute('aria-pressed', String(node.dataset.path === fields.image.value));
  }
}

for (const name of ['classic', 'fish', 'chicken', 'garden', 'shrimp', 'bbq']) {
  const path = 'assets/' + name + '.webp';
  const choice = button(
    '',
    () => {
      fields.image.value = path;
      highlightImage();
    },
    'choice',
  );
  const image = new Image();
  image.alt = name;
  image.loading = 'lazy';
  image.src = path;
  choice.dataset.path = path;
  choice.append(image);
  $('#pictures').append(choice);
}

async function openItem(id, mode = 'detail') {
  $('#toast').replaceChildren();
  const token = ++selection;
  $('#chosen').hidden = true;
  $('#title').removeAttribute('aria-live');
  $('#another').hidden = true;
  $('#error').textContent = '';
  dialog.classList.remove('details');
  $('#title').textContent = 'Loading burger…';
  $('#description').textContent = '';
  $('#photo').replaceChildren();
  actions.replaceChildren();
  editor.hidden = true;
  if (!dialog.open) dialog.showModal();
  else $('#item .close').focus({ preventScroll: true });
  try {
    const item = id == null ? null : await menu.get(id);
    if (token !== selection || !dialog.open) return;
    if (id != null && (!validItem(item) || item.id !== id)) throw new Error('Unexpected burger details.');

    if (mode === 'detail' || mode === 'pick') {
      $('#chosen').hidden = mode !== 'pick' || !item.available;
      $('#another').hidden =
        mode !== 'pick' || !matchingBurgers().some((other) => other.available && other.id !== id);
      if (mode === 'pick') $('#title').setAttribute('aria-live', 'polite');
      dialog.classList.add('details');
      $('#photo').append(picture(item, 'detail'));
      $('#title').textContent = item.name;
      $('#description').textContent = item.description;
      actions.append(
        element('strong', '', price.format(item.price) + ' ₸'),
        element('span', '', item.category),
      );
      return;
    }

    actions.append(button('Cancel', () => dialog.close(), 'plain'));
    if (mode === 'delete') {
      $('#title').textContent = 'Delete burger?';
      $('#description').textContent = 'Remove “' + item.name + '” from the menu? This cannot be undone.';
      actions.append(
        button('Delete', () => save(() => menu.remove(id), 'Burger deleted', item), 'btn remove'),
      );
      actions.firstChild.focus();
      return;
    }

    $('#title').textContent = item ? 'Edit burger' : 'Add burger';
    fillEditor(item);
    const submit = element('button', 'btn', item ? 'Save changes' : 'Add burger');
    submit.type = 'submit';
    submit.setAttribute('form', 'editor');
    actions.append(submit);
    editor.onsubmit = (event) => {
      event.preventDefault();
      const draft = {
        name: fields.name.value.trim(),
        description: fields.description.value.trim(),
        category: fields.category.value.trim(),
        image: fields.image.value.trim(),
        price: fields.price.valueAsNumber,
        available: fields.available.checked,
      };
      if (Object.values(draft).includes('') || !imageSource(draft.image)) {
        $('#error').textContent = 'Fill in every field. Use a local image path or an HTTPS URL.';
        return;
      }
      save(
        () => (item ? menu.update(id, draft) : menu.create(draft)),
        item ? 'Changes saved' : 'Burger added',
        draft,
      );
    };
  } catch (error) {
    if (token !== selection) return;
    $('#title').textContent = 'Could not load burger';
    showError($('#error'), error);
    $('#error').scrollIntoView({ block: 'nearest' });
    actions.append(
      button('Refresh menu', () => {
        dialog.close();
        load();
      }),
    );
  }
}

async function save(operation, message, item) {
  if (saving) return;
  saving = true;
  const controls = dialog.querySelectorAll('button,input,textarea');
  controls.forEach((node) => {
    node.disabled = true;
  });
  $('#error').textContent = 'Saving…';
  try {
    await operation();
    dialog.close();
    toast(message, item);
    reset(false);
    await load();
  } catch (error) {
    showError($('#error'), error);
    $('#error').scrollIntoView({ block: 'nearest' });
  } finally {
    saving = false;
    controls.forEach((node) => {
      node.disabled = false;
    });
  }
}

dialog.addEventListener('cancel', (event) => {
  if (saving) event.preventDefault();
});
$('#item .close').addEventListener('click', () => dialog.close());
fields.image.addEventListener('input', highlightImage);
$('#add').addEventListener('click', () => openItem(null, 'add'));
$('#search').addEventListener('input', () => {
  if (preview) return render();
  clearTimeout(searchTimer);
  // A slow earlier response must not replace a newer search.
  requestId++;
  loading = true;
  render();
  searchTimer = setTimeout(load, 220);
});
$('#available').addEventListener('change', render);
$('.demo').hidden = !preview;
$('#pick').addEventListener('click', recommend);
$('#another').addEventListener('click', recommend);
$('#up').addEventListener('click', () => window.scrollTo(0, 0));
addEventListener('hashchange', switchView);
switchView();
load();
