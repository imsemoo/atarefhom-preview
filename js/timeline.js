const eras = [...document.querySelectorAll('.era')];
const stories = [...document.querySelectorAll('.year-story')];
const rail = [...document.querySelectorAll('.era-rail a')];
const stage = document.querySelector('.stage');
const compare = document.querySelector('#compare');
const choices = [...compare.querySelectorAll('[data-person]')];
const statusLine = compare.querySelector('[role=status]');
const result = compare.querySelector('.result');
let current = 1;
let selected = [];

function showYear(index) {
  current = (index + eras.length) % eras.length;
  eras.forEach((era, i) => {
    era.hidden = stories[i].hidden = i !== current;
    if (i === current) rail[i].setAttribute('aria-current', 'true');
    else rail[i].removeAttribute('aria-current');
  });
  document.querySelector('.era-heading output').textContent = '0' + (current + 1) + ' / 06';
}

function navigate() {
  const target = document.getElementById(location.hash.slice(1));
  const index = stories.findIndex(story => story.contains(target));
  if (index >= 0) showYear(index);
  else if (eras.includes(target)) showYear(eras.indexOf(target));
  if (eras.includes(target)) {
    document.querySelector('.era-heading').scrollIntoView();
  } else if (target) {
    target.scrollIntoView();
    if (target.hasAttribute('tabindex')) target.focus({ preventScroll:true });
  }
}

function stepYear(direction) {
  const next = (current + direction + eras.length) % eras.length;
  location.hash = eras[next].id;
}

let touchStart;
stage.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive:true });
stage.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > Math.max(60, Math.abs(dy) * 2)) stepYear(Math.sign(dx));
});
document.querySelector('.era-rail').addEventListener('keydown', event => {
  if (event.altKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const direction = event.key === 'ArrowLeft' ? 1 : -1;
  rail[(current + direction + rail.length) % rail.length].focus({ preventScroll:true });
  stepYear(direction);
});

stage.querySelectorAll('[data-move]').forEach(button => {
  button.hidden = false;
  button.addEventListener('click', () => stepYear(Number(button.dataset.move)));
});

function updateComparison() {
  choices.forEach(button => button.setAttribute('aria-pressed', selected.includes(button)));
  result.hidden = selected.length !== 2;
  if (result.hidden) {
    statusLine.textContent = selected.length ? 'اختر من تقارن مع ' + selected[0].textContent : 'اختر أول شخصية';
    return;
  }
  const start = Math.max(...selected.map(person => Number(person.dataset.start)));
  const end = Math.min(...selected.map(person => Number(person.dataset.end) || new Date().getFullYear()));
  const names = selected.map(person => person.textContent).join(' و');
  const answer = start <= end ? 'عاشا في زمن واحد' : 'لم يتعاصرا';
  statusLine.textContent = names + '   ' + answer;
  result.querySelector('h3').textContent = answer;
  const pilgrimage = selected.some(person => person.dataset.person === 'musa');
  result.querySelector('p').textContent = pilgrimage
    ? names + (start <= end ? '   تشهد رحلة الحج عام 1324 على معاصرتهما' : '   نعرف زمن حج منسا موسى ولا نحسب منه عمره الكامل')
    : start <= end
    ? names + '   من ' + start + ' إلى ' + end + ' تقريبا'
    : names + '   بين نهاية الفترة الأولى وبداية الثانية نحو ' + (start - end) + ' عاما';
  result.querySelectorAll('a').forEach((link, i) => {
    link.href = '#' + selected[i].dataset.person;
    link.textContent = 'حكاية ' + selected[i].textContent;
  });
  result.scrollIntoView({ block:'nearest' });
}

choices.forEach(button => button.addEventListener('click', () => {
  if (selected.includes(button)) selected = selected.filter(item => item !== button);
  else selected = selected.length === 2 ? [button] : [...selected, button];
  updateComparison();
}));
compare.querySelector('[data-clear]').addEventListener('click', () => {
  selected = [];
  updateComparison();
  choices[0].focus();
});
compare.hidden = false;
showYear(current);
window.addEventListener('hashchange', navigate);
navigate();
