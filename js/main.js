'use strict';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const phone = window.matchMedia('(max-width: 760px)');

function counter(current, total) {
  return [current + 1, total].map(value => String(value).padStart(2, '0')).join(' / ');
}

// Until internal pages ship, use the corresponding approved prototype.
document.querySelectorAll('a[data-phone]').forEach(link => {
  const desktop = link.href;
  const mobile = desktop.replace(/node-id=[\d-]+/, 'node-id=' + link.dataset.phone);
  function selectPage() {
    link.href = phone.matches ? mobile : desktop;
  }
  selectPage();
  phone.addEventListener('change', selectPage);
});

// Swiping, thumbnail selection and the arrow controls share a single index.
function setupGallery(section) {
  const viewport = section.querySelector('.slide-window');
  const carousel = EmblaCarousel(viewport, { direction: 'rtl', loop: true, duration: 21 });
  const picks = section.querySelectorAll('[data-pick]');
  const marks = section.querySelectorAll('.progress i');
  const slides = carousel.slideNodes();

  function update() {
    const current = carousel.selectedScrollSnap();
    const moveFocus = slides.some((slide, index) => index !== current && slide.contains(document.activeElement));
    slides.forEach((slide, index) => {
      slide.inert = current !== index;
      slide.classList.toggle('is-active', current === index);
    });
    if (moveFocus) slides[current].querySelector('.action').focus({preventScroll: true});
    picks.forEach((button, index) => button.setAttribute('aria-pressed', index === current));
    marks.forEach((mark, index) => mark.classList.toggle('active', index === current));
    section.querySelector('output').textContent = counter(current, slides.length);
    if (picks.length && phone.matches) {
      const row = picks[current].parentElement;
      const center = picks[current].offsetLeft - row.offsetLeft + (picks[current].offsetWidth - row.clientWidth) / 2;
      row.scrollTo({left: center, behavior: reduceMotion.matches ? 'instant' : 'smooth'});
    }
  }

  section.addEventListener('click', event => {
    const button = event.target.closest('[data-step],[data-pick]');
    if (!button) return;
    const target = button.dataset.pick ?? carousel.selectedScrollSnap() + Number(button.dataset.step);
    carousel.scrollTo(Number(target), reduceMotion.matches);
  });
  section.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') carousel.scrollNext(reduceMotion.matches);
    else carousel.scrollPrev(reduceMotion.matches);
    if (event.target.matches('[data-pick]')) picks[carousel.selectedScrollSnap()].focus({preventScroll:true});
  });
  carousel.on('select', update).on('reInit', update);
  update();
}

if (window.EmblaCarousel) document.querySelectorAll('[data-carousel]').forEach(setupGallery);

// Nested panels such as a manuscript and its details move independently.
function childrenOf(group, selector) {
  return Array.from(group.querySelectorAll(selector)).filter(node =>
    node.parentElement.closest('[data-switch]') === group
  );
}

function showPanel(group, index) {
  const panels = childrenOf(group, '[data-panel]');
  if (group.closest('#books')) closeMoon();
  if (group.id === 'timeline') {
    const previous = group.querySelector('.station:not([hidden]) .dial');
    group.style.setProperty('--previous-angle', previous.style.getPropertyValue('--angle'));
  }
  const focusMoved = panels.some(panel => panel.contains(document.activeElement));
  const controls = childrenOf(group, '[data-pick]');
  panels.forEach(panel => panel.hidden = Number(panel.dataset.panel) !== index);
  controls.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.pick) === index));
  const output = group.querySelector('output');
  if (output) output.textContent = counter(index, controls.length);
  const active = panels.find(panel => !panel.hidden);
  if (active && phone.matches && focusMoved && group.matches('.case, .quiz, .school')) {
    group.scrollIntoView({block: 'start', behavior: reduceMotion.matches ? 'instant' : 'smooth'});
  }
  if (focusMoved && active) {
    active.tabIndex = -1;
    active.focus({preventScroll:true});
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-pick],[data-step],[data-show]');
  const group = button?.closest('[data-switch]');
  if (!group) return;
  let index = Number(button.dataset.show ?? button.dataset.pick);
  if (button.hasAttribute('data-step')) {
    const current = Number(group.querySelector('[data-pick][aria-pressed=true]').dataset.pick);
    index = (current + Number(button.dataset.step) + 4) % 4;
  }
  if (button.matches('.replay')) {
    group.querySelectorAll('.question').forEach(resetQuestion);
  }
  showPanel(group, index);
});

