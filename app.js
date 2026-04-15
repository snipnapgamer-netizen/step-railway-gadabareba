

const fromSelect = document.getElementById('from-station');
const toSelect = document.getElementById('to-station');
const travelDateInput = document.getElementById('travel-date');
const passengerCountInput = document.getElementById('passenger-count');
const searchForm = document.getElementById('search-form');

function initHomePage() {
  getStations().then(function (stations) {
    fillStationSelect(fromSelect, stations);
    fillStationSelect(toSelect, stations);

    travelDateInput.value = tomorrow.toISOString().split('T')[0];
    passengerCountInput.value = 0;
  });

  renderHeaderAuth();
}

function fillStationSelect(selectElement, stations) {
  stations.forEach(function (station) {
    const option = document.createElement('option');
    option.value = station.name;
    option.textContent = station.name;
    selectElement.appendChild(option);
  });
}

searchForm.addEventListener('submit', function (event) {
  event.preventDefault();

  const searchData = {
    from: fromSelect.value,
    to: toSelect.value,
    date: travelDateInput.value,
    passengers: Number(passengerCountInput.value) || 1
  };

  if (!searchData.from || !searchData.to || searchData.from === searchData.to) {
    alert('გთხოვთ მიუთითოთ სხვადასხვა გამგზავრების და ჩასვლის სადგურები.');
    return;
  }

  saveSearch(searchData);
  window.location.href = './results.html';
});

initHomePage();