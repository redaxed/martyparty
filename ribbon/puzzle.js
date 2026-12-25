const $ = id => document.getElementById(id);
const heading = document.querySelector('h1');
const portraitKey = 'portrait-dec25-v4';
const searchKey = 'words-dec25-v4';
function save(key, data) {
  try { sessionStorage.setItem(key, JSON.stringify(data)); } catch {}
}
function read(key) {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
}
function title(text) {
  heading.textContent = text;
  heading.focus({preventScroll:true});
  window.scrollTo(0, 0);
}

// Identity follows the piece through swaps. Only an upright piece in its own
// square locks, so there is always a legal move for the remaining pieces.
const order = [
   0,  5, 13, 17,  4,
  21, 14,  3, 12,  1,
  18,  8, 15, 16, 22,
   6,  2, 10,  7, 23,
  20, 19,  9, 11, 24
];
const angles = [
  0, 0, 3, 3, 0,
  0, 0, 0, 0, 3,
  0, 1, 0, 2, 2,
  2, 0, 0, 0, 0,
  0, 1, 3, 1, 0
];
const side = Math.sqrt(order.length);
const stride = 100 / (side - 1);
$('board').style.setProperty('--side', side);
$('progress').max = order.length;
const restored = read(portraitKey);
const pieces = Array.isArray(restored) && restored.length === order.length &&
  restored.every(p => p && order.includes(p.id) && Number.isInteger(p.turns) && p.turns >= 0) &&
  new Set(restored.map(p => p.id)).size === order.length
  ? restored : order.map((id, i) => ({id, turns:angles[i]}));
const correct = (p, i) => i === p.id && p.turns % 4 === 0;
let selected = null;
let mode = 'swap';

const tiles = pieces.map((_, i) => {
  const tile = document.createElement('button');
  tile.className = 'tile';
  tile.append(document.createElement('span'));
  tile.addEventListener('click', () => play(i));
  $('board').append(tile);
  return tile;
});

function paint() {
  pieces.forEach((p, i) => {
    const tile = tiles[i];
    const image = tile.firstElementChild;
    image.style.backgroundPosition = (p.id % side * stride) + '% ' + (Math.floor(p.id / side) * stride) + '%';
    image.style.transform = 'rotate(' + p.turns * 90 + 'deg)';
    tile.disabled = correct(p, i);
    tile.setAttribute('aria-pressed', String(selected === i));
    tile.setAttribute('aria-label', 'Piece ' + (i + 1) + (tile.disabled ? ', fixed' : ', ' + mode));
    tile.classList.remove('marked');
  });
  const placed = pieces.filter(correct).length;
  $('count').textContent = placed + ' of ' + pieces.length + ' fixed';
  $('progress').value = placed;
  if (placed < pieces.length) {
    if (mode === 'swap' && pieces.every((p, i) => p.id === i)) $('tip').textContent = 'All in place! Use Turn to straighten them.';
    return;
  }
  $('board').hidden = true;
  $('photo').hidden = false;
  document.body.classList.add('solved');
  $('next').hidden = false;
  title('There we are!');
}

function setMode(value) {
  selected = null;
  mode = value;
  for (const name of ['turn', 'swap']) $(name).setAttribute('aria-pressed', String(mode === name));
  $('tip').textContent = mode === 'turn' ? 'Tap a piece to turn it clockwise.' : 'Tap two pieces to trade places.';
  paint();
}
function play(i) {
  if (mode === 'turn') {
    pieces[i].turns++;
  } else if (selected === null) {
    selected = i;
    const partner = tiles[i].classList.contains('marked') && tiles.find(t => t !== tiles[i] && t.classList.contains('marked'));
    paint();
    if (partner) partner.classList.add('marked');
    $('tip').textContent = 'Tap its partner, or tap again to cancel.';
    return;
  } else {
    [pieces[i], pieces[selected]] = [pieces[selected], pieces[i]];
  }
  save(portraitKey, pieces);
  setMode(mode);
}
$('swap').onclick = () => setMode('swap');
$('turn').onclick = () => setMode('turn');
$('nudge').onclick = () => {
  const i = pieces.findIndex((p, i) => p.id !== i);
  if (i >= 0) {
    setMode('swap');
    tiles[i].classList.add('marked');
    tiles[pieces[i].id].classList.add('marked');
    $('tip').textContent = 'Swap the two gold squares.';
  } else {
    setMode('turn');
    tiles[pieces.findIndex((p, i) => !correct(p, i))].classList.add('marked');
    $('tip').textContent = 'Turn the gold square until it locks.';
  }
};

