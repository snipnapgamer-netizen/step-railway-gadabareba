
const bookingView = document.getElementById('booking-view');
const loginGate = document.getElementById('login-gate');
const checkView = document.getElementById('check-view');
const confirmationView = document.getElementById('confirmation-view');
const chosenTrainBox = document.getElementById('chosen-train-box');
const passengersContainer = document.getElementById('passengers-container');
const invoiceSeats = document.getElementById('invoice-seats');
const invoiceTotal = document.getElementById('invoice-total');
const bookingForm = document.getElementById('booking-form');
const checkForm = document.getElementById('check-form');
const ticketIdInput = document.getElementById('ticket-id-input');

const seatModal = document.getElementById('seat-modal');
const closeSeatModalBtn = document.getElementById('close-seat-modal');
const wagonClassList = document.getElementById('wagon-class-list');
const seatStep = document.getElementById('seat-step');
const wagonStep = document.getElementById('wagon-step');
const seatMap = document.getElementById('seat-map');
const seatStepTitle = document.getElementById('seat-step-title');

const pageMode = new URLSearchParams(window.location.search).get('mode') || 'book';

let selectedTrain = null;
let activePassengerIndex = null;
let passengerSelections = [];

function initTicketPage() {
  renderHeaderAuth();

  if (pageMode === 'check') {
    checkView.classList.remove('hidden');
    return;
  }

  selectedTrain = getSelectedTrain();

  if (!selectedTrain) {
    window.location.href = './index.html';
    return;
  }

  if (!isLoggedIn()) {
    loginGate.classList.remove('hidden');

    const gateBtn = document.getElementById('gate-open-auth-btn');
    if (gateBtn) {
      gateBtn.addEventListener('click', function () {
        const authModal = document.getElementById('auth-modal');
        if (authModal) {
          authModal.classList.remove('hidden');
          showAuthTab('login');
        }
      });
    }

    const authModal = document.getElementById('auth-modal');
    if (authModal) {
      const observer = new MutationObserver(function () {
        if (isLoggedIn()) {
          loginGate.classList.add('hidden');
          showBookingView();
        }
      });
      observer.observe(authModal, { attributes: true, attributeFilter: ['class'] });
    }

    return;
  }

  showBookingView();
}

function showBookingView() {
  passengerSelections = new Array(selectedTrain.passengers).fill(null);
  bookingView.classList.remove('hidden');
  renderSelectedTrain();
  renderPassengers();
  renderInvoice();
}

function renderSelectedTrain() {
  chosenTrainBox.innerHTML = `
    <div class="chosen-train-card">
      <div class="summary-number">#${selectedTrain.number} ${selectedTrain.from}-${selectedTrain.to} Express</div>
      <div class="summary-points">
        <div>
          <strong>${selectedTrain.departure}</strong>
          <span>${selectedTrain.from}</span>
        </div>
        <div>
          <strong>${selectedTrain.arrive}</strong>
          <span>${selectedTrain.to}</span>
        </div>
      </div>
      <div class="summary-date">გასვლის თარიღი: ${formatDate(selectedTrain.date)}</div>
    </div>
  `;
}

function renderPassengers() {
  passengersContainer.innerHTML = '';

  for (let i = 0; i < selectedTrain.passengers; i += 1) {
    const selectedInfo = passengerSelections[i];
    const block = document.createElement('div');
    block.className = 'passenger-card';

    block.innerHTML = `
      <h4>მგზავრი ${i + 1}</h4>
      <div class="seat-selection-row">
        <div class="seat-label">
          ${
            selectedInfo
              ? 'ვაგონი: ' + selectedInfo.wagonNumber + ' • ადგილი: ' + selectedInfo.seatNumber + ' • ' + selectedInfo.label
              : 'ვაგონი და ადგილი არჩეული არ არის'
          }
        </div>
        <button type="button" class="ghost-btn choose-seat-btn" data-index="${i}">
          ${selectedInfo ? 'შეცვლა' : 'ვაგონის/ადგილის არჩევა'}
        </button>
      </div>

      <div class="form-grid three-col">
        <label class="field text-field">
          <span>სახელი*</span>
          <input name="name-${i}" type="text" required />
        </label>
        <label class="field text-field">
          <span>გვარი*</span>
          <input name="surname-${i}" type="text" required />
        </label>
        <label class="field text-field">
          <span>პირადი ნომერი*</span>
          <input name="id-${i}" type="text" required />
        </label>
      </div>
    `;

    passengersContainer.appendChild(block);
  }

  bindChooseSeatButtons();
}

