'use strict';

/* ============================================================
   Noten-Reise: alle sechs Formate als Stationen hintereinander (ca. 10
   Minuten), mit Fortschrittsweg, Sternen und Urkunde. Die Formate selbst
   bleiben unverändert - finishFormatRound() in hub.js leitet während einer
   Reise hierher zurück statt in den Hub.
   ============================================================ */

const REISE_ID = 'reise';
const REISE_META = { id: REISE_ID, icon: '🗺️', title: 'Noten-Reise' };
const REISE_FINALE_ID = 'domino';

// Stationen-Reihenfolge jede Reise neu gemischt, Domino immer als Finale.
function startNewJourney(difficultyId) {
  const others = FORMATS.map((f) => f.id).filter((id) => id !== REISE_FINALE_ID);
  game.journey = {
    difficultyId,
    stations: [...shuffle(others), REISE_FINALE_ID],
    stars: [],
    points: 0,
  };
  game.screen = 'journey';
  saveProgress();
  renderApp();
}

function isValidJourney(j) {
  return Boolean(j)
    && DIFFICULTIES.some((d) => d.id === j.difficultyId)
    && Array.isArray(j.stations) && j.stations.length === FORMATS.length
    && j.stations.every((id) => formatById(id))
    && Array.isArray(j.stars) && j.stars.length <= j.stations.length;
}

const journeyDone = (j) => j.stars.length >= j.stations.length;

// 3 Sterne bei höchstens einem Fehler. Beim Memory gehören Fehlgriffe zum
// Spiel (man muss erst suchen), dort zählt die Fehlerzahl relativ zu den Paaren.
function starsForRound(formatId, mistakes) {
  const [three, two] = formatId === 'memory'
    ? [memoryState.cards.length / 2, memoryState.cards.length]
    : [1, 4];
  if (mistakes <= three) return 3;
  return mistakes <= two ? 2 : 1;
}

const starsText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

function startJourneyStation() {
  const j = game.journey;
  game.currentFormatId = j.stations[j.stars.length];
  game.currentDifficultyId = j.difficultyId;
  game.screen = 'format';
  game.inJourney = true;
  renderApp();
  startFormatRound();
}

function renderJourneyScreen() {
  const el = document.getElementById('journeyScreen');
  const j = game.journey;
  const difficulty = DIFFICULTIES.find((d) => d.id === j.difficultyId);
  if (journeyDone(j)) {
    renderCertificate(el, j, difficulty);
    return;
  }

  const current = j.stars.length;
  const next = formatById(j.stations[current]);
  el.innerHTML = `
    <h2 class="format-title">🗺️ Noten-Reise</h2>
    <p class="format-hint">${difficulty.title} · Station ${current + 1} von ${j.stations.length}</p>
    <div class="journey-buttons journey-next">
      <button type="button" class="action-btn" id="journeyNextBtn">${current === 0 ? 'Los geht’s' : 'Weiter'}: ${next.icon} ${next.title}</button>
    </div>
    <ol class="journey-path">
      ${j.stations.map((id, i) => {
        const fmt = formatById(id);
        const state = i < current ? 'is-done' : i === current ? 'is-current' : '';
        const label = i === j.stations.length - 1 ? `${fmt.title} (Finale)` : fmt.title;
        return `<li class="journey-stop ${state}">
          <span class="journey-stop-icon">${fmt.icon}</span>
          <span class="journey-stop-title">${label}</span>
          <span class="journey-stop-stars">${i < current ? starsText(j.stars[i]) : ''}</span>
        </li>`;
      }).join('')}
    </ol>
    <div class="journey-buttons">
      <button type="button" class="btn btn-secondary" id="journeyRestartBtn">Neue Reise</button>
    </div>
  `;
  el.querySelector('#journeyNextBtn').addEventListener('click', () => {
    ensureAudioContext();
    startJourneyStation();
  });
  el.querySelector('#journeyRestartBtn').addEventListener('click', () => chooseFormat(REISE_ID));
}

function renderCertificate(el, j, difficulty) {
  const total = j.stars.reduce((sum, s) => sum + s, 0);
  const max = j.stations.length * 3;
  const rank = total >= 16 ? 'Noten-Meister' : total >= 11 ? 'Noten-Profi' : 'Noten-Entdecker';
  el.innerHTML = `
    <div class="certificate">
      <p class="certificate-kicker">🏆 Urkunde</p>
      <input class="certificate-name" type="text" maxlength="30" autocomplete="off" placeholder="Dein Vorname" aria-label="Dein Vorname (wird nicht gespeichert)">
      <p>hat die Noten-Reise (${difficulty.title}) geschafft und ist jetzt</p>
      <p class="certificate-rank">${rank}</p>
      <p class="certificate-stars">★ ${total} von ${max} Sternen</p>
      <p class="certificate-meta">${j.points} Punkte · ${new Date().toLocaleDateString('de-DE')}</p>
    </div>
    <div class="journey-buttons">
      <button type="button" class="action-btn" id="journeyRestartBtn">Neue Reise</button>
    </div>
  `;
  el.querySelector('#journeyRestartBtn').addEventListener('click', () => chooseFormat(REISE_ID));
}

function renderJourneyCard() {
  const card = document.getElementById('journeyCard');
  const j = game.journey;
  let sub = '6 Stationen · Sterne sammeln · Urkunde';
  if (j) sub = journeyDone(j) ? 'Urkunde ansehen' : `Weiterreisen: Station ${j.stars.length + 1} von ${j.stations.length}`;
  card.innerHTML = `
    <span class="journey-card-icon">${REISE_META.icon}</span>
    <span><span class="journey-card-title">${REISE_META.title}</span><span class="journey-card-sub">${sub}</span></span>
  `;
}

document.getElementById('journeyCard').addEventListener('click', () => {
  if (!game.journey) {
    chooseFormat(REISE_ID);
    return;
  }
  game.screen = 'journey';
  renderApp();
});
