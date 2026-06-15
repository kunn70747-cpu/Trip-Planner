/**
 * Trip Planner - Aplikasi perencanaan perjalanan
 * Menggunakan HTML, CSS, dan JavaScript murni dengan localStorage
 */

// ==================== KONSTANTA & STATE ====================

const STORAGE_KEYS = {
  TRIPS: 'tripPlanner_trips',
  ACTIVE_TRIP_ID: 'tripPlanner_activeTripId',
};

// Quote traveling acak saat aplikasi dibuka
const TRAVEL_QUOTES = [
  '"Travel is the only thing you buy that makes you richer."',
  '"Collect moments, not things."',
  '"Adventure awaits."',
  '"Life is short and the world is wide."',
  '"Not all those who wander are lost."',
  '"Take only memories, leave only footprints."',
  '"Jobs fill your pocket, adventures fill your soul."',
];

// Barang default untuk checklist pertama kali
const DEFAULT_CHECKLIST = [
  'Paspor',
  'Charger',
  'Baju',
  'Obat-obatan',
  'Power bank',
];

// State aplikasi
let trips = [];
let activeTripId = null;

// ==================== UTILITAS ====================

/**
 * Format angka ke mata uang Rupiah Indonesia
 */
function formatRupiah(amount) {
  return 'Rp ' + Number(amount || 0).toLocaleString('id-ID');
}

/**
 * Generate ID unik berbasis timestamp
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/**
 * Ambil trip yang sedang aktif
 */
function getActiveTrip() {
  return trips.find((t) => t.id === activeTripId) || null;
}

/**
 * Hitung total budget dari objek budget
 */
function calculateBudgetTotal(budget) {
  if (!budget) return 0;
  return (
    (budget.transport || 0) +
    (budget.lodging || 0) +
    (budget.food || 0) +
    (budget.entertainment || 0) +
    (budget.other || 0)
  );
}

/**
 * Buat objek trip baru dengan data default
 */
function createNewTrip() {
  return {
    id: generateId(),
    destination: '',
    location: '',
    departDate: '',
    returnDate: '',
    budget: {
      transport: 0,
      lodging: 0,
      food: 0,
      entertainment: 0,
      other: 0,
    },
    checklist: DEFAULT_CHECKLIST.map((text) => ({
      id: generateId(),
      text,
      done: false,
    })),
    itinerary: [],
    savedAt: new Date().toISOString(),
  };
}

// ==================== LOCAL STORAGE ====================

/**
 * Simpan semua data ke localStorage
 */
function saveToStorage() {
  localStorage.setItem(STORAGE_KEYS.TRIPS, JSON.stringify(trips));
  localStorage.setItem(STORAGE_KEYS.ACTIVE_TRIP_ID, activeTripId || '');
}

/**
 * Muat data dari localStorage saat aplikasi dibuka
 */
function loadFromStorage() {
  const storedTrips = localStorage.getItem(STORAGE_KEYS.TRIPS);
  const storedActiveId = localStorage.getItem(STORAGE_KEYS.ACTIVE_TRIP_ID);

  if (storedTrips) {
    trips = JSON.parse(storedTrips);
  }

  if (storedActiveId && trips.find((t) => t.id === storedActiveId)) {
    activeTripId = storedActiveId;
  } else if (trips.length > 0) {
    activeTripId = trips[0].id;
  } else {
    // Buat trip pertama jika belum ada data
    const newTrip = createNewTrip();
    trips.push(newTrip);
    activeTripId = newTrip.id;
    saveToStorage();
  }
}

// ==================== LANDING PAGE ====================

/**
 * Tampilkan quote traveling secara acak
 */
function showRandomQuote() {
  const quoteEl = document.getElementById('travel-quote');
  const randomIndex = Math.floor(Math.random() * TRAVEL_QUOTES.length);
  quoteEl.textContent = TRAVEL_QUOTES[randomIndex];
}

/**
 * Transisi dari landing page ke halaman utama
 */
function enterApp() {
  const landing = document.getElementById('landing-page');
  const app = document.getElementById('app');

  landing.classList.add('fade-out');

  setTimeout(() => {
    landing.classList.add('hidden');
    app.classList.remove('hidden');
    // Trigger reflow agar animasi fade-in berjalan
    void app.offsetWidth;
    app.classList.add('visible');
  }, 500);
}