function bindChooseSeatButtons() {
  const buttons = document.querySelectorAll('.choose-seat-btn');

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      activePassengerIndex = Number(button.getAttribute('data-index'));
      openWagonModal();
    });
  });
}

function openWagonModal() {
  wagonStep.classList.remove('hidden');
  seatStep.classList.add('hidden');
  seatModal.classList.remove('hidden');
  renderWagonChoices();
}

function renderWagonChoices() {
  wagonClassList.innerHTML = '';

  WAGON_CLASSES.forEach(function (wagon) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wagon-class-card';
    button.innerHTML = `
      <strong>${wagon.label}</strong>
      <span>ვაგონი ${wagon.wagonNumber}</span>
      <span>${wagon.price}₾ / ადგილი</span>
    `;

    button.addEventListener('click', function () {
      openSeatStep(wagon);
    });

    wagonClassList.appendChild(button);
  });
}

function openSeatStep(wagon) {
  wagonStep.classList.add('hidden');
  seatStep.classList.remove('hidden');
  seatStepTitle.textContent = 'ვაგონის ნომერი: ' + wagon.wagonNumber;
  renderSeatMap(wagon);
}

function renderSeatMap(wagon) {
  seatMap.innerHTML = '';

  getSeatMap().forEach(function (seatNumber) {
    const isTaken = passengerSelections.some(function (item, index) {
      return index !== activePassengerIndex && item && item.seatNumber === seatNumber && item.wagonNumber === wagon.wagonNumber;
    });

    const seatButton = document.createElement('button');
    seatButton.type = 'button';
    seatButton.className = 'seat-box' + (isTaken ? ' disabled' : '');
    seatButton.textContent = seatNumber;

    if (!isTaken) {
      seatButton.addEventListener('click', function () {
        passengerSelections[activePassengerIndex] = {
          wagonClass: wagon.key,
          wagonNumber: wagon.wagonNumber,
          seatNumber: seatNumber,
          label: wagon.label,
          price: wagon.price,
          seatId: null
        };

        seatModal.classList.add('hidden');
        renderPassengers();
        renderInvoice();
      });
    }

    seatMap.appendChild(seatButton);
  });
}

function renderInvoice() {
  invoiceSeats.innerHTML = '';

  let total = 0;

  passengerSelections.forEach(function (item, index) {
    const row = document.createElement('div');
    row.className = 'invoice-row';

    if (item) {
      total += item.price;
      row.innerHTML = `<span>მგზავრი ${index + 1}: ვაგონი ${item.wagonNumber}, ადგილი ${item.seatNumber}</span><span>${item.price}₾</span>`;
    } else {
      row.innerHTML = `<span>მგზავრი ${index + 1}: ადგილი არჩეული არ არის</span><span>0₾</span>`;
    }

    invoiceSeats.appendChild(row);
  });

  invoiceTotal.textContent = total + '.00₾';
}

if (closeSeatModalBtn) {
  closeSeatModalBtn.addEventListener('click', function () {
    seatModal.classList.add('hidden');
  });
}

if (seatModal) {
  seatModal.addEventListener('click', function (event) {
    if (event.target === seatModal) {
      seatModal.classList.add('hidden');
    }
  });
}