document.querySelectorAll('.comparison').forEach(comparison => {
  const summaries = comparison.nextElementSibling.children;
  comparison.addEventListener('click', event => {
    const selected = event.target.closest('[data-side]');
    if (!selected) return;
    const side = Number(selected.dataset.side);
    const next = summaries[side].hidden ? side : 0;
    Array.from(summaries).forEach((item, index) => item.hidden = index !== next);
    comparison.querySelectorAll('[data-side]').forEach(button => {
      const expanded = Number(button.dataset.side) === next;
      button.setAttribute('aria-expanded', expanded);
      button.querySelector('u').textContent = expanded ? 'العودة للمقارنة' : 'اكتشف الحكاية';
    });
  });
});

// Quiz attempts and hints
function resetQuestion(question) {
  question.hidden = false;
  question.nextElementSibling.hidden = true;
  const feedback = question.querySelector('[role=status]');
  feedback.textContent = feedback.dataset.default;
  const detail = question.querySelector('[data-magnify]');
  detail.setAttribute('aria-pressed', 'false');
  detail.setAttribute('aria-label', 'تكبير تفصيلة من الصورة');
  question.querySelector('[data-hint]').textContent = 'أعطني تلميحا';
  question.querySelectorAll('.retry').forEach(button => button.classList.remove('retry'));
}

document.querySelectorAll('.quiz .question').forEach(question => {
  const solution = question.nextElementSibling;
  const feedback = question.querySelector('[role=status]');
  const hint = question.querySelector('[data-hint]');
  question.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-magnify')) {
      const zoomed = button.getAttribute('aria-pressed') === 'true';
      button.setAttribute('aria-pressed', String(!zoomed));
      button.setAttribute('aria-label', zoomed ? 'تكبير تفصيلة من الصورة' : 'تصغير الصورة');
      return;
    }
    question.querySelectorAll('.retry').forEach(item => item.classList.remove('retry'));
    if (button === hint) {
      const visible = feedback.textContent === hint.dataset.hint;
      hint.textContent = visible ? 'أعطني تلميحا' : 'إخفاء التلميح';
      feedback.textContent = visible ? feedback.dataset.default : hint.dataset.hint;
    } else if (button.dataset.retry) {
      button.classList.add('retry');
      feedback.textContent = button.dataset.retry;
      hint.textContent = 'أعطني تلميحا';
    } else {
      solution.querySelector('strong').textContent = button.hasAttribute('data-correct') ? 'إجابة صحيحة' : 'اكتشفت الحكاية';
      question.hidden = true;
      solution.hidden = false;
      solution.tabIndex = -1;
      solution.focus({preventScroll:true});
    }
  });
  solution.querySelector('[data-return]').addEventListener('click', () => {
    resetQuestion(question);
    question.querySelector('.answers button').focus({preventScroll:true});
  });
});

// Source inspection
document.querySelectorAll('.case').forEach(file => {
  const notes = file.querySelectorAll('[data-panel="1"] .case-copy > div');
  const lines = file.querySelectorAll('.document [data-line]');
  file.addEventListener('click', event => {
    const button = event.target.closest('[data-line],[data-show="0"]');
    if (!button) return;
    const selected = Number(button.dataset.line || 0);
    notes.forEach((note, index) => note.hidden = index !== selected);
    lines.forEach(line => line.setAttribute('aria-pressed', Number(line.dataset.line) === selected));
    if (button.closest('.case-copy') && button.hasAttribute('data-line')) {
      lines[Math.max(0, selected - 1)].focus({preventScroll:true});
    }
  });
});

// Local museum search and reading dialogs
document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-open]');
  if (trigger) {
    const dialog = document.getElementById(trigger.dataset.open);
    if (dialog.matches('.zoom-dialog') && window.PhotoSwipe) {
      openReader(dialog, trigger, [...document.querySelectorAll('.zoom-dialog')]);
      return;
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  const link = event.target.closest('dialog a[href^="#"]');
  if (link) {
    if (link.hasAttribute('data-result')) {
      showPanel(document.querySelector(link.hash), Number(link.dataset.result));
    }
    link.closest('dialog').close();
  }
  if (event.target.matches('dialog')) {
    const bounds = event.target.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) event.target.close();
  }
});

