

const trainsList = document.getElementById('trains-list');
const emptyState = document.getElementById('empty-state');
const searchSummary = document.getElementById('search-summary');

function initResultsPage() {
  const search = getSearch();

  if (!search) {
    window.location.href = './index.html';
    return;
  }

  renderHeaderAuth();

  searchSummary.textContent = search.from + ' → ' + search.to + ' • ' + formatDate(search.date) + ' • ' + search.passengers + ' მგზავრი';

  getTrains().then(function (trains) {
    const matching = trains.filter(function (train) {
      return train.from === search.from && train.to === search.to;
    });

    renderResults(matching.slice(0, 3), search);
  });
}

function renderResults(trains, search) {
  trainsList.innerHTML = '';

  if (!trains.length) {
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  trains.forEach(function (train) {
    const article = document.createElement('article');
    article.className = 'train-row train-item';
    article.innerHTML = `
      <div class="train-main">
        <strong>#${train.number}</strong>
        <span>${train.from}-${train.to} Express</span>
      </div>
      <div class="train-point">
        <strong>${train.departure}</strong>
        <span>${train.from}</span>
      </div>
      <div class="train-point">
        <strong>${train.arrive}</strong>
        <span>${train.to}</span>
      </div>
      <div class="train-actions">
        <button class="primary-btn reserve-btn">დაჯავშნა</button>
      </div>
    `;

    article.querySelector('.reserve-btn').addEventListener('click', function () {
      saveSelectedTrain({
        id: train.id,
        number: train.number,
        from: train.from,
        to: train.to,
        departure: train.departure,
        arrive: train.arrive,
        duration: train.duration,
        date: search.date,
        passengers: search.passengers
      });

      window.location.href = './ticket.html?mode=book';
    });

    trainsList.appendChild(article);
  });
}

initResultsPage();