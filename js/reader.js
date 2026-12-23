function openReader(selected, trigger, copies, onReturn) {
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
    showHideAnimationType: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'fade',
    zoomAnimationDuration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220,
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
  let current = selected;
  reader.on('change', () => {
    current = copies[reader.currIndex];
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
    reader.zoomTo(target, reader.getViewportCenterPoint(), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180);
  });
  const story = trigger.closest('dialog[open]');
  story?.close();
  reader.on('destroy', () => {
    if (story && !story.open) story.showModal();
    if (onReturn && current !== selected) onReturn(current);
    else trigger.focus({ preventScroll: true });
  });
  reader.init();
}