// Only the selected film can play. Keep the screen in place between choices.
// Keep native controls available if the local player bundle fails to load.
if (customElements.get('media-controller')) {
  document.querySelectorAll('.museum-player video').forEach(video => video.controls = false);
}

const stage = document.querySelector('.film-stage');
const moon = document.querySelector('#moon-film');
const moonToggle = document.querySelector('[data-moon]');

function closeMoon() {
  moon.querySelector('video').pause();
  moon.hidden = true;
  moon.previousElementSibling.hidden = false;
  moonToggle.setAttribute('aria-expanded', 'false');
}

function playInline(video) {
  document.querySelectorAll('video').forEach(other => {
    if (other !== video) other.pause();
  });
  video.hidden = false;
  video.focus({preventScroll:true});
  video.play().catch(() => video.focus({preventScroll:true}));
}

moonToggle?.addEventListener('click', () => {
  if (!moon.hidden) return closeMoon();
  moon.previousElementSibling.hidden = true;
  moon.hidden = false;
  moonToggle.setAttribute('aria-expanded', 'true');
  playInline(moon.querySelector('video'));
  if (phone.matches) moon.scrollIntoView({block:'center'});
});

document.querySelector('.cinema')?.addEventListener('click', event => {
  const button = event.target.closest('[data-select],[data-play]');
  if (!button) return;
  const film = button.dataset.select ? document.getElementById(button.dataset.select) : button.closest('.film');
  stage.querySelectorAll('.film').forEach(item => item.hidden = item !== film);
  document.querySelectorAll('.program button').forEach(item => {
    item.setAttribute('aria-pressed', item.dataset.select === film.id);
  });
  film.querySelector('[data-play]').hidden = true;
  playInline(film.querySelector('video'));
  const screen = film.querySelector('.screen');
  const bounds = screen.getBoundingClientRect();
  if (bounds.top < 0 || bounds.bottom > innerHeight) screen.scrollIntoView({block:'center'});
});

document.querySelectorAll('video').forEach(video => {
  video.addEventListener('play', () => {
    document.querySelectorAll('video').forEach(other => {
      if (other !== video) other.pause();
    });
  });
  video.addEventListener('ended', () => {
    if (video.closest('#moon-film')) return closeMoon();
    video.hidden = true;
    video.closest('.screen').querySelector('[data-play]').hidden = false;
  });
});

document.querySelectorAll('.film').forEach(dialog => {
  const video = dialog.querySelector('video');
  dialog.querySelector('.film-path').addEventListener('click', () => video.pause());
  const lines = dialog.querySelectorAll('details span');
  const caption = dialog.querySelector('.film-caption');
  if (!caption) return;

  function syncCaption() {
    const cue = Array.from(lines).reverse().find(line => Number(line.dataset.time) <= video.currentTime);
    const text = (cue || lines[0]).textContent;
    if (caption.textContent !== text) caption.textContent = text;
  }

  syncCaption();
  video.addEventListener('timeupdate', syncCaption);
  video.addEventListener('seeked', syncCaption);
});

function normalizeArabic(text) {
  return text.trim().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[\u0640\u064b-\u065f]/g, '').replace(/\s+/g, ' ');
}

const search = document.querySelector('#search');
// A search input normally consumes the first Escape to clear its value.
search.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || document.querySelector('.story-dialog[open]')) return;
  event.preventDefault();
  search.close();
});
const results = Array.from(search.querySelectorAll('nav > *')).map(item => {
  const story = item.dataset.open && document.getElementById(item.dataset.open);
  return {item, text: normalizeArabic(story?.textContent ?? item.textContent)};
});
search.querySelector('input').addEventListener('input', event => {
  const words = normalizeArabic(event.target.value).split(' ');
  let count = 0;
  results.forEach(({item, text}) => {
    item.hidden = !words.every(word => text.includes(word));
    if (!item.hidden) count++;
  });
  search.querySelector('[role=status]').textContent = count ? '' : 'لم نجد نتيجة جرب اسما أو مدينة أخرى';
});

