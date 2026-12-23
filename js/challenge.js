const game = document.querySelector('#game');
const screens = [...game.children];
const rounds = screens.filter(screen => screen.matches('.round'));
const answers = new Set(history.state?.visited || []);
const notebook = document.querySelector('#book header p');

function showScreen(focus) {
  const screen = screens.find(item => '#' + item.id === location.hash) || rounds[0];
  const question = rounds.find(item => item.id === screen.dataset.round);
  if (question && question.dataset.answer === screen.id) {
    answers.add(question.id);
    screen.querySelector('h1').textContent = history.state?.chosen
      ? 'أحسنت　 عرفت صاحب الحكاية' : 'هذا هو صاحب الحكاية';
  }

  for (const item of screens) item.hidden = item !== screen;
  for (const marker of game.querySelectorAll('.riddle nav a')) {
    marker.classList.toggle('completed', answers.has(marker.hash.slice(1)) && !marker.hasAttribute('aria-current'));
  }
  notebook.textContent = answers.size === rounds.length
    ? 'اكتملت الجولة　 اختر وجها لتقرأ حكايته'
    : 'اختر وجها لتقرأ حكايته';
  history.replaceState({ ...history.state, visited:[...answers] }, '');
  if (focus) {
    screen.tabIndex = -1;
    screen.focus({ preventScroll:true });
    window.scrollTo({ top:0, behavior:'instant' });
  }
}

game.querySelectorAll('details').forEach(hint => {
  const toggle = hint.querySelector('summary');
  hint.addEventListener('toggle', () => {
    toggle.textContent = hint.open ? 'أخف التلميح' : 'أعطني تلميحا';
    if (hint.open) hint.scrollIntoView({ block:'nearest' });
  });
});

document.querySelector('.challenge').addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
  if (!screens.some(screen => '#' + screen.id === link.hash)) return;
  event.preventDefault();
  if (link.hasAttribute('data-replay')) {
    answers.clear();
    game.querySelectorAll('details').forEach(hint => hint.open = false);
  }
  history.pushState({ chosen:!!link.closest('.candidates') }, '', link.hash);
  showScreen(true);
});
window.addEventListener('popstate', () => showScreen(true));
showScreen(false);
