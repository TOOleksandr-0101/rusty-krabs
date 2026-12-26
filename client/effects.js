// Effects and music are independent and opt-in on each page load.
const sound = document.querySelector('#sound');
const shift = document.querySelector('#shift');
let context;
let enabled = false;

function splash(start, end, duration, delay = 0) {
  if (!enabled) return;
  const time = context.currentTime + delay;
  const tone = context.createOscillator();
  const level = context.createGain();
  tone.frequency.setValueAtTime(start, time);
  tone.frequency.exponentialRampToValueAtTime(end, time + duration);
  level.gain.setValueAtTime(0, time);
  level.gain.linearRampToValueAtTime(0.08, time + 0.008);
  level.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  tone.connect(level).connect(context.destination);
  tone.start(time);
  tone.stop(time + duration);
}

export function wheelTick() {
  splash(890, 230, 0.045);
}

// Bell for a successful write or a winning spin.
export function ringTill() {
  splash(1150, 1145, 0.28);
  splash(2270, 2265, 0.15);
}

export function pop() {
  splash(330 + Math.random() * 180, 1480, 0.14);
}

sound.hidden = !window.AudioContext;
sound.addEventListener('click', async () => {
  try {
    context ??= new AudioContext();
    enabled = !enabled;
    if (enabled && context.state === 'suspended') await context.resume();
    sound.setAttribute('aria-pressed', String(enabled));
    sound.title = enabled ? 'Mute sound effects' : 'Enable sound effects';
    sound.querySelector('span').textContent = enabled ? 'Sound on' : 'Sound off';
    pop();
  } catch {
    enabled = false;
    sound.hidden = true;
  }
});

function setShift(night) {
  document.body.classList.toggle('night', night);
  shift.setAttribute('aria-pressed', String(night));
  shift.title = night ? 'Day shift' : 'Night shift';
  shift.querySelector('span').textContent = shift.title;
}

try {
  setShift(localStorage.getItem('rustyKrabs.shift') === 'night');
} catch {
  /* The default is daylight. */
}

shift.addEventListener('click', () => {
  const night = !document.body.classList.contains('night');
  setShift(night);
  try {
    localStorage.setItem('rustyKrabs.shift', night ? 'night' : 'day');
  } catch {
    /* Session only */
  }
});

document.addEventListener('click', (event) => {
  if (!enabled || event.target.closest('#sound')) return;
  if (event.target.closest('#replay')) {
    for (let i = 0; i < 7; i++) splash(260 + i * 43, 1050, 0.22, i * 0.1);
  } else if (event.target.closest('.card,#pick,#another')) {
    splash(220, 1000, 0.19);
    splash(660, 1450, 0.14, 0.07);
  } else if (event.target.closest('button,a,.toggle input')) {
    splash(510, 160, 0.1);
  }
});

// Both skins share the same menu, filters and night shift.
const skin = document.querySelector('#skin');
function showTheme() {
  const aero = document.documentElement.classList.contains('aero');
  skin.setAttribute('aria-pressed', String(aero));
  skin.title = aero ? 'Turn off water light' : 'Turn on water light';
  skin.querySelector('span').textContent = skin.title;
}
showTheme();
skin.addEventListener('click', () => {
  const aero = document.documentElement.classList.toggle('aero');
  showTheme();
  try {
    localStorage.setItem('rustyKrabs.theme', aero ? 'aero' : 'classic');
  } catch {
    /* The switch still works when storage is unavailable. */
  }
});

// Let the doors finish opening on a short tap without delaying navigation.
const entrance = document.querySelector('.entrance');
let closeDoors;
entrance.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch') return;
  clearTimeout(closeDoors);
  entrance.classList.add('entering');
  closeDoors = setTimeout(() => entrance.classList.remove('entering'), 900);
});

const windowButton = document.querySelector('#knock');
const redHatch = document.querySelector('#red-hatch');
const secret = document.querySelector('#secret');
const portrait = secret.querySelector('.hatch img');
const excuses = [
  'Shhh! That was a quality check.',
  'One bite per shift. Nobody said how big.',
  'The bun came like that. Ask Finn.',
];
let visits = 0;
function openPorthole(button, { image, alt, name, line, reply }) {
  button.classList.add('found');
  secret.classList.toggle('guest', button === redHatch);
  portrait.src = image;
  portrait.alt = alt;
  secret.querySelector('#secret-name').textContent = name;
  secret.querySelector('#excuse').textContent = line;
  secret.querySelector('#promise').textContent = reply;
  secret.showModal();
}
function greetThomas() {
  openPorthole(windowButton, {
    image: 'assets/thomas.webp',
    alt: 'Purple sea sponge with a half-eaten burger',
    name: 'Sponge Thomas',
    line: excuses[visits++ % excuses.length],
    reply: 'Your secret’s safe!',
  });
  splash(230, 720, 0.16, 0.12);
  splash(550, 1300, 0.19, 0.24);
}
redHatch.addEventListener('click', () => {
  openPorthole(redHatch, {
    image: 'assets/guest.webp',
    alt: 'A deadpan diner with one glowing blue anime eye',
    name: 'Solo Dining',
    line: 'I said “Arise.” Only the dough listened.',
    reply: 'Let him cook!',
  });
  splash(145, 65, 0.42);
});
windowButton.addEventListener('click', greetThomas);
document.querySelector('#award').addEventListener('click', greetThomas);
secret.querySelector('.close').addEventListener('click', () => secret.close());
secret.querySelector('#promise').addEventListener('click', () => secret.close());
window.addEventListener('hashchange', () => secret.close());

const music = document.querySelector('#music');
const play = document.querySelector('#play');
const song = document.querySelector('#song');
const track = document.querySelector('#track');
const volume = document.querySelector('#volume');

function setVolume() {
  song.volume = Number(volume.value) / 100;
}
function showPlayback() {
  const playing = !song.paused;
  music.title = playing ? 'Pause Reef Radio' : 'Play Reef Radio';
  music.querySelector('span').textContent = music.title;
  play.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
  for (const control of [play, music]) control.setAttribute('aria-pressed', String(playing));
  document.querySelector('.radio').classList.toggle('playing', playing);
}
async function toggleMusic() {
  if (!song.paused) return song.pause();
  try {
    track.textContent = 'Tidepool Swing';
    await song.play();
  } catch (error) {
    if (error.name !== 'AbortError') {
      showPlayback();
      track.textContent = 'Radio offline';
      music.title = 'Radio offline · Retry';
      music.querySelector('span').textContent = music.title;
    }
  }
}
setVolume();
volume.addEventListener('input', setVolume);
for (const control of [music, play]) control.addEventListener('click', toggleMusic);
song.addEventListener('play', showPlayback);
song.addEventListener('pause', showPlayback);

// Leave the manager quiet during edits, with no hidden player running.
window.addEventListener('hashchange', () => {
  if (location.hash === '#manage') song.pause();
});