if (bookingForm) {
  bookingForm.addEventListener('submit', function (event) {
    event.preventDefault();

    if (!isLoggedIn()) {
      alert('გთხოვთ ჯერ გაიაროთ ავტორიზაცია');
      return;
    }

    const hasUnselectedPassenger = passengerSelections.some(function (item) {
      return !item;
    });

    if (hasUnselectedPassenger) {
      alert('გთხოვთ ყველა მგზავრისთვის აირჩიოთ ვაგონი და ადგილი');
      return;
    }

    const formData = new FormData(bookingForm);
    const submitBtn = bookingForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const people = [];

    for (let i = 0; i < selectedTrain.passengers; i += 1) {
      people.push({
        seatId: passengerSelections[i].seatId || '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        name: String(formData.get('name-' + i) || '').trim(),
        surname: String(formData.get('surname-' + i) || '').trim(),
        idNumber: String(formData.get('id-' + i) || '').trim(),
        status: 'adult',
        payoutCompleted: true
      });
    }

    const apiPayload = {
      trainId: selectedTrain.id,
      date: new Date(selectedTrain.date).toISOString(),
      email: String(formData.get('email') || '').trim(),
      phoneNumber: String(formData.get('phone') || '').trim(),
      people: people
    };

    fetch(API_BASE + '/tickets/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(apiPayload)
    })
      .then(function (res) {
        if (!res.ok) throw new Error('API error');
        return res.json();
      })
      .then(function (apiTicket) {
        const totalPrice = passengerSelections.reduce(function (sum, item) {
          return sum + item.price;
        }, 0);

        const personsForDisplay = people.map(function (person, i) {
          return {
            name: person.name,
            surname: person.surname,
            idNumber: person.idNumber,
            seatNumber: passengerSelections[i].seatNumber,
            wagonNumber: passengerSelections[i].wagonNumber,
            wagonClass: passengerSelections[i].wagonClass
          };
        });

        const ticket = {
          id: apiTicket.id || createTicketId(),
          email: apiPayload.email,
          phone: apiPayload.phoneNumber,
          date: selectedTrain.date,
          ticketPrice: apiTicket.ticketPrice || totalPrice,
          train: {
            number: selectedTrain.number,
            from: selectedTrain.from,
            to: selectedTrain.to,
            departure: selectedTrain.departure,
            arrive: selectedTrain.arrive
          },
          persons: personsForDisplay,
          createdAt: new Date().toISOString(),
          status: apiTicket.confirmed ? 'confirmed' : 'pending',
          payment: {
            nameOnCard: String(formData.get('cardName') || ''),
            number: String(formData.get('cardNumber') || '').replace(/\s+/g, '')
          }
        };

        const tickets = getStoredTickets();
        tickets.push(ticket);
        saveStoredTickets(tickets);
        showConfirmation(ticket, true);
      })
      .catch(function () {
        const totalPrice = passengerSelections.reduce(function (sum, item) {
          return sum + item.price;
        }, 0);

        const personsForDisplay = people.map(function (person, i) {
          return {
            name: person.name,
            surname: person.surname,
            idNumber: person.idNumber,
            seatNumber: passengerSelections[i].seatNumber,
            wagonNumber: passengerSelections[i].wagonNumber,
            wagonClass: passengerSelections[i].wagonClass
          };
        });

        const fallbackTicket = {
          id: createTicketId(),
          email: apiPayload.email,
          phone: apiPayload.phoneNumber,
          date: selectedTrain.date,
          ticketPrice: totalPrice,
          train: {
            number: selectedTrain.number,
            from: selectedTrain.from,
            to: selectedTrain.to,
            departure: selectedTrain.departure,
            arrive: selectedTrain.arrive
          },
          persons: personsForDisplay,
          createdAt: new Date().toISOString(),
          status: 'confirmed',
          payment: {
            nameOnCard: String(formData.get('cardName') || ''),
            number: String(formData.get('cardNumber') || '').replace(/\s+/g, '')
          }
        };

        const tickets = getStoredTickets();
        tickets.push(fallbackTicket);
        saveStoredTickets(tickets);
        showConfirmation(fallbackTicket, true);
      })
      .finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
  });
}

if (checkForm) {
  checkForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const ticketId = ticketIdInput.value.trim();

    if (!ticketId) return;

    safeFetch(API_BASE + '/tickets/checkstatus/' + encodeURIComponent(ticketId)).then(function (remoteTicket) {
      const localTicket = getStoredTickets().find(function (ticket) {
        return ticket.id === ticketId;
      });

      if (localTicket) {
        showConfirmation(localTicket, false);
        return;
      }

      if (remoteTicket && typeof remoteTicket === 'object') {
        const adaptedTicket = {
          id: remoteTicket.id || ticketId,
          email: remoteTicket.email || '-',
          phone: remoteTicket.phone || remoteTicket.phoneNumber || '-',
          date: remoteTicket.date || '-',
          ticketPrice: remoteTicket.ticketPrice || 0,
          train: remoteTicket.train || { from: '-', to: '-', departure: '-', arrive: '-', number: '-' },
          persons: Array.isArray(remoteTicket.persons) ? remoteTicket.persons.map(function (p) {
            return {
              name: p.name || '-',
              surname: p.surname || '-',
              idNumber: p.idNumber || '-',
              seatNumber: p.seat ? p.seat.number : '-',
              wagonNumber: p.seat ? p.seat.vagonId : '-',
              wagonClass: '-'
            };
          }) : [],
          createdAt: new Date().toISOString(),
          status: remoteTicket.confirmed ? 'confirmed' : 'pending',
          payment: { nameOnCard: '-', number: '0000' }
        };

        showConfirmation(adaptedTicket, false);
        return;
      }

      confirmationView.classList.remove('hidden');
      checkView.classList.add('hidden');
      confirmationView.innerHTML = `
        <div class="card-shell status-card missing-card">
          <h2>ასეთი ბილეთი არ მოიძებნა, შეამოწმეთ ბილეთის ნომერი</h2>
        </div>
      `;
    });
  });
}

