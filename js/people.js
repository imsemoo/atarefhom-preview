const directorySearch = document.querySelector('.directory-search');
const filters = document.querySelector('#filters');
const filterForm = filters.querySelector('form');
const biographies = [...document.querySelectorAll('.biography')];
const criteria = document.querySelector('.criteria');
const facets = ['field', 'place', 'era'];
const heading = document.querySelector('#results-heading');
const topics = new Map(biographies.map(row => [
  row, normalizeArabic(row.textContent + ' ' + row.dataset.topics + ' ' + row.dataset.era).toLowerCase()
]));
let lastPick;

function matchingStories() {
  const words = normalizeArabic(directorySearch.elements.q.value).toLowerCase().split(' ');
  return biographies.filter(row =>
    facets.every(key => !filterForm.elements[key].value || row.dataset[key] === filterForm.elements[key].value)
    && words.every(word => topics.get(row).includes(word))
  );
}

function countLabel(count) {
  return count + (count >= 3 && count <= 10 ? ' شخصيات' : ' شخصية');
}

function updateResults() {
  const matches = matchingStories();
  biographies.forEach(row => row.hidden = !matches.includes(row));
  const selected = [directorySearch.elements.q.value.trim(), ...facets.map(key => filterForm.elements[key].value)].filter(Boolean);
  heading.textContent = selected.length ? 'نتائج البحث' : 'كل السير';
  criteria.hidden = !selected.length;
  criteria.querySelector('span').textContent = selected.join('　');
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
    filterForm.elements[key].value = '';
    filterForm.elements[key].value = params.get(key) || '';
  }
}

function restoreDirectory() {
  directorySearch.elements.q.value = new URLSearchParams(location.search).get('q') || '';
  restoreFilters();
  updateResults();
}

function previewCount() {
  filters.querySelector('output').textContent = countLabel(matchingStories().length);
}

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