// Keep the same point in view while changing magnification.
document.querySelectorAll('.viewer').forEach(viewer => {
  const scan = viewer.querySelector('img');
  const range = viewer.parentElement.querySelector('input');
  range.addEventListener('input', () => {
    const x = (viewer.scrollLeft + viewer.clientWidth / 2) / scan.offsetWidth;
    const y = (viewer.scrollTop + viewer.clientHeight / 2) / scan.offsetHeight;
    scan.style.width = range.value + '%';
    viewer.scrollLeft = scan.offsetWidth * x - viewer.clientWidth / 2;
    viewer.scrollTop = scan.offsetHeight * y - viewer.clientHeight / 2;
  });
  viewer.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse') viewer.setPointerCapture(event.pointerId);
  });
  viewer.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && viewer.hasPointerCapture(event.pointerId)) {
      viewer.scrollBy(-event.movementX, -event.movementY);
    }
  });
});

// Keep the selected museum search result when returning from the directory.
const resultIndex = new URLSearchParams(location.search).get('item');
const destination = document.getElementById(location.hash.slice(1));
if (resultIndex && destination?.matches('[data-switch]') &&
    childrenOf(destination, '[data-panel]').some(panel => panel.dataset.panel === resultIndex)) {
  showPanel(destination, Number(resultIndex));
}


// Show only the answered question so later clues stay hidden.
document.querySelectorAll('.solution-photo').forEach(link => {
  link.addEventListener('click', event => {
    const figure = link.closest('figure');
    if (!window.PhotoSwipe || !link.querySelector('img').naturalWidth || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    openReader(figure, link, [figure]);
  });
});

function openReader(selected, trigger, copies) {
  const reader = new PhotoSwipe({
    dataSource: copies.map(copy => ({
      src: copy.querySelector('img').src,
      alt: copy.querySelector('img').alt,
      width: Number(copy.dataset.width) || copy.querySelector('img').naturalWidth,
      height: Number(copy.dataset.height) || copy.querySelector('img').naturalHeight
    })),
    index: copies.indexOf(selected),
    mainClass: 'manuscript-reader',
    bgOpacity: 1,
    paddingFn: viewport => ({ top: 64, bottom: viewport.y <= 440 ? 58 : viewport.x < 620 ? 110 : 84, left: 12, right: 12 }),
    showHideAnimationType: reduceMotion.matches ? 'none' : 'fade',
    zoomAnimationDuration: reduceMotion.matches ? 0 : 220,
    maxZoomLevel: levels => Math.max(2, levels.fit * 5),
    wheelToZoom: true,
    loop: false,
    tapAction: 'toggle-controls',
    closeTitle: 'إغلاق',
    zoomTitle: 'تبديل التكبير',
    arrowPrevTitle: 'المخطوطة السابقة',
    arrowNextTitle: 'المخطوطة التالية',
    errorMsg: 'تعذر تحميل المخطوطة'
  });
  const tools = document.querySelector('#manuscript-tools').content.firstElementChild.cloneNode(true);
  const reset = tools.querySelector('[data-scale="fit"]');
  reader.on('afterInit', () => {
    reader.element.setAttribute('aria-label', copies.length === 1 ? 'فحص الصورة' : 'فحص المخطوطات');
    reader.element.append(tools);
  });
  reader.on('change', () => {
    const current = copies[reader.currIndex];
    tools.querySelector('strong').textContent = current.getAttribute('aria-label');
    if (copies.length === 1) tools.querySelector('a').textContent = 'مصدر الصورة';
    tools.querySelector('a').href = current.querySelector('a[target]').href;
  });
  reader.on('zoomPanUpdate', ({ slide }) => {
    if (slide !== reader.currSlide) return;
    const zoom = slide.currZoomLevel;
    reset.textContent = Math.round(100 * zoom / slide.zoomLevels.initial) + '%';
    tools.querySelector('[data-scale="out"]').disabled = zoom <= slide.zoomLevels.initial;
    tools.querySelector('[data-scale="in"]').disabled = zoom >= slide.zoomLevels.max;
  });
  tools.addEventListener('click', event => {
    const action = event.target.dataset.scale;
    if (!action) return;
    const slide = reader.currSlide;
    const fit = slide.zoomLevels.initial;
    const factor = action === 'in' ? 1.5 : 1 / 1.5;
    const target = action === 'fit' ? fit : Math.max(fit, slide.currZoomLevel * factor);
    reader.zoomTo(target, reader.getViewportCenterPoint(), reduceMotion.matches ? 0 : 180);
  });
  const story = trigger.closest('dialog[open]');
  story?.close();
  reader.on('destroy', () => {
    if (story && !story.open) story.showModal();
    trigger.focus({ preventScroll: true });
  });
  reader.init();
}