// ==================== NAVIGASI ====================

/**
 * Ganti halaman aktif (Dashboard / Riwayat)
 */
function navigateTo(pageName) {
  document.querySelectorAll('.page').forEach((page) => {
    page.classList.remove('active');
  });
  document.getElementById('page-' + pageName).classList.add('active');

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.page === pageName);
  });

  if (pageName === 'history') {
    renderHistory();
  }
}

// ==================== DESTINASI & TRIP ====================

/**
 * Muat data destinasi trip aktif ke form
 */
function loadDestinationForm() {
  const trip = getActiveTrip();
  if (!trip) return;

  document.getElementById('dest-name').value = trip.destination || '';
  document.getElementById('dest-location').value = trip.location || '';
  document.getElementById('dest-depart').value = trip.departDate || '';
  document.getElementById('dest-return').value = trip.returnDate || '';
}

/**
 * Simpan data destinasi dari form ke trip aktif
 */
function saveDestination(e) {
  e.preventDefault();

  const trip = getActiveTrip();
  if (!trip) return;

  trip.destination = document.getElementById('dest-name').value.trim();
  trip.location = document.getElementById('dest-location').value.trim();
  trip.departDate = document.getElementById('dest-depart').value;
  trip.returnDate = document.getElementById('dest-return').value;
  trip.savedAt = new Date().toISOString();

  saveToStorage();
  renderTripList();
  updateCountdown();
  showToast('✅ Perjalanan berhasil disimpan!');
}

/**
 * Render daftar perjalanan di dashboard
 */
function renderTripList() {
  const listEl = document.getElementById('trip-list');
  listEl.innerHTML = '';

  if (trips.length === 0) {
    listEl.innerHTML = '<li class="itinerary-empty">Belum ada perjalanan</li>';
    return;
  }

  trips.forEach((trip) => {
    const li = document.createElement('li');
    li.className = 'trip-list-item' + (trip.id === activeTripId ? ' active-trip' : '');

    const dateRange = trip.departDate
      ? formatDateRange(trip.departDate, trip.returnDate)
      : 'Tanggal belum diatur';

    li.innerHTML = `
      <div class="trip-list-info">
        <strong>${escapeHtml(trip.destination || 'Perjalanan Baru')}</strong>
        <small>${escapeHtml(trip.location || '-')} · ${dateRange}</small>
      </div>
      <div class="trip-list-actions">
        <button class="btn btn-secondary btn-small" data-action="select" data-id="${trip.id}">
          Pilih
        </button>
        <button class="btn btn-danger btn-small" data-action="delete" data-id="${trip.id}">
          🗑️
        </button>
      </div>
    `;

    listEl.appendChild(li);
  });

  // Event delegation untuk tombol di daftar
  listEl.onclick = handleTripListClick;
}

/**
 * Handler klik pada daftar perjalanan
 */
function handleTripListClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;

  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === 'select') {
    selectTrip(id);
  } else if (action === 'delete') {
    deleteTrip(id);
  }
}

/**
 * Pilih trip aktif dan muat ulang semua data
 */
function selectTrip(id) {
  activeTripId = id;
  saveToStorage();
  refreshDashboard();
}

/**
 * Hapus trip dari daftar
 */
function deleteTrip(id) {
  if (trips.length <= 1) {
    showToast('⚠️ Minimal harus ada satu perjalanan!');
    return;
  }

  if (!confirm('Yakin ingin menghapus perjalanan ini?')) return;

  trips = trips.filter((t) => t.id !== id);

  if (activeTripId === id) {
    activeTripId = trips[0].id;
  }

  saveToStorage();
  refreshDashboard();
}

/**
 * Tambah perjalanan baru
 */
function addNewTrip() {
  const newTrip = createNewTrip();
  trips.push(newTrip);
  activeTripId = newTrip.id;
  saveToStorage();
  refreshDashboard();
  showToast('🆕 Perjalanan baru dibuat!');
}

/**
 * Format rentang tanggal untuk tampilan
 */
function formatDateRange(depart, ret) {
  const options = { day: 'numeric', month: 'short', year: 'numeric' };
  const d1 = new Date(depart).toLocaleDateString('id-ID', options);
  const d2 = ret ? new Date(ret).toLocaleDateString('id-ID', options) : '';
  return d2 ? `${d1} - ${d2}` : d1;
}

