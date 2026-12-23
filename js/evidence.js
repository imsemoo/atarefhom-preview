const files = [...document.querySelectorAll('.investigation')];
const tabs = [...document.querySelectorAll('.file-tab')];
const notebook = document.querySelector('#notes');
const stages = [...document.querySelectorAll('.workbench section'), notebook];
const finished = new Set(history.state?.finished || []);

function showEvidence(moveFocus) {
  const active = stages.find(stage => '#' + stage.id === location.hash) || stages[0];
  const file = active.closest('.investigation');
  const index = files.indexOf(file);
  if (active.id.endsWith('-result')) finished.add(index);
  stages.forEach(stage => stage.hidden = stage !== active);
  files.forEach((item, i) => {
    item.hidden = item !== file;
    const tab = tabs[i];
    if (i === index) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
    tab.classList.toggle('finished', finished.has(i));
    tab.setAttribute('aria-label', tab.textContent + (finished.has(i) ? ' مكتمل' : ''));
    const entry = notebook.querySelectorAll('a')[i];
    entry.href = tab.hash + (finished.has(i) ? '-result' : '');
    if (finished.has(i)) entry.querySelector('span').textContent = item.querySelector('[id$="-result"] h2').textContent;
  });
  history.replaceState({ finished:[...finished] }, '');
  notebook.querySelector('p').textContent = 'اكتملت ' + finished.size + ' من 3 تحقيقات';
  if (file) focusDetail(file);
  if (moveFocus) {
    active.focus({ preventScroll:true });
    window.scrollTo({ top:0, behavior:'instant' });
  }
}

// Map the selected point through the contain fit before enlarging it.
function focusDetail(file) {
  const marker = file.querySelector('section:not([hidden]) details[open] summary');
  const image = file.querySelector('img');
  file.querySelectorAll('.extract span').forEach(part => {
    part.classList.toggle('highlight', part.textContent === marker?.textContent);
  });
  if (!marker || !Number(marker.dataset.x) || !image.naturalWidth) {
    image.style.transform = '';
    return;
  }
  const scale = Math.min(image.clientWidth / image.naturalWidth, image.clientHeight / image.naturalHeight);
  const offset = (percent, size, box) => {
    const limit = Math.max(0, (size * scale - box / 3) / 2);
    return Math.min(limit, Math.max(-limit, (50 - percent) / 100 * size * scale));
  };
  const x = offset(marker.dataset.x, image.naturalWidth, image.clientWidth);
  const y = offset(marker.dataset.y, image.naturalHeight, image.clientHeight);
  image.style.transform = 'scale(3) translate(' + x + 'px,' + y + 'px)';
}

files.forEach(file => {
  const figure = file.querySelector('figure');
  const trigger = figure.querySelector('.artifact');
  const image = trigger.querySelector('img');
  image.addEventListener('load', () => focusDetail(file));
  new ResizeObserver(() => focusDetail(file)).observe(trigger);
  trigger.addEventListener('click', event => {
    if (!window.PhotoSwipe || !image.naturalWidth || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    openReader(figure, trigger, [figure]);
  });
  file.querySelectorAll('details').forEach(note => note.addEventListener('toggle', () => {
    if (note.open) {
      file.querySelectorAll('details[open]').forEach(other => {
        if (other !== note) other.open = false;
      });
      if (matchMedia('(max-width:760px)').matches) {
        figure.scrollIntoView({ block:'start' });
      }
    }
    focusDetail(file);
  }));
});

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
  if (!stages.some(stage => '#' + stage.id === link.hash)) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  showEvidence(true);
});
window.addEventListener('popstate', () => showEvidence(true));
showEvidence(false);
