const hero = document.querySelector('h1');
const remix = document.querySelector('#remix');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const pan = document.querySelector('.pan');
const egg = pan.querySelector('.egg');
const eyes = document.querySelector('#eyes');
const words = [...document.querySelectorAll('.word')];
const colors = words.map(word => word.style.getPropertyValue('--ink'));
const letters = [];
let mix = 0;

for (const word of words) {
  const weight = Number(word.style.getPropertyValue('--w'));
  const chars = Array.from(word.textContent, char => {
    const span = document.createElement('span');
    span.textContent = char;
    letters.push({ span, weight, x: 0, y: 0 });
    return span;
  });
  word.replaceChildren(...chars);
}

// Keep each line stable as individual letters grow heavier under the pointer.
function measure() {
  for (const { span } of letters) span.style.width = '';
  const widths = letters.map(({ span }) => span.getBoundingClientRect().width);
  letters.forEach(({ span }, i) => span.style.width = widths[i] + 'px');
  const rect = hero.getBoundingClientRect();
  for (const letter of letters) {
    const box = letter.span.getBoundingClientRect();
    letter.x = box.left + box.width / 2 - rect.left;
    letter.y = box.top + box.height / 2 - rect.top;
  }
}
new ResizeObserver(measure).observe(hero);
document.fonts.ready.then(measure);

function animate(el, frames, duration, delay = 0, easing = 'cubic-bezier(.22,.7,.34,1)') {
  if (!motion.matches) return;
  el.getAnimations().forEach(animation => animation.cancel());
  el.animate(frames, { duration, delay, easing });
}
function wave() {
  letters.forEach(({ span }, i) => animate(span,
    [{ translate: '0 0' }, { translate: '0 -.15em', rotate: i % 2 ? '7deg' : '-7deg' }, { translate: '0 0' }],
    480, i * 22));
  animate(pan, [
    { rotate: '0deg' }, { rotate: '-11deg', offset: .18 },
    { rotate: '13deg', offset: .32 }, { rotate: '-5deg', offset: .8 }, { rotate: '0deg' }
  ], 760, 0, 'ease-in-out');
  // Give the egg a parabolic arc while it turns at a constant speed.
  animate(egg, Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    return { transform: `translateY(${-4 * 34 * t * (1 - t)}px) rotate(${360 * t}deg)` };
  }), 460, 160, 'linear');
  animate(document.querySelector('.star'), [{ rotate: '0deg' }, { rotate: '180deg' }], 850);
  animate(document.querySelector('.arrow'), [{ translate: '0 0' }, { translate: '.13em .15em' }, { translate: '0 0' }], 520, 440);
}
function shuffle() {
  mix = (mix + 1) % colors.length;
  words.forEach((word, i) => word.style.color = colors[(i + mix) % colors.length]);
  pan.style.color = mix ? colors[(mix + 1) % colors.length] : '';
  wave();
  animate(remix.querySelector('svg'), [{ rotate: '0deg' }, { rotate: '360deg' }], 520);
}
remix.hidden = false;
remix.addEventListener('click', shuffle);
hero.addEventListener('click', shuffle);
document.fonts.ready.then(wave);

let frame = 0;
hero.addEventListener('pointermove', event => {
  if (!motion.matches) return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    const rect = hero.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const face = egg.getBoundingClientRect();
    eyes.setAttribute('transform', `translate(${2.4 * Math.tanh((event.clientX - face.x - face.width / 2) / 100)},${2.4 * Math.tanh((event.clientY - face.y - face.height / 2) / 100)})`);
    for (const { span, weight, x: cx, y: cy } of letters) {
      const t = Math.max(0, 1 - Math.hypot(x - cx, y - cy) / (rect.width * .22));
      span.style.fontWeight = String(weight + ((weight > 630 ? 300 : 800) - weight) * t);
      span.style.transform = `translateY(${-.08 * t}em) rotate(${(x > cx ? 7 : -7) * t}deg)`;
    }
  });
});
hero.addEventListener('pointerleave', () => {
  cancelAnimationFrame(frame);
  eyes.removeAttribute('transform');
  for (const { span } of letters) {
    span.style.fontWeight = '';
    span.style.transform = '';
  }
});

function position(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  return Math.min(1, Math.max(0, (event.clientX - rect.x) / rect.width));
}
const meter = document.querySelector('.usage span');
document.querySelector('.dock .art').addEventListener('pointermove', event => {
  const percent = Math.round(100 * position(event));
  meter.style.setProperty('--level', (10 + percent * .8) + '%');
  meter.textContent = percent + '%';
});

const flip = document.querySelector('.gif button');
let page = 0;
function flipbook() {
  page = (page + 1) % colors.length;
  flip.querySelector('.frames').style.background = colors[page];
  animate(flip.querySelector('.frames'), [
    { transform: 'rotate(9deg)' }, { transform: 'rotate(-16deg) scale(1.12)' }, { transform: 'rotate(9deg)' }
  ], 620);
  animate(flip.querySelector('.face i'), [{ scale: '1' }, { scale: '1 .06' }, { scale: '1' }], 360, 80);
}
flip.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') flipbook(); });
flip.addEventListener('click', flipbook);

const midi = document.querySelector('.midi button');
const keys = [...midi.querySelectorAll('i')];
function light(i) {
  const key = keys[i];
  key.style.setProperty('--color', colors[(i + mix) % colors.length]);
  key.classList.add('lit');
  clearTimeout(key.timer);
  key.timer = setTimeout(() => key.classList.remove('lit'), 380);
}
midi.addEventListener('pointermove', event => light(Math.max(0, Math.min(6, Math.floor((position(event) - .15) * 10)))));
midi.addEventListener('click', () => keys.forEach((_, i) => setTimeout(() => light(i), motion.matches ? i * 70 : 0)));