// ==================== BUDGET PLANNER ====================

/**
 * Muat nilai budget ke form input
 */
function loadBudgetForm() {
  const trip = getActiveTrip();
  if (!trip) return;

  const fields = ['transport', 'lodging', 'food', 'entertainment', 'other'];
  fields.forEach((field) => {
    const input = document.getElementById('budget-' + field);
    if (input) input.value = trip.budget[field] || '';
  });

  updateBudgetTotal();
}

/**
 * Update budget saat input berubah
 */
function handleBudgetChange(e) {
  const trip = getActiveTrip();
  if (!trip || !e.target.dataset.budget) return;

  const field = e.target.dataset.budget;
  trip.budget[field] = Number(e.target.value) || 0;
  saveToStorage();
  updateBudgetTotal();
}

/**
 * Tampilkan total budget dalam format Rupiah
 */
function updateBudgetTotal() {
  const trip = getActiveTrip();
  const total = calculateBudgetTotal(trip?.budget);
  document.getElementById('budget-total').textContent = formatRupiah(total);
}

// ==================== CHECKLIST ====================

/**
 * Render daftar checklist barang
 */
function renderChecklist() {
  const trip = getActiveTrip();
  const listEl = document.getElementById('checklist-items');
  listEl.innerHTML = '';

  if (!trip || trip.checklist.length === 0) {
    listEl.innerHTML = '<li class="itinerary-empty">Belum ada barang di checklist</li>';
    updatePrepProgress();
    return;
  }

  trip.checklist.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'checklist-item' + (item.done ? ' done' : '');
    li.innerHTML = `
      <input type="checkbox" ${item.done ? 'checked' : ''} data-id="${item.id}">
      <span class="checklist-text">${escapeHtml(item.text)}</span>
      <button class="btn btn-danger btn-small" data-delete-id="${item.id}">🗑️</button>
    `;
    listEl.appendChild(li);
  });

  updatePrepProgress();
}

/**
 * Tambah item baru ke checklist
 */
function addChecklistItem(e) {
  e.preventDefault();

  const trip = getActiveTrip();
  if (!trip) return;

  const input = document.getElementById('checklist-input');
  const text = input.value.trim();
  if (!text) return;

  trip.checklist.push({ id: generateId(), text, done: false });
  input.value = '';
  saveToStorage();
  renderChecklist();
}

/**
 * Handler event pada checklist (toggle & hapus)
 */
function handleChecklistClick(e) {
  const trip = getActiveTrip();
  if (!trip) return;

  // Toggle checkbox
  if (e.target.type === 'checkbox') {
    const item = trip.checklist.find((i) => i.id === e.target.dataset.id);
    if (item) {
      item.done = e.target.checked;
      saveToStorage();
      renderChecklist();
    }
    return;
  }

  // Hapus item
  const deleteBtn = e.target.closest('[data-delete-id]');
  if (deleteBtn) {
    const id = deleteBtn.dataset.deleteId;
    trip.checklist = trip.checklist.filter((i) => i.id !== id);
    saveToStorage();
    renderChecklist();
  }
}

// ==================== ITINERARY ====================

/**
 * Render timeline itinerary
 */
function renderItinerary() {
  const trip = getActiveTrip();
  const container = document.getElementById('itinerary-timeline');
  container.innerHTML = '';

  if (!trip || trip.itinerary.length === 0) {
    container.innerHTML = '<p class="itinerary-empty">Belum ada jadwal. Tambahkan aktivitas perjalananmu!</p>';
    return;
  }

  // Kelompokkan berdasarkan hari
  const grouped = {};
  trip.itinerary.forEach((entry) => {
    if (!grouped[entry.day]) grouped[entry.day] = [];
    grouped[entry.day].push(entry);
  });

  // Urutkan setiap hari berdasarkan jam
  Object.keys(grouped).forEach((day) => {
    grouped[day].sort((a, b) => a.time.localeCompare(b.time));
  });

  Object.keys(grouped).forEach((day) => {
    const dayDiv = document.createElement('div');
    dayDiv.className = 'timeline-day';
    dayDiv.innerHTML = `<div class="timeline-day-title">${escapeHtml(day)}</div>`;

    grouped[day].forEach((entry) => {
      const entryDiv = document.createElement('div');
      entryDiv.className = 'timeline-entry';
      entryDiv.innerHTML = `
        <span class="timeline-time">${formatTime(entry.time)}</span>
        <span class="timeline-activity">${escapeHtml(entry.activity)}</span>
        <button class="timeline-delete" data-id="${entry.id}" title="Hapus">✕</button>
      `;
      dayDiv.appendChild(entryDiv);
    });

    container.appendChild(dayDiv);
  });
}