// No two words share a square. Unused letters in reading order form the clue.
const grid = ['URIBBONS', 'NSTARSRN', 'RRUPLEBA', 'DEREKTEI',
  'THISEALL', 'BGIEDHLU', 'HHMOMOSJ', 'WSNETTIM'].join('');
const entries = [
  ['JULIAN', 55, -8], ['MOMO', 50, 1], ['RIBBON', 1, 1],
  ['HAT', 45, -8], ['BELLS', 22, 8], ['STAR', 9, 1],
  ['PURR', 19, -1, 'Our little motor starts when you pet us.'],
  ['WHISKERS', 56, -7, 'They twitch beside our noses.'],
  ['MITTENS', 63, -1, 'Four fingers share one pocket.'],
  ['SLEIGH', 13, 7, 'Santa parks this on the roof.']
].map(([word, start, step, riddle]) => {
  const label = document.createElement('li');
  $(riddle ? 'riddles' : 'words').append(label);
  label.textContent = riddle ? riddle + ' (' + word.length + ')' : word;
  return {word, label, cells:Array.from(word, (_, i) => start + i * step)};
});
const found = new Set();
let first = null;
let hint = null;
const letters = Array.from(grid, (letter, i) => {
  const button = document.createElement('button');
  button.textContent = letter;
  button.setAttribute('aria-label', letter + ', row ' + (Math.floor(i / 8) + 1) + ', column ' + (1 + i % 8));
  button.setAttribute('aria-pressed', 'false');
  button.onclick = () => choose(i);
  $('letters').append(button);
  return button;
});

function select(i) {
  if (first !== null) letters[first].setAttribute('aria-pressed', 'false');
  first = i;
  if (i !== null) letters[i].setAttribute('aria-pressed', 'true');
}
function mark(entry) {
  const {cells, label, word} = entry;
  found.add(word);
  label.className = 'found';
  label.textContent = word + ' ✓';
  for (const i of cells) {
    letters[i].disabled = true;
    letters[i].className = 'crossed';
  }
}
function progress() {
  const left = entries.length - found.size;
  if (left) {
    $('message').textContent = left === 1 ? 'One word left!' : left + ' words left. Look for these answers, too.';
    return;
  }
  const extra = letters.filter(button => !button.disabled);
  const answer = extra.map(button => button.textContent).join('');
  for (const button of extra) {
    button.disabled = true;
    button.className = 'spare';
  }
  document.body.classList.add('finished');
  $('note').querySelector('h2').textContent = [answer.slice(0, 5), answer.slice(5, 8), answer.slice(8)].join(' ');
  $('note').hidden = false;
  title('Read what’s left');
}
function choose(i) {
  if (first === null) {
    select(i);
    $('message').textContent = 'Now tap the other end of the word.';
    return;
  }
  const start = first;
  select(null);
  if (i === start) return progress();
  const hit = entries.find(({cells}) =>
    (cells[0] === start && cells.at(-1) === i) || (cells[0] === i && cells.at(-1) === start));
  if (!hit) {
    $('message').textContent = 'Try again. Tap just the two ends.';
    return;
  }
  mark(hit);
  hint = null;
  $('hint').textContent = 'Give me a hint';
  save(searchKey, [...found]);
  progress();
}
$('hint').onclick = () => {
  const entry = entries.find(({word}) => !found.has(word));
  const {word, cells} = entry;
  if (hint === entry) {
    select(cells[0]);
    const arrow = {'1':'→', '-1':'←', '8':'↓', '-8':'↑', '-7':'↗', '7':'↙'}[cells[1] - cells[0]];
    $('message').textContent = word + ' goes ' + arrow + ' from the red square. Tap its end.';
  } else {
    hint = entry;
    select(null);
    $('message').textContent = 'Look for ' + word + ' in the grid.';
    $('hint').textContent = 'Show the first letter';
  }
};

function flip() {
  document.querySelector('figure').hidden = true;
  $('next').hidden = true;
  $('search').hidden = false;
  title('Cross us out');
  progress();
}
$('flip').onclick = () => {
  save(searchKey, []);
  flip();
};
paint();
const saved = read(searchKey);
if (pieces.every(correct) && Array.isArray(saved)) {
  for (const entry of entries) if (saved.includes(entry.word)) mark(entry);
  flip();
}
