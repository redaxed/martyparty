const board = document.querySelector('#board');
const count = document.querySelector('#count');
const peek = document.querySelector('#peek');
const photo = document.querySelector('#photo');
const note = document.querySelector('#note');
const key = 'portrait-dec25-v2';
const initial = [2, 3, 1, 2, 0, 3, 2, 1, 2];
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
  document.querySelector('#next').hidden = false;
  document.querySelector('#flip').focus({preventScroll:true});
  window.scrollTo(0, 0);
}

turns.forEach((_, i) => {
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

// Each word uses its own letters. The untouched squares carry the message.
const rows = ['UNPHAT', 'DEURSM', 'THRETO', 'BERDAM', 'SNOWRO', 'JULIAN'];
const grid = rows.join('');
const words = ['JULIAN', 'MOMO', 'HAT', 'PURR', 'SNOW', 'STAR'];
const side = rows.length;
const search = document.querySelector('#search');
const message = document.querySelector('#message');
const heading = document.querySelector('h1');
const searchKey = 'words-dec25';
const found = new Set();
const paths = new Map();
let first = null;

for (const word of words) {
  const label = document.createElement('li');
  label.textContent = word;
  document.querySelector('#words').append(label);
  for (const step of [1, side]) {
    for (let start = 0; start < grid.length; start++) {
      if (step === 1 && start % side + word.length > side) continue;
      const cells = Array.from(word, (_, k) => start + k * step);
      if (cells.map(i => grid[i]).join('') === word) {
        paths.set(word, {cells, label, direction:step === 1 ? 'across' : 'down'});
      }
    }
  }
}

const letters = Array.from(grid, (letter, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = letter;
  button.setAttribute('aria-label', letter + ', row ' + (Math.floor(i / side) + 1) + ', column ' + (1 + i % side));
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => choose(i));
  document.querySelector('#letters').append(button);
  return button;
});

function selectLetter(i) {
  if (first !== null) letters[first].setAttribute('aria-pressed', 'false');
  first = i;
  if (i !== null) letters[i].setAttribute('aria-pressed', 'true');
}

function mark(word) {
  const {cells, label, direction} = paths.get(word);
  found.add(word);
  label.className = 'found';
  label.setAttribute('aria-label', word + ', found');
  for (const i of cells) {
    letters[i].disabled = true;
    letters[i].className = direction;
  }
}

function progress() {
  const left = words.length - found.size;
  if (left) {
    message.textContent = left === 1 ? 'One word left!' : left + ' words left. The spare letters are your clue.';
    return;
  }
  const extra = letters.filter(button => !button.disabled);
  const answer = extra.map(button => button.textContent).join('');
  for (const button of extra) {
    button.disabled = true;
    button.className = 'spare';
  }
  document.body.classList.add('finished');
  heading.textContent = 'Read what’s left';
  note.querySelector('h2').textContent = [answer.slice(0, 5), answer.slice(5, 8), answer.slice(8)].join(' ');
  note.hidden = false;
  note.focus({preventScroll:true});
  window.scrollTo(0, 0);
}

function choose(i) {
  if (first === null) {
    selectLetter(i);
    message.textContent = 'Now tap the other end of the word.';
    return;
  }
  const from = Math.min(first, i);
  const to = Math.max(first, i);
  selectLetter(null);
  if (from === to) return progress();
  for (const [word, {cells}] of paths) {
    if (cells[0] !== from || cells.at(-1) !== to) continue;
    mark(word);
    try { sessionStorage.setItem(searchKey, JSON.stringify([...found])); } catch {}
    progress();
    return;
  }
  message.textContent = 'Try again. Tap just the two ends.';
}

document.querySelector('#hint').addEventListener('click', () => {
  const word = words.find(word => !found.has(word));
  const {cells, direction} = paths.get(word);
  selectLetter(cells[0]);
  message.textContent = 'Find ' + word + ' going ' + direction + '. Tap its last letter.';
});

function flip() {
  document.querySelector('figure').hidden = true;
  document.querySelector('#next').hidden = true;
  search.hidden = false;
  heading.textContent = 'Cross us out';
  heading.tabIndex = -1;
  heading.focus({preventScroll:true});
  window.scrollTo(0, 0);
  progress();
}
document.querySelector('#flip').addEventListener('click', () => {
  try { sessionStorage.setItem(searchKey, '[]'); } catch {}
  flip();
});
if (document.body.classList.contains('solved')) {
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(searchKey)); } catch {}
  if (Array.isArray(saved)) {
    for (const word of saved) if (paths.has(word)) mark(word);
    flip();
  }
}
