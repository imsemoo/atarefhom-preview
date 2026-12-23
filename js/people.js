const directorySearch = document.querySelector('.directory-search');
const filters = document.querySelector('#filters');
const filterForm = filters.querySelector('form');
const biographies = [...document.querySelectorAll('.biography')];
const criteria = document.querySelector('.criteria');
const facets = ['field', 'place', 'era'];
const heading = document.querySelector('#results-heading');
const query = directorySearch.elements.q;
const hints = document.querySelector('.story-hints');
const quickMatches = document.querySelector('.quick-matches');
const filterOptions = [...filterForm.querySelectorAll('input[type=radio]')];
for (const option of filterOptions) option.parentElement.append(document.createElement('small'));

function searchText(text) {
  return normalizeArabic(text).toLowerCase().replace(/عبد\s+/g, 'عبد');
}

const topics = new Map(biographies.map(row => [
  row, searchText([row.querySelector('strong').textContent, row.dataset.field, row.dataset.place,
    row.dataset.topics, row.dataset.era, row.querySelector('.biography-question').firstChild.textContent].join(' '))
]));
let lastPick;

function matchingStories(option) {
  const words = searchText(query.value).split(' ');
  return biographies.filter(row =>
    facets.every(key => {
      const value = option?.name === key ? option.value : filterForm.elements[key].value;
      return !value || row.dataset[key] === value;
    })
    && words.every(word => topics.get(row).includes(word))
  );
}

function countLabel(count) {
  return count + (count >= 3 && count <= 10 ? ' شخصيات' : ' شخصية');
}

function showSuggestions(matches) {
  hints.hidden = !!query.value.trim();
  quickMatches.hidden = !hints.hidden;
  if (quickMatches.hidden) return;
  quickMatches.querySelector('output').textContent = matches.length
    ? countLabel(matches.length) : 'لا توجد نتائج جرب كلمة أخرى أو غير الفلاتر';
  const list = quickMatches.querySelector('div');
  list.replaceChildren();
  for (const row of matches.slice(0, 3)) {
    const button = document.createElement('button');
    button.dataset.open = row.dataset.open;
    const photo = row.querySelector('img').cloneNode();
    photo.removeAttribute('class');
    button.append(photo, row.querySelector('strong').textContent);
    list.append(button);
  }
}

function updateResults() {
  const matches = matchingStories();
  showSuggestions(matches);
  biographies.forEach(row => row.hidden = !matches.includes(row));
  const selected = [query, ...facets.map(key => filterForm.elements[key])].filter(control => control.value.trim());
  heading.textContent = selected.length ? 'نتائج البحث' : 'كل السير';
  criteria.hidden = !selected.length;
  criteria.querySelector('span').replaceChildren(...selected.map(control => {
    const button = document.createElement('button');
    button.textContent = control.value.trim() + ' ×';
    button.setAttribute('aria-label', 'إزالة ' + control.value.trim());
    button.onclick = () => {
      if (control === query) query.value = '';
      else control[0].checked = true;
      saveSearch(true);
    };
    return button;
  }));
  document.querySelector('.directory output').textContent = countLabel(matches.length);
  document.querySelector('.no-matches').hidden = !!matches.length;
  document.querySelectorAll('[data-surprise]').forEach(button => button.disabled = !matches.length);
}

function saveSearch(submit) {
  const url = new URL(location.href);
  for (const form of [directorySearch, filterForm]) {
    for (const [key, value] of new FormData(form)) {
      if (value.trim()) url.searchParams.set(key, value.trim());
      else url.searchParams.delete(key);
    }
  }
  if (url.href !== location.href) history.replaceState(null, '', url);
  updateResults();
  if (submit) {
    heading.focus({ preventScroll: true });
    document.querySelector('#results').scrollIntoView();
  }
}

function restoreFilters() {
  const params = new URLSearchParams(location.search);
  for (const key of facets) {
    filterForm.elements[key][0].checked = true;
    filterForm.elements[key].value = params.get(key) || '';
  }
}

function restoreDirectory() {
  directorySearch.elements.q.value = new URLSearchParams(location.search).get('q') || '';
  restoreFilters();
  updateResults();
}

function previewCount() {
  const count = matchingStories().length;
  filters.querySelector('output').textContent = countLabel(count);
  const apply = filters.querySelector('[value=apply]');
  apply.disabled = !count;
  apply.textContent = count ? 'اعرض النتائج ' + count : 'لا توجد نتائج';
  for (const option of filterOptions) {
    const total = matchingStories(option).length;
    option.nextElementSibling.textContent = total;
    option.parentElement.classList.toggle('empty', !total);
  }
}

hints.addEventListener('click', event => {
  if (!event.target.matches('button')) return;
  query.value = event.target.textContent;
  saveSearch(false);
  query.focus();
});
directorySearch.addEventListener('input', () => saveSearch(false));
directorySearch.addEventListener('submit', event => {
  event.preventDefault();
  saveSearch(true);
});
document.querySelectorAll('[data-open="filters"]').forEach(button => button.addEventListener('click', () => {
  filters.returnValue = '';
  previewCount();
}));
filterForm.addEventListener('change', previewCount);
filterForm.addEventListener('reset', () => queueMicrotask(previewCount));
filters.addEventListener('close', () => {
  if (filters.returnValue === 'apply') saveSearch(true);
  else restoreFilters();
});
document.querySelector('[data-clear]').addEventListener('click', () => {
  filterForm.reset();
  directorySearch.reset();
  saveSearch(true);
});
document.querySelectorAll('[data-surprise]').forEach(button => button.addEventListener('click', () => {
  const matches = matchingStories();
  const choices = matches.filter(row => matches.length === 1 || row !== lastPick);
  lastPick = choices[Math.floor(Math.random() * choices.length)];
  lastPick?.click();
}));
window.addEventListener('popstate', restoreDirectory);
restoreDirectory();