/**
 * Format jam dari input time (HH:MM)
 */
function formatTime(time) {
  return time ? time.slice(0, 5) : '';
}

/**
 * Tambah jadwal itinerary baru
 */
function addItineraryEntry(e) {
  e.preventDefault();

  const trip = getActiveTrip();
  if (!trip) return;

  const day = document.getElementById('itin-day').value.trim();
  const time = document.getElementById('itin-time').value;
  const activity = document.getElementById('itin-activity').value.trim();

  if (!day || !time || !activity) return;

  trip.itinerary.push({
    id: generateId(),
    day,
    time,
    activity,
  });

  document.getElementById('itin-activity').value = '';
  saveToStorage();
  renderItinerary();
}

/**
 * Hapus entry itinerary
 */
function handleItineraryClick(e) {
  const btn = e.target.closest('.timeline-delete');
  if (!btn) return;

  const trip = getActiveTrip();
  if (!trip) return;

  const id = btn.dataset.id;
  trip.itinerary = trip.itinerary.filter((entry) => entry.id !== id);
  saveToStorage();
  renderItinerary();
}

// ==================== RIWAYAT PERJALANAN ====================

/**
 * Render halaman riwayat perjalanan
 */
function renderHistory() {
  const grid = document.getElementById('history-list');
  const empty = document.getElementById('history-empty');
  grid.innerHTML = '';

  const savedTrips = trips.filter((t) => t.destination);

  if (savedTrips.length === 0) {
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');

  savedTrips.forEach((trip) => {
    const total = calculateBudgetTotal(trip.budget);
    const card = document.createElement('div');
    card.className = 'history-card';
    card.innerHTML = `
      <h3>🗺️ ${escapeHtml(trip.destination)}</h3>
      <p class="location">📍 ${escapeHtml(trip.location)}</p>
      <div class="history-detail">
        <span>📅 ${formatDateRange(trip.departDate, trip.returnDate)}</span>
        <span class="budget-label">💰 ${formatRupiah(total)}</span>
      </div>
      <button class="btn btn-primary btn-block" data-detail-id="${trip.id}">
        👁️ Lihat Detail
      </button>
    `;
    grid.appendChild(card);
  });

  grid.onclick = (e) => {
    const btn = e.target.closest('[data-detail-id]');
    if (btn) showTripDetail(btn.dataset.detailId);
  };
}

/**
 * Tampilkan detail perjalanan dalam modal popup
 */
function showTripDetail(tripId) {
  const trip = trips.find((t) => t.id === tripId);
  if (!trip) return;

  const total = calculateBudgetTotal(trip.budget);
  const doneCount = trip.checklist.filter((i) => i.done).length;
  const prepPercent = trip.checklist.length
    ? Math.round((doneCount / trip.checklist.length) * 100)
    : 0;

  // Bangun HTML itinerary untuk modal
  let itineraryHtml = '<p>Belum ada jadwal</p>';
  if (trip.itinerary.length > 0) {
    const grouped = {};
    trip.itinerary.forEach((entry) => {
      if (!grouped[entry.day]) grouped[entry.day] = [];
      grouped[entry.day].push(entry);
    });

    itineraryHtml = '';
    Object.keys(grouped).forEach((day) => {
      grouped[day].sort((a, b) => a.time.localeCompare(b.time));
      itineraryHtml += `<p><strong>${escapeHtml(day)}</strong></p><ul>`;
      grouped[day].forEach((entry) => {
        itineraryHtml += `<li>${formatTime(entry.time)} - ${escapeHtml(entry.activity)}</li>`;
      });
      itineraryHtml += '</ul>';
    });
  }

  // Bangun HTML checklist untuk modal
  let checklistHtml = '<p>Belum ada checklist</p>';
  if (trip.checklist.length > 0) {
    checklistHtml = '<ul>';
    trip.checklist.forEach((item) => {
      const icon = item.done ? '✅' : '⬜';
      const cls = item.done ? 'check-done' : 'check-pending';
      checklistHtml += `<li class="${cls}">${icon} ${escapeHtml(item.text)}</li>`;
    });
    checklistHtml += '</ul>';
  }

  document.getElementById('modal-title').textContent = trip.destination || 'Detail Perjalanan';
  document.getElementById('modal-body').innerHTML = `
    <div class="modal-section">
      <h3>🗺️ Informasi Destinasi</h3>
      <p><strong>Destinasi:</strong> ${escapeHtml(trip.destination)}</p>
      <p><strong>Lokasi:</strong> ${escapeHtml(trip.location)}</p>
      <p><strong>Tanggal:</strong> ${formatDateRange(trip.departDate, trip.returnDate)}</p>
      <p><strong>Persiapan:</strong> ${prepPercent}% selesai</p>
    </div>
    <div class="modal-section">
      <h3>💰 Budget</h3>
      <p>Transportasi: ${formatRupiah(trip.budget.transport)}</p>
      <p>Penginapan: ${formatRupiah(trip.budget.lodging)}</p>
      <p>Makanan: ${formatRupiah(trip.budget.food)}</p>
      <p>Hiburan: ${formatRupiah(trip.budget.entertainment)}</p>
      <p>Lain-lain: ${formatRupiah(trip.budget.other)}</p>
      <p><strong>Total: ${formatRupiah(total)}</strong></p>
    </div>
    <div class="modal-section">
      <h3>🎒 Checklist Barang</h3>
      ${checklistHtml}
    </div>
    <div class="modal-section">
      <h3>📅 Itinerary</h3>
      ${itineraryHtml}
    </div>
  `;

  openModal();
}

/**
 * Buka modal
 */
function openModal() {
  document.getElementById('modal-overlay').classList.remove('hidden');
}

/**
 * Tutup modal
 */
function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

// ==================== BONUS FITUR ====================

/**
 * Countdown ke tanggal keberangkatan
 */
function updateCountdown() {
  const trip = getActiveTrip();
  const box = document.getElementById('countdown-box');
  const text = document.getElementById('countdown-text');

  if (!trip || !trip.departDate) {
    box.classList.add('hidden');
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const depart = new Date(trip.departDate);
  depart.setHours(0, 0, 0, 0);

  const diffTime = depart - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  box.classList.remove('hidden');

  if (diffDays > 0) {
    text.textContent = `Perjalanan dimulai dalam ${diffDays} hari lagi!`;
  } else if (diffDays === 0) {
    text.textContent = '🎉 Perjalanan dimulai hari ini! Selamat berlibur!';
  } else {
    text.textContent = `Perjalanan sudah berlangsung ${Math.abs(diffDays)} hari yang lalu.`;
  }
}

/**
 * Hitung dan tampilkan progress persiapan checklist
 */
function updatePrepProgress() {
  const trip = getActiveTrip();
  const percentEl = document.getElementById('prep-percent');
  const fillEl = document.getElementById('prep-progress-fill');

  if (!trip || trip.checklist.length === 0) {
    percentEl.textContent = '0% selesai';
    fillEl.style.width = '0%';
    return;
  }

  const done = trip.checklist.filter((i) => i.done).length;
  const percent = Math.round((done / trip.checklist.length) * 100);

  percentEl.textContent = `${percent}% selesai`;
  fillEl.style.width = percent + '%';
}

/**
 * Export ringkasan perjalanan ke file .txt
 */
function exportSummary() {
  const trip = getActiveTrip();
  if (!trip) return;

  const total = calculateBudgetTotal(trip.budget);
  const lines = [];
  const divider = '='.repeat(50);

  lines.push(divider);
  lines.push('       RINGKASAN PERJALANAN - TRIP PLANNER');
  lines.push(divider);
  lines.push('');
  lines.push('DESTINASI');
  lines.push(`  Nama     : ${trip.destination || '-'}`);
  lines.push(`  Lokasi   : ${trip.location || '-'}`);
  lines.push(`  Berangkat: ${trip.departDate || '-'}`);
  lines.push(`  Pulang   : ${trip.returnDate || '-'}`);
  lines.push('');
  lines.push('BUDGET');
  lines.push(`  Transportasi : ${formatRupiah(trip.budget.transport)}`);
  lines.push(`  Penginapan   : ${formatRupiah(trip.budget.lodging)}`);
  lines.push(`  Makanan      : ${formatRupiah(trip.budget.food)}`);
  lines.push(`  Hiburan      : ${formatRupiah(trip.budget.entertainment)}`);
  lines.push(`  Lain-lain    : ${formatRupiah(trip.budget.other)}`);
  lines.push(`  TOTAL        : ${formatRupiah(total)}`);
  lines.push('');
  lines.push('CHECKLIST BARANG');

  if (trip.checklist.length === 0) {
    lines.push('  (kosong)');
  } else {
    trip.checklist.forEach((item) => {
      const status = item.done ? '[✓]' : '[ ]';
      lines.push(`  ${status} ${item.text}`);
    });
  }

  lines.push('');
  lines.push('ITINERARY');

  if (trip.itinerary.length === 0) {
    lines.push('  (kosong)');
  } else {
    const grouped = {};
    trip.itinerary.forEach((entry) => {
      if (!grouped[entry.day]) grouped[entry.day] = [];
      grouped[entry.day].push(entry);
    });

    Object.keys(grouped).forEach((day) => {
      lines.push(`  ${day}`);
      grouped[day]
        .sort((a, b) => a.time.localeCompare(b.time))
        .forEach((entry) => {
          lines.push(`    ${formatTime(entry.time)} - ${entry.activity}`);
        });
    });
  }

  lines.push('');
  lines.push(divider);
  lines.push(`Diekspor pada: ${new Date().toLocaleString('id-ID')}`);
  lines.push(divider);

  // Buat dan unduh file .txt
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const fileName = (trip.destination || 'perjalanan').replace(/\s+/g, '_').toLowerCase();
  a.href = url;
  a.download = `ringkasan_${fileName}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast('📥 Ringkasan berhasil diunduh!');
}

// ==================== HELPER UI ====================

/**
 * Escape HTML untuk mencegah XSS
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Notifikasi toast sederhana
 */
function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
    background: #1e293b; color: #fff; padding: 12px 24px; border-radius: 50px;
    font-size: 0.9rem; font-weight: 500; z-index: 300;
    box-shadow: 0 4px 20px rgba(0,0,0,0.2);
    animation: fadeIn 0.3s ease;
  `;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

/**
 * Refresh seluruh tampilan dashboard
 */
function refreshDashboard() {
  loadDestinationForm();
  loadBudgetForm();
  renderChecklist();
  renderItinerary();
  renderTripList();
  updateCountdown();
  updatePrepProgress();
}

// ==================== INISIALISASI ====================

/**
 * Pasang semua event listener
 */
function initEventListeners() {
  // Landing page
  document.getElementById('btn-start').addEventListener('click', enterApp);

  // Navigasi
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => navigateTo(link.dataset.page));
  });

  // Destinasi
  document.getElementById('destination-form').addEventListener('submit', saveDestination);

  // Budget - auto-save saat input berubah
  document.querySelectorAll('[data-budget]').forEach((input) => {
    input.addEventListener('input', handleBudgetChange);
  });

  // Checklist
  document.getElementById('checklist-form').addEventListener('submit', addChecklistItem);
  document.getElementById('checklist-items').addEventListener('click', handleChecklistClick);

  // Itinerary
  document.getElementById('itinerary-form').addEventListener('submit', addItineraryEntry);
  document.getElementById('itinerary-timeline').addEventListener('click', handleItineraryClick);

  // Export
  document.getElementById('btn-export').addEventListener('click', exportSummary);

  // Modal
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  // Tambah perjalanan baru
  document.getElementById('btn-new-trip').addEventListener('click', addNewTrip);
}

/**
 * Jalankan aplikasi saat DOM siap
 */
function init() {
  showRandomQuote();
  loadFromStorage();
  initEventListeners();
  refreshDashboard();
}

// Mulai aplikasi
document.addEventListener('DOMContentLoaded', init);
