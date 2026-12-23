const reading = document.querySelector('.reading-body');
const sizeToggle = document.querySelector('.reading-bar button');
const progress = document.querySelector('.reading-bar progress');
const chapters = [...document.querySelectorAll('.reading-bar a')];
const sections = chapters.map(link => document.querySelector(link.hash));
const previous = document.referrer && new URL(document.referrer);
if (previous && previous.origin === location.origin && previous.pathname === new URL('people.html', location.href).pathname) {
  document.querySelector('[data-directory]').href = 'people.html' + previous.search + '#results';
}

function updateReading() {
  const bounds = reading.getBoundingClientRect();
  progress.value = (innerHeight - bounds.top) / bounds.height * 100;
  const current = sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .33);
  chapters.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

sizeToggle.hidden = progress.hidden = false;
sizeToggle.addEventListener('click', () => {
  const anchor = [...reading.querySelectorAll('p,h2,figure,details')].find(element => element.getBoundingClientRect().bottom > 100);
  const before = anchor?.getBoundingClientRect().top;
  const large = reading.classList.toggle('large-type');
  sizeToggle.setAttribute('aria-pressed', large);
  sizeToggle.textContent = large ? 'تصغير الخط' : 'تكبير الخط';
  if (anchor) window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
  updateReading();
});
window.addEventListener('scroll', updateReading, { passive:true });
new ResizeObserver(updateReading).observe(reading);

const archiveLink = document.querySelector('.archive-print > a');
if (archiveLink && window.PhotoSwipe) {
  archiveLink.addEventListener('click', event => {
    const image = archiveLink.querySelector('img');
    if (!image.naturalWidth || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const viewer = new PhotoSwipe({
      dataSource: [{ src: image.src, width: image.naturalWidth, height: image.naturalHeight, alt: image.alt }],
      closeTitle: 'إغلاق الصورة',
      zoomTitle: 'تغيير التكبير',
      errorMsg: 'تعذر عرض الصورة',
      maxZoomLevel: 4,
      secondaryZoomLevel: 2,
      showHideAnimationType: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'fade'
    });
    viewer.init();
  });
}
