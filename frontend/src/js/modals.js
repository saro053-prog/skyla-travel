import confetti from 'canvas-confetti';
import { icon } from './icons.js';
import { escapeHtml } from './sections.js';
import { formatINR } from '../utils/currency.js';
import { sound } from '../utils/soundEngine.js';
import {
  createBooking,
  sendAIChat,
  fetchSavedTrips,
  deleteSavedTrip,
  fetchDatabaseInspector
} from './api.js';

/* =========================================================
   1. EXPEDITION BOOKING MODAL
========================================================= */
export function initBookingModal() {
  const modal = document.getElementById('booking-modal');
  const closeBtn = document.getElementById('booking-close-btn');
  const formView = document.getElementById('booking-form-view');
  const successView = document.getElementById('booking-success-view');
  const interestBox = document.getElementById('booking-interest-box');
  const interestText = document.getElementById('booking-interest-text');
  const form = document.getElementById('booking-form');
  const codeEl = document.getElementById('booking-conf-code');
  const doneBtn = document.getElementById('booking-done-btn');

  let currentInterest = 'Bespoke Global Expedition Consultation';

  function open(interest = 'Bespoke Global Expedition Consultation') {
    currentInterest = interest;
    interestText.textContent = interest;
    interestBox.classList.toggle('hidden', !interest);
    formView.classList.remove('hidden');
    successView.classList.add('hidden');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function close() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  closeBtn.addEventListener('click', close);
  doneBtn.addEventListener('click', () => {
    form.reset();
    close();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fullName = document.getElementById('book-name').value.trim();
    const email = document.getElementById('book-email').value.trim();
    const phone = document.getElementById('book-phone').value.trim();
    const preferredDate = document.getElementById('book-date').value;
    const transitMode = document.getElementById('book-transit').value;
    const notes = document.getElementById('book-notes').value.trim();

    if (!fullName || !email) return;

    sound.playChime();
    const code = `SKYLA-${Math.floor(100000 + Math.random() * 900000)}`;
    codeEl.textContent = code;
    formView.classList.add('hidden');
    successView.classList.remove('hidden');

    try {
      await createBooking({
        fullName,
        email,
        phone,
        preferredDate,
        transitMode,
        notes,
        confirmationCode: code,
        destination: currentInterest
      });
    } catch (err) {
      console.warn('Booking insertion error:', err);
    }

    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#D4A64A', '#F5D58A', '#FFFFFF']
      });
    } catch {
      // ignore confetti fallback
    }
  });

  return { open, close };
}

