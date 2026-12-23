const folios = [...document.querySelectorAll('.folio')];
const strip = document.querySelector('.folio-strip');
const tabs = [...strip.querySelectorAll('a')];
const controls = document.querySelector('.shelf-controls');
const fields = [...controls.querySelectorAll('button')];
const search = controls.querySelector('input');
const empty = document.querySelector('.empty-shelf');
const navigation = document.querySelector('.desk-controls');
const count = document.querySelector('#shelf output');
let selection = folios;
let current;

function normalize(text) {
  return text.replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')
    .replace(/[ـ\u064b-\u065f]/g,'').trim().toLowerCase();
}

function selectFolio(folio, move = false) {
  current = folio;
  folios.forEach((entry, i) => {
    entry.hidden = entry !== current;
    if (entry === current) tabs[i].setAttribute('aria-current', 'true');
    else {
      tabs[i].removeAttribute('aria-current');
      entry.querySelectorAll('details[open]').forEach(note => note.open = false);
    }
  });
  navigation.hidden = selection.length < 2;
  navigation.firstElementChild.disabled = current === selection[0];
  navigation.lastElementChild.disabled = current === selection.at(-1);
  if (!current) return;
  const tab = tabs[folios.indexOf(current)];
  strip.scrollLeft += tab.getBoundingClientRect().left - strip.getBoundingClientRect().left
    + (tab.offsetWidth - strip.clientWidth) / 2;
  if (move) {
    current.focus({ preventScroll:true });
    current.scrollIntoView({ block:'start' });
  }
}

function filterShelf(field) {
  fields.forEach(button => button.setAttribute('aria-pressed', button === field));
  const words = normalize(search.value).split(/\s+/);
  selection = folios.filter((folio, i) => {
    const match = (field === fields[0] || field.textContent === folio.dataset.field)
      && words.every(word => normalize(folio.textContent).includes(word));
    tabs[i].hidden = !match;
    return match;
  });
  const total = selection.length;
  count.textContent = total === folios.length ? '9 أوراق من 5 كتب' : total === 1 ? 'ورقة واحدة' : total === 2 ? 'ورقتان' : total + ' أوراق';
  empty.hidden = !!total;
  selectFolio(selection.includes(current) ? current : selection[0]);
  if (location.hash !== '#shelf') history.replaceState(null, '', '#shelf');
}

function visit(folio) {
  if (!folio) return;
  if (!selection.includes(folio)) {
    search.value = '';
    filterShelf(fields[0]);
  }
  if (location.hash !== '#' + folio.id) history.pushState(null, '', '#' + folio.id);
  selectFolio(folio, true);
}

function magnify(folio, detail) {
  const img = folio.querySelector('.scan img');
  const scale = Math.min(img.clientWidth / folio.dataset.width, img.clientHeight / folio.dataset.height);
  const x = (50 - Number(detail.dataset.x)) * folio.dataset.width * scale / 100;
  const y = (50 - Number(detail.dataset.y)) * folio.dataset.height * scale / 100;
  img.style.transform = 'scale(2.6) translate(' + x + 'px,' + y + 'px)';
}

for (const folio of folios) {
  const scan = folio.querySelector('.scan');
  const notes = [...folio.querySelectorAll('details')];
  const image = scan.querySelector('img');
  const caption = document.createElement('p');
  caption.className = 'detail-caption';
  caption.setAttribute('aria-hidden', 'true');
  scan.after(caption);
  folio.querySelector('.scan-actions').hidden = false;
  function reset() {
    notes.forEach(note => note.open = false);
    image.style.transform = '';
  }
  notes.forEach(note => note.addEventListener('toggle', () => {
    if (!note.open) {
      if (!notes.some(item => item.open)) {
        image.style.transform = '';
        caption.textContent = '';
      }
      return;
    }
    notes.forEach(item => { if (item !== note) item.open = false; });
    caption.textContent = note.querySelector('p').textContent;
    magnify(folio, note);
    if (matchMedia('(max-width:760px)').matches) scan.scrollIntoView({ block:'start' });
  }));
  new ResizeObserver(() => {
    const active = notes.find(note => note.open);
    if (active && !folio.hidden) magnify(folio, active);
  }).observe(scan);
  folio.querySelector('[data-fit]').addEventListener('click', reset);
  for (const trigger of [scan, folio.querySelector('[data-full]')]) {
    trigger.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || !window.PhotoSwipe) return;
      event.preventDefault();
      openReader(folio, trigger, selection, visit);
    });
  }
}

fields.forEach(field => field.addEventListener('click', () => filterShelf(field)));
search.addEventListener('input', () => filterShelf(controls.querySelector('[aria-pressed=true]')));
search.addEventListener('keydown', event => {
  if (event.key === 'Enter') visit(selection[0]);
});
empty.querySelector('button').addEventListener('click', () => {
  search.value = '';
  filterShelf(fields[0]);
  search.focus();
});
navigation.querySelectorAll('button').forEach(button => button.addEventListener('click', () =>
  visit(selection[selection.indexOf(current) + Number(button.dataset.step)])));
document.querySelectorAll('a[href^="#"]').forEach(link => {
  const target = document.getElementById(link.hash.slice(1));
  if (!folios.includes(target)) return;
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    visit(target);
  });
});
function restoreFolio() {
  const target = folios.find(folio => '#' + folio.id === location.hash);
  if (target) visit(target);
}
controls.hidden = false;
selectFolio(folios[0]);
restoreFolio();
window.addEventListener('hashchange', restoreFolio);
