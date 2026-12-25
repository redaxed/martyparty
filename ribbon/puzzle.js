const board = document.querySelector('#board');
const count = document.querySelector('#count');
const peek = document.querySelector('#peek');
const photo = document.querySelector('#photo');
const note = document.querySelector('#note');
const key = 'portrait-dec25';
const initial = [3, 0, 2, 0, 1, 3, 2, 3, 0];
let turns = initial.slice();

try {
  const saved = JSON.parse(sessionStorage.getItem(key));
  if (Array.isArray(saved) && saved.length === initial.length &&
    saved.every((n, i) => Number.isInteger(n) && n >= initial[i] && n <= (initial[i] ? 4 : 0))) {
    turns = saved;
  }
} catch { /* Private browsers can still play without storage. */ }

function showPhoto(visible) {
  board.hidden = visible;
  photo.hidden = !visible;
  peek.setAttribute('aria-pressed', String(visible));
  peek.textContent = visible ? 'Back to puzzle' : 'Peek at photo';
}

function update() {
  const remaining = turns.filter(n => n % 4).length;
  count.textContent = remaining === 1 ? '1 tile left' : remaining + ' tiles left';
  if (remaining) return;
  showPhoto(true);
  document.body.classList.add('solved');
  document.querySelector('h1').textContent = 'There we are!';
  note.hidden = false;
  note.focus({preventScroll:true});
  window.scrollTo(0, 0);
}

turns.forEach((angle, i) => {
  const tile = document.createElement('button');
  tile.className = 'tile';
  const piece = document.createElement('span');
  piece.style.backgroundPosition = (i % 3 * 50) + '% ' + (Math.floor(i / 3) * 50) + '%';
  tile.append(piece);
  board.append(tile);

  function paint() {
    piece.style.transform = 'rotate(' + (turns[i] * 90) + 'deg)';
    tile.disabled = turns[i] % 4 === 0;
    tile.setAttribute('aria-label', 'Tile ' + (i + 1) + (tile.disabled ? ', fixed' : ', turn clockwise'));
  }
  tile.addEventListener('click', () => {
    if (tile.disabled) return;
    turns[i]++;
    try { sessionStorage.setItem(key, JSON.stringify(turns)); } catch {}
    paint();
    update();
  });
  paint();
});
peek.addEventListener('click', () => showPhoto(photo.hidden));
update();