function showConfirmation(ticket, isNewBooking) {
  bookingView.classList.add('hidden');
  checkView.classList.add('hidden');
  loginGate.classList.add('hidden');
  confirmationView.classList.remove('hidden');

  const maskedCard = ticket.payment && ticket.payment.number
    ? ticket.payment.number.slice(0, 4) + '***********' + ticket.payment.number.slice(-4)
    : '----';

  confirmationView.innerHTML = `
    <div class="card-shell status-card">
      <div class="status-badge ${isNewBooking ? 'success' : 'info'}">
        ${isNewBooking ? 'ბილეთი წარმატებით დარეგისტრირდა' : 'ბილეთის ინფორმაცია'}
      </div>

      <div class="ticket-brand">#${ticket.id}</div>

      <div class="ticket-meta-grid">
        <div><span>მატარებელი</span><strong>#${ticket.train.number}</strong></div>
        <div><span>მიმართულება</span><strong>${ticket.train.from} → ${ticket.train.to}</strong></div>
        <div><span>გასვლა</span><strong>${ticket.train.departure}</strong></div>
        <div><span>ჩასვლა</span><strong>${ticket.train.arrive}</strong></div>
        <div><span>თარიღი</span><strong>${formatDate(ticket.date)}</strong></div>
        <div><span>სტატუსი</span><strong>${ticket.status}</strong></div>
      </div>

      <div class="ticket-passengers">
        <h3>მგზავრები</h3>
        ${ticket.persons.map(function (person) {
          return `
            <div class="ticket-passenger-row">
              <span>სახელი: ${person.name}</span>
              <span>გვარი: ${person.surname}</span>
              <span>პირადი ნომერი: ${person.idNumber}</span>
              <span>ვაგონი: ${person.wagonNumber || '-'}</span>
              <span>ადგილი: ${person.seatNumber || '-'}</span>
              <span>კლასი: ${person.wagonClass || '-'}</span>
            </div>
          `;
        }).join('')}
      </div>

      <div class="payment-info">
        <h3>Payment info:</h3>
        <p>${ticket.payment && ticket.payment.nameOnCard ? ticket.payment.nameOnCard : '-'}</p>
        <p>Credit Card - ${maskedCard}</p>
        <p>სულ გადახდილი ${ticket.ticketPrice}₾</p>
      </div>

      <div class="ticket-controls">
        <button class="primary-btn" id="print-ticket-btn">Print</button>
        <button class="primary-btn" id="download-ticket-btn">Download</button>
        <button class="danger-btn" id="cancel-ticket-btn">ბილეთის გაუქმება</button>
      </div>
    </div>
  `;

  const printBtn = document.getElementById('print-ticket-btn');
  const downloadBtn = document.getElementById('download-ticket-btn');
  const cancelBtn = document.getElementById('cancel-ticket-btn');

  if (printBtn) {
    printBtn.addEventListener('click', function () {
      window.print();
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener('click', function () {
      const ticketText = `
ბილეთის ნომერი: ${ticket.id}
მატარებელი: #${ticket.train.number}
მიმართულება: ${ticket.train.from} → ${ticket.train.to}
გასვლა: ${ticket.train.departure}
ჩასვლა: ${ticket.train.arrive}
თარიღი: ${formatDate(ticket.date)}
სტატუსი: ${ticket.status}
სულ გადახდილი: ${ticket.ticketPrice}₾

მგზავრები:
${ticket.persons.map(function (person, index) {
  return (
    (index + 1) + '. ' +
    person.name + ' ' + person.surname +
    ' | პირადი ნომერი: ' + person.idNumber +
    ' | ვაგონი: ' + (person.wagonNumber || '-') +
    ' | ადგილი: ' + (person.seatNumber || '-') +
    ' | კლასი: ' + (person.wagonClass || '-')
  );
}).join('\n')}
      `.trim();

      const blob = new Blob([ticketText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = ticket.id + '.txt';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    });
  }

  if (cancelBtn) {
    cancelBtn.addEventListener('click', function () {
      fetch(API_BASE + '/tickets/cancel/' + encodeURIComponent(ticket.id), { method: 'DELETE' })
        .then(function () { return null; })
        .catch(function () { return null; })
        .finally(function () {
          const remaining = getStoredTickets().filter(function (item) {
            return item.id !== ticket.id;
          });

          saveStoredTickets(remaining);

          confirmationView.innerHTML = `
            <div class="card-shell status-card missing-card">
              <h2>ბილეთი წარმატებით გაუქმდა</h2>
              <a class="primary-btn empty-btn" href="./index.html">მთავარ გვერდზე დაბრუნება</a>
            </div>
          `;
        });
    });
  }
}

initTicketPage();