/* =========================================================
   2. AI TRAVEL ASSISTANT MODAL
========================================================= */
export function initAIAssistant() {
  const modal = document.getElementById('ai-modal');
  const openBtn = document.getElementById('ai-fab-btn');
  const closeBtn = document.getElementById('ai-close-btn');
  const messagesEl = document.getElementById('ai-messages');
  const form = document.getElementById('ai-form');
  const input = document.getElementById('ai-input');

  const QUICK_PROMPTS = [
    "I have 5 days in Japan from India, luxury travel, love food and authentic culture.",
    "Plan 3 days in Switzerland focusing on private alpine rail and panoramic lakes.",
    "Weekend in Rome for a couple, interested in private tours and Michelin dining.",
    "7 days in Iceland exploring private glaciers, geothermal springs and aurora."
  ];

  let isLoading = false;
  let messages = [
    {
      role: 'assistant',
      content: "Welcome to SKYLA AI TRAVELS. I am your personal AI travel assistant. Tell me where you want to go, how many days you have, and your travel style, and I will help plan your trip and estimate the budget.",
      actions: QUICK_PROMPTS
    }
  ];

  function renderMessages() {
    messagesEl.innerHTML = messages.map((msg) => `
      <div class="flex items-start gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}">
        ${msg.role === 'assistant' ? `
          <div class="w-8 h-8 rounded-lg bg-[#D4A64A]/10 border border-[#D4A64A]/30 flex items-center justify-center text-[#D4A64A] shrink-0 mt-1">
            ${icon('bot', 'w-4 h-4')}
          </div>
        ` : ''}
        <div class="max-w-[85%] rounded-2xl p-4 space-y-3 ${
          msg.role === 'user'
            ? 'bg-gradient-to-r from-[#D4A64A] to-[#F5D58A] text-[#050505] font-semibold text-sm rounded-tr-none shadow-md'
            : 'bg-[#050505] border border-[#D4A64A]/25 text-[#FDFBF7] text-xs sm:text-sm font-light rounded-tl-none'
        }">
          <div class="whitespace-pre-wrap leading-relaxed">${escapeHtml(msg.content)}</div>
          ${msg.trip ? `
            <div class="mt-3 p-3.5 rounded-xl bg-[#101010] border border-[#D4A64A]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <div class="text-[11px] font-mono uppercase text-[#D4A64A] font-semibold">Optimized Candidate Generated</div>
                <div class="text-sm font-bold text-[#FDFBF7] mt-0.5">${msg.trip.duration_days} Days in ${escapeHtml(msg.trip.country_name)} (${formatINR(msg.trip.total_cost_usd || 3200)})</div>
              </div>
              <button data-ai-explore="true" class="px-4 py-2 rounded-lg bg-gradient-to-r from-[#D4A64A] to-[#F5D58A] text-[#050505] text-xs font-bold flex items-center gap-1.5 hover:opacity-95 shadow-md shrink-0 cursor-pointer">
                <span>View Expeditions</span>
                ${icon('arrow-right', 'w-3.5 h-3.5')}
              </button>
            </div>
          ` : ''}
          ${msg.actions && msg.actions.length ? `
            <div class="flex flex-wrap gap-2 pt-2">
              ${msg.actions.map((a) => `
                <button data-ai-prompt="${escapeHtml(a)}" class="text-left text-[11px] px-3 py-1.5 rounded-full bg-[#101010] hover:bg-[#1A1A1A] text-[#F5D58A] border border-[#D4A64A]/30 transition-all cursor-pointer">
                  ${escapeHtml(a)}
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    `).join('') + (isLoading ? `
      <div class="flex items-center gap-3 text-xs font-mono text-[#D4A64A] animate-pulse">
        ${icon('sparkles', 'w-4 h-4')}
        <span>SKYLA AI Travel Assistant is preparing your travel plan...</span>
      </div>
    ` : '');

    messagesEl.querySelectorAll('[data-ai-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => handleSend(btn.getAttribute('data-ai-prompt')));
    });

    messagesEl.querySelectorAll('[data-ai-explore]').forEach((btn) => {
      btn.addEventListener('click', () => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        const el = document.getElementById('catalogue');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    });

    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  async function handleSend(text) {
    const query = (text || input.value).trim();
    if (!query || isLoading) return;

    messages.push({ role: 'user', content: query });
    input.value = '';
    isLoading = true;
    renderMessages();

    try {
      const historyPayload = messages.map(m => ({ role: m.role, content: m.content }));
      const response = await sendAIChat(query, historyPayload, 'japan');
      messages.push({
        role: 'assistant',
        content: response.reply,
        actions: response.suggested_actions,
        trip: response.recommended_trip
      });
    } catch {
      messages.push({
        role: 'assistant',
        content: "I apologize, I encountered a temporary network delay. Please explore our curated packages in the Expedition Catalogue or book directly."
      });
    } finally {
      isLoading = false;
      renderMessages();
    }
  }

  openBtn.addEventListener('click', () => {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderMessages();
  });

  closeBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSend();
  });
}

/* =========================================================
   3. SAVED TRIPS DRAWER
========================================================= */
export function initSavedTripsDrawer() {
  const drawer = document.getElementById('trips-drawer');
  const closeBtn = document.getElementById('trips-close-btn');
  const listEl = document.getElementById('trips-list');
  const subtitleEl = document.getElementById('trips-subtitle');
  const desktopTrigger = document.getElementById('nav-saved-btn');
  const mobileTrigger = document.getElementById('mobile-saved-btn');
  const desktopBadge = document.getElementById('nav-saved-badge');
  const mobileBadge = document.getElementById('mobile-saved-badge');

  let trips = [];

  function updateBadges() {
    [desktopBadge, mobileBadge].forEach((b) => {
      if (!b) return;
      if (trips.length > 0) {
        b.textContent = String(trips.length);
        b.classList.remove('hidden');
        b.classList.add('flex');
      } else {
        b.classList.add('hidden');
        b.classList.remove('flex');
      }
    });
  }

  function render() {
    subtitleEl.textContent = `${trips.length} Saved Travel Plans`;
    if (trips.length === 0) {
      listEl.innerHTML = `
        <div class="text-center py-20 space-y-3">
          <div class="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-zinc-500">
            ${icon('compass', 'w-7 h-7')}
          </div>
          <h4 class="text-white font-medium text-sm">No Saved Expeditions Yet</h4>
          <p class="text-xs text-zinc-500 max-w-xs mx-auto font-light">
            Explore our Expedition Catalogue or consult with the AI Travel Assistant to curate and store your travel plans.
          </p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = trips.map((trip) => `
      <div class="p-4 rounded-2xl bg-[#101010] border border-[#D4A64A]/20 hover:border-[#D4A64A]/50 transition-all space-y-3">
        <div class="flex justify-between items-start gap-2">
          <div>
            <h4 class="font-serif text-base font-bold text-white leading-tight">${escapeHtml(trip.trip_name)}</h4>
            <p class="text-xs text-[#D4A64A] font-mono mt-0.5">${escapeHtml(trip.destination_country)} • ${trip.duration_days} Days</p>
          </div>
          <span class="px-2 py-0.5 rounded bg-[#D4A64A]/15 text-[#F5D58A] text-[10px] font-mono uppercase font-bold">${escapeHtml(trip.budget_tier)}</span>
        </div>
        <div class="flex items-center justify-between text-xs text-zinc-400 font-mono">
          <span>${trip.travelers} Traveler${trip.travelers > 1 ? 's' : ''}</span>
          <span class="text-[#F5D58A] font-bold">${formatINR(trip.total_budget_usd)}</span>
        </div>
        <div class="flex items-center gap-2 pt-2 border-t border-white/5">
          <button data-export-trip="${trip.id}" class="flex-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-mono flex items-center justify-center gap-1.5 cursor-pointer">
            ${icon('download', 'w-3.5 h-3.5')}
            <span>Export JSON</span>
          </button>
          <button data-delete-trip="${trip.id}" class="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer" title="Delete Trip">
            ${icon('trash', 'w-3.5 h-3.5')}
          </button>
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-export-trip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trip = trips.find(t => t.id === btn.getAttribute('data-export-trip'));
        if (!trip) return;
        const blob = new Blob([JSON.stringify(trip, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${trip.trip_name.replace(/\s+/g, '_')}_SKYLA_Itinerary.json`;
        a.click();
        URL.revokeObjectURL(url);
      });
    });

    listEl.querySelectorAll('[data-delete-trip]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-delete-trip');
        await deleteSavedTrip(id);
        trips = trips.filter(t => t.id !== id);
        updateBadges();
        render();
      });
    });
  }

  async function open() {
    drawer.classList.remove('hidden');
    drawer.classList.add('flex');
    trips = await fetchSavedTrips();
    updateBadges();
    render();
  }

  function close() {
    drawer.classList.add('hidden');
    drawer.classList.remove('flex');
  }

  desktopTrigger.addEventListener('click', open);
  mobileTrigger.addEventListener('click', open);
  closeBtn.addEventListener('click', close);

  fetchSavedTrips().then((data) => {
    trips = data;
    updateBadges();
  });
}

/* =========================================================
   4. ADMIN DATABASE INSPECTOR MODAL (CTRL + SHIFT + A)
========================================================= */
export function initDatabaseInspector() {
  const modal = document.getElementById('db-modal');
  const gateView = document.getElementById('db-gate-view');
  const consoleView = document.getElementById('db-console-view');
  const gateCloseBtn = document.getElementById('db-gate-close');
  const consoleCloseBtn = document.getElementById('db-console-close');
  const authForm = document.getElementById('db-auth-form');
  const passInput = document.getElementById('db-password');
  const authError = document.getElementById('db-auth-error');
  const refreshBtn = document.getElementById('db-refresh-btn');
  const sidebarEl = document.getElementById('db-sidebar');
  const searchInput = document.getElementById('db-search');
  const tableEl = document.getElementById('db-table');
  const countLabel = document.getElementById('db-count-label');
  const toastEl = document.getElementById('dev-toast');

  const ADMIN_PASSWORDS = ['admin', 'skyla2026', 'admin123', 'skyla@admin'];
  let isAuthenticated = false;
  let data = null;
  let activeTable = 'countries';
  let searchQuery = '';

  const TABLE_KEYS = [
    { id: 'countries', label: 'Countries Collection' },
    { id: 'cities', label: 'Cities Collection' },
    { id: 'attractions', label: 'Attractions Collection' },
    { id: 'accommodations', label: 'Hotels Collection' },
    { id: 'food_options', label: 'Dining Collection' },
    { id: 'transport_options', label: 'Transit Collection' },
    { id: 'saved_trips', label: 'Saved Trips Collection' },
    { id: 'bookings', label: 'Client Bookings Collection' },
    { id: 'reviews', label: 'Traveler Reviews Collection' }
  ];

  async function loadData() {
    try {
      data = await fetchDatabaseInspector('all');
      renderConsole();
    } catch (err) {
      console.error(err);
    }
  }

  function renderConsole() {
    sidebarEl.innerHTML = TABLE_KEYS.map((t) => {
      const count = data?.tables_summary?.[t.id] ?? '-';
      const isSelected = activeTable === t.id;
      return `
        <button data-db-table="${t.id}" class="w-full text-left px-3 py-2.5 rounded-xl text-xs font-mono flex items-center justify-between transition-all cursor-pointer ${
          isSelected
            ? 'bg-gradient-to-r from-[#D4A64A] to-[#F5D58A] text-[#050505] font-bold shadow-md'
            : 'text-zinc-400 hover:bg-white/5 hover:text-white'
        }">
          <span class="truncate">${t.label}</span>
          <span class="px-1.5 py-0.5 rounded text-[10px] ${isSelected ? 'bg-[#050505]/20 text-[#050505]' : 'bg-white/10 text-zinc-400'}">${count}</span>
        </button>
      `;
    }).join('');

    sidebarEl.querySelectorAll('[data-db-table]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTable = btn.getAttribute('data-db-table');
        renderConsole();
      });
    });

    const currentRecords = data?.records?.[activeTable] || [];
    const filtered = currentRecords.filter(rec =>
      JSON.stringify(rec).toLowerCase().includes(searchQuery.toLowerCase())
    );
    countLabel.textContent = `${filtered.length} records shown`;

    if (filtered.length === 0) {
      tableEl.innerHTML = '<div class="p-8 text-center text-zinc-500 font-mono text-xs">No records found in this collection.</div>';
      return;
    }

    const columns = Object.keys(filtered[0]);
    tableEl.innerHTML = `
      <table class="w-full text-left border-collapse text-xs font-mono">
        <thead class="bg-[#050505] text-[#D4A64A] sticky top-0 border-b border-[#D4A64A]/20">
          <tr>
            ${columns.map(col => `<th class="p-3 uppercase tracking-wider whitespace-nowrap">${escapeHtml(col)}</th>`).join('')}
          </tr>
        </thead>
        <tbody class="divide-y divide-white/5 text-zinc-300">
          ${filtered.map(rec => `
            <tr class="hover:bg-white/[0.03]">
              ${columns.map(col => {
                const val = typeof rec[col] === 'object' ? JSON.stringify(rec[col]) : String(rec[col] ?? '');
                return `<td class="p-3 max-w-[260px] truncate">${escapeHtml(val)}</td>`;
              }).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function toggleModal() {
    if (modal.classList.contains('hidden')) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      if (isAuthenticated) {
        gateView.classList.add('hidden');
        consoleView.classList.remove('hidden');
        loadData();
      } else {
        gateView.classList.remove('hidden');
        consoleView.classList.add('hidden');
        setTimeout(() => passInput.focus(), 50);
      }
      toastEl.classList.remove('hidden');
      toastEl.classList.add('flex');
      setTimeout(() => {
        toastEl.classList.add('hidden');
        toastEl.classList.remove('flex');
      }, 4500);
    } else {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function close() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  gateCloseBtn.addEventListener('click', close);
  consoleCloseBtn.addEventListener('click', close);
  refreshBtn.addEventListener('click', loadData);
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderConsole();
  });

  authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = passInput.value.trim();
    if (ADMIN_PASSWORDS.includes(val.toLowerCase()) || ADMIN_PASSWORDS.includes(val)) {
      isAuthenticated = true;
      authError.classList.add('hidden');
      gateView.classList.add('hidden');
      consoleView.classList.remove('hidden');
      loadData();
    } else {
      authError.classList.remove('hidden');
    }
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
      e.preventDefault();
      toggleModal();
    }
  });
}
