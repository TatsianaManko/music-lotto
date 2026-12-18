/* Список песен загружается из отдельного файла */
let POOL = [];

/* Карточка 4 × 4 */

const SIZE = 16;
const LINES = [];

for (let r = 0; r < 4; r++) {
  LINES.push([0,1,2,3].map(c => r * 4 + c));
}

for (let c = 0; c < 4; c++) {
  LINES.push([0,1,2,3].map(r => r * 4 + c));
}

LINES.push([0,5,10,15], [3,6,9,12]);

let card = [];
let marks = [];
let cardKey = "random";

const grid = document.getElementById("grid");
const overlay = document.getElementById("celebration");

/* Случайная карточка */

function makeCard() {
  const indexes = POOL.map((_, i) => i);

  for (let i = indexes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
  }

  return indexes.slice(0, SIZE);
}

function validCard(arr) {
  return Array.isArray(arr) &&
    arr.length === SIZE &&
    arr.every(i => Number.isInteger(i) && i >= 0 && i < POOL.length) &&
    new Set(arr).size === SIZE;
}

/* Ссылка на карточку */

function encodeCard(arr) {
  return "#share-" + arr.join(".");
}

function readSharedCard() {
  const match = location.hash.match(/^#share-([\d.]+)$/);

  if (!match) return null;

  const arr = match[1].split(".").map(Number);

  return validCard(arr) ? arr : null;
}

function getCardFromStorage() {
  try {
    const saved = JSON.parse(localStorage.getItem("bingo-card"));

    if (validCard(saved)) return saved;
  } catch(e) {}

  return makeCard();
}

/* Отметки */

function storageKey() {
  return "bingo-marks-" + cardKey;
}

function loadMarks() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()));

    if (Array.isArray(saved) && saved.length === SIZE) {
      marks = saved;
      return;
    }
  } catch(e) {}

  marks = new Array(SIZE).fill(false);
}

function save() {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(marks));

    if (cardKey === "random") {
      localStorage.setItem("bingo-card", JSON.stringify(card));
    }
  } catch(e) {}
}

/* Проверка линий */

function getWins() {
  return LINES.filter(line => line.every(i => marks[i]));
}

/* Анимация поздравления */

function celebrate(full) {
  document.getElementById("celebrationEmoji").textContent =
    full ? "🏆" : "🎉";

  document.getElementById("celebrationTitle").textContent =
    full ? "БИНГО!" : "Ура!";

  document.getElementById("celebrationText").textContent =
    full
      ? "Вся карточка закрыта!"
      : "Кричи БИНГО!";

  overlay.classList.add("show");

  document.querySelectorAll(".confetti").forEach(x => x.remove());

  const colors = ["#FFD166", "#B8302F", "#2E8B57", "#6C8AE4", "#F08A5D"];

  for (let i = 0; i < 55; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.style.left = Math.random() * 100 + "%";
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = Math.random() * 1.5 + "s";
    piece.style.animationDuration = (2 + Math.random() * 2) + "s";
    overlay.appendChild(piece);
  }
}

function closeCelebration() {
  overlay.classList.remove("show");
  document.querySelectorAll(".confetti").forEach(x => x.remove());
}

document.getElementById("closeCelebration").onclick = closeCelebration;

overlay.addEventListener("click", e => {
  if (e.target === overlay) closeCelebration();
});

/* Отрисовка */

function render() {
  grid.innerHTML = "";

  const wins = getWins();
  const winningCells = new Set(wins.flat());

  card.forEach((songIndex, i) => {
    const song = POOL[songIndex];
    const button = document.createElement("button");

    button.className =
      "c" +
      (marks[i] ? " on" : "") +
      (winningCells.has(i) ? " w" : "");

    button.setAttribute("aria-pressed", String(!!marks[i]));

    const title = document.createElement("b");
    title.textContent = song[0];
    button.appendChild(title);

    const artist = document.createElement("i");
    artist.textContent = song[1];
    button.appendChild(artist);

    button.onclick = () => toggleMark(i);

    grid.appendChild(button);
  });

  const count = marks.filter(Boolean).length;

  document.getElementById("progressText").textContent =
    count + " / " + SIZE;

  document.getElementById("progressFill").style.width =
    (count / SIZE * 100) + "%";

  save();
}

/* Отметка песни */

function toggleMark(index) {
  const oldWins = getWins().length;
  const wasFull = marks.every(Boolean);

  marks[index] = !marks[index];

  const newWins = getWins().length;
  const isFull = marks.every(Boolean);

  save();
  render();

  if (!wasFull && isFull) {
    celebrate(true);
  } else if (newWins > oldWins) {
    celebrate(false);
  }
}

/* Новая карточка */

document.getElementById("newCard").onclick = () => {
  if (marks.some(Boolean)) {
    const ok = confirm(
      "Получить новую карточку? Текущие отметки останутся в памяти, но откроется другая карточка."
    );

    if (!ok) return;
  }

  card = makeCard();
  marks = new Array(SIZE).fill(false);
  cardKey = "random";

  history.replaceState(null, "", location.pathname + location.search);

  save();
  closeCelebration();
  render();
};

/* Поделиться карточкой */

document.getElementById("shareCard").onclick = async () => {
  const url = location.origin + location.pathname + location.search + encodeCard(card);

  try {
    await navigator.clipboard.writeText(url);
    alert("Ссылка на карточку скопирована! Отправляй её друзьям 🎄");
  } catch(e) {
    prompt("Скопируй ссылку на свою карточку:", url);
  }
};

/* Запуск */

function init() {
  const shared = readSharedCard();

  if (shared) {
    card = shared;
    cardKey = "shared-" + shared.join(".");
  } else {
    card = getCardFromStorage();
    cardKey = "random";
  }

  loadMarks();
  save();
  render();
}


  
async function startGame() {
  try {
    const response = await fetch("./packs/new-year.json");

    if (!response.ok) {
      throw new Error("Не удалось загрузить список песен");
    }

    POOL = await response.json();

       if (
      !Array.isArray(POOL) ||
      POOL.length < SIZE ||
      !POOL.every(song =>
        Array.isArray(song) &&
        song.length === 2 &&
        typeof song[0] === "string" &&
        typeof song[1] === "string" &&
        song[0].trim() !== "" &&
        song[1].trim() !== ""
      )
    ) {
      throw new Error("Некорректный список песен");
    }

    // Проверка на повторяющиеся песни
    const songKeys = POOL.map(song =>
      song.map(value =>
        value.trim().replace(/\s+/g, " ").toLowerCase()
      ).join("|||")
    );

    if (new Set(songKeys).size !== POOL.length) {
      throw new Error("В списке есть повторяющиеся песни");
    }

    init();
  } catch (error) {
    console.error(error);
    document.getElementById("grid").textContent =
      "Не удалось загрузить песни. Обнови страницу чуть позже.";
  }
}

startGame();
