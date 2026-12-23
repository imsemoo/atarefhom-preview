const atlas = document.querySelector('.atlas');
const pins = [...atlas.querySelectorAll('.pin')];
const places = [...atlas.querySelectorAll('.place')];
const readings = [...document.querySelectorAll('.city-reading')];
const directory = document.querySelector('#directory');
const entries = [...directory.querySelectorAll('a')];
const travel = atlas.querySelector('.travel');
const announcement = document.createElement('span');
announcement.className = 'sr-only';
announcement.setAttribute('role', 'status');
atlas.append(announcement);
let active = 0;

function showCity(moveFocus) {
  const target = document.getElementById(location.hash.slice(1));
  const story = readings.indexOf(target);
  const index = story >= 0 ? story : places.indexOf(target);
  if (index >= 0) active = index;
  else if (!location.hash) active = 0;

  places.forEach((place, i) => {
    place.hidden = i !== active;
    readings[i].hidden = i !== story;
    for (const item of [pins[i], entries[i]]) {
      if (i === active) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    }
  });
  const next = places[active].querySelector('.next-place');
  travel.hidden = false;
  travel.querySelector('a').href = next.hash;
  travel.querySelector('span').textContent = next.firstChild.textContent;
  const name = places[active].getAttribute('aria-label');
  document.title = name + ' | حكايات المدن | أتعرفهم';
  announcement.textContent = name + ' ' + places[active].querySelector('.place-person').textContent;

  if (!moveFocus) return;
  if (story >= 0 || target === directory) {
    target.focus({ preventScroll:true });
    target.scrollIntoView({ block:'start' });
  } else {
    pins[active].focus({ preventScroll:true });
    window.scrollTo({ top:0, behavior:'instant' });
  }
}

function navigateCity(hash) {
  if (location.hash !== hash) history.pushState(null, '', hash);
  showCity(true);
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  navigateCity(link.hash);
});

// Arrow keys follow geographical order instead of the editorial route.
const westToEast = [...pins].sort((a,b) => a.offsetLeft - b.offsetLeft);
atlas.querySelector('.coast').addEventListener('keydown', event => {
  if (event.altKey || !['ArrowRight','ArrowLeft'].includes(event.key)) return;
  event.preventDefault();
  const index = westToEast.indexOf(event.target);
  const step = event.key === 'ArrowRight' ? 1 : -1;
  navigateCity(westToEast[(index + step + pins.length) % pins.length].hash);
});

window.addEventListener('popstate', () => showCity(true));
showCity(false);
if (location.hash) window.addEventListener('load', () => showCity(true), { once:true });
