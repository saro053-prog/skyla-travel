import { icon } from './icons.js';
import {
  DESTINATION_PLAYLIST,
  ODYSSEY_SCENES,
  FLEET_OPTIONS,
  INTERIOR_SUITES,
  BESPOKE_ADDONS,
  CATALOGUE_DATA,
  TERRAIN_TABS,
  COMPARATOR_DESTINATIONS,
  FALLBACK_REVIEWS
} from './data.js';
import { formatINR } from '../utils/currency.js';
import { sound } from '../utils/soundEngine.js';
import { fetchReviews, createReview } from './api.js';

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* =========================================================
   1. CINEMATIC 4K DUAL-BUFFER HERO ENGINE
========================================================= */
export function initHero({ onExploreWorld }) {
  let currentIndex = 0;
  let isPlaying = true;
  let activeBuffer = 0;
  let autoTimer = null;

  const v0 = document.getElementById('hero-video-0');
  const v1 = document.getElementById('hero-video-1');
  const flagEl = document.getElementById('hero-flag');
  const flightEl = document.getElementById('hero-flight');
  const coordsEl = document.getElementById('hero-coords');
  const countryEl = document.getElementById('hero-country');
  const landmarkEl = document.getElementById('hero-landmark');
  const captionEl = document.getElementById('hero-caption');
  const countEl = document.getElementById('hero-count');
  const totalEl = document.getElementById('hero-total');
  const progressEl = document.getElementById('hero-progress');
  const playToggleBtn = document.getElementById('hero-play-toggle');
  const prevBtn = document.getElementById('hero-prev');
  const nextBtn = document.getElementById('hero-next');
  const railEl = document.getElementById('hero-rail');
  const planBtn = document.getElementById('hero-plan-btn');
  const exploreBtn = document.getElementById('hero-explore-btn');

  if (!v0 || !v1) return;

  totalEl.textContent = String(DESTINATION_PLAYLIST.length).padStart(2, '0');

  function resetProgressAnimation() {
    progressEl.classList.remove('animate-clipProgress');
    progressEl.style.width = '';
    void progressEl.offsetWidth;
    if (isPlaying) {
      progressEl.classList.add('animate-clipProgress');
    } else {
      progressEl.style.width = '100%';
    }
  }

  function renderRail() {
    railEl.innerHTML = DESTINATION_PLAYLIST.map((dest, idx) => {
      const isActive = idx === currentIndex;
      return `
        <button
          data-hero-idx="${idx}"
          class="group relative shrink-0 rounded-xl overflow-hidden text-left transition-all duration-300 cursor-pointer flex items-center gap-2.5 p-1.5 border ${
            isActive
              ? 'w-44 sm:w-52 bg-white/10 border-[#D4A64A] shadow-[0_0_20px_rgba(212,166,74,0.3)] ring-1 ring-[#D4A64A]'
              : 'w-28 sm:w-36 bg-black/60 border-white/10 hover:border-white/25 hover:bg-white/5 opacity-70 hover:opacity-100'
          }"
        >
          <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-lg overflow-hidden shrink-0 relative bg-zinc-900">
            <img
              src="${dest.posterUrl}"
              alt="${escapeHtml(dest.shortName)}"
              onerror="this.src='/videos/london_4k.jpg'"
              class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              loading="lazy"
            />
            ${isActive ? '<div class="absolute inset-0 bg-[#D4A64A]/20 mix-blend-overlay"></div>' : ''}
          </div>
          <div class="overflow-hidden pr-1">
            <div class="flex items-center gap-1">
              <span class="text-xs">${dest.flag}</span>
              <span class="text-xs font-mono font-bold truncate ${isActive ? 'text-[#D4A64A]' : 'text-zinc-300 group-hover:text-white'}">
                ${escapeHtml(dest.shortName)}
              </span>
            </div>
            <span class="text-[10px] font-mono text-zinc-500 block truncate">
              ${escapeHtml(dest.flightCode.split('•')[0].trim())}
            </span>
          </div>
          ${isActive ? '<div class="absolute bottom-0 left-0 right-0 h-0.5 bg-[#D4A64A]"></div>' : ''}
        </button>
      `;
    }).join('');

    railEl.querySelectorAll('[data-hero-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-hero-idx'));
        if (idx === currentIndex) return;
        sound.playClick();
        goTo(idx);
      });
    });

    const activeCard = railEl.children[currentIndex];
    if (activeCard) {
      const targetLeft = activeCard.offsetLeft - railEl.clientWidth / 2 + activeCard.clientWidth / 2;
      railEl.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }

  function updateUI(skipVideoSwap = false) {
    const dest = DESTINATION_PLAYLIST[currentIndex];
    flagEl.textContent = dest.flag;
    flightEl.textContent = dest.flightCode;
    coordsEl.textContent = dest.coordinates;
    countryEl.textContent = dest.country;
    landmarkEl.textContent = dest.landmark;
    captionEl.textContent = dest.caption;
    countEl.textContent = String(currentIndex + 1).padStart(2, '0');
    playToggleBtn.innerHTML = icon(isPlaying ? 'pause' : 'play', 'w-3.5 h-3.5');
    playToggleBtn.title = isPlaying ? 'Pause Rotation' : 'Resume Auto-Rotation';

    renderRail();
    resetProgressAnimation();

    if (!skipVideoSwap) {
      if (activeBuffer === 0) {
        v1.src = dest.videoUrl;
        v1.muted = true;
        v1.play().catch(() => {});
      } else {
        v0.src = dest.videoUrl;
        v0.muted = true;
        v0.play().catch(() => {});
      }
    }
  }

  v0.addEventListener('canplay', () => {
    if (activeBuffer === 0 && v0.classList.contains('opacity-0')) {
      v0.classList.remove('opacity-0');
      v0.classList.add('opacity-100');
    }
  });

  v0.addEventListener('playing', () => {
    v0.classList.remove('opacity-0');
    v0.classList.add('opacity-100');
    if (activeBuffer === 1) {
      activeBuffer = 0;
      v0.classList.remove('z-0');
      v0.classList.add('z-10');
      v1.classList.remove('opacity-100', 'z-10');
      v1.classList.add('opacity-0', 'z-0');
      setTimeout(() => { if (activeBuffer === 0) v1.pause(); }, 650);
    }
  });

  v1.addEventListener('playing', () => {
    if (activeBuffer === 0) {
      activeBuffer = 1;
      v1.classList.remove('opacity-0', 'z-0');
      v1.classList.add('opacity-100', 'z-10');
      v0.classList.remove('opacity-100', 'z-10');
      v0.classList.add('opacity-0', 'z-0');
      setTimeout(() => { if (activeBuffer === 1) v0.pause(); }, 650);
    }
  });

  function startAutoTimer() {
    clearInterval(autoTimer);
    if (isPlaying) {
      autoTimer = setInterval(() => {
        currentIndex = (currentIndex + 1) % DESTINATION_PLAYLIST.length;
        updateUI();
      }, 6000);
    }
  }

  function goTo(idx) {
    currentIndex = idx;
    updateUI();
    startAutoTimer();
  }

  playToggleBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    playToggleBtn.innerHTML = icon(isPlaying ? 'pause' : 'play', 'w-3.5 h-3.5');
    resetProgressAnimation();
    startAutoTimer();
  });

  prevBtn.addEventListener('click', () => {
    sound.playClick();
    goTo((currentIndex - 1 + DESTINATION_PLAYLIST.length) % DESTINATION_PLAYLIST.length);
  });

  nextBtn.addEventListener('click', () => {
    sound.playClick();
    goTo((currentIndex + 1) % DESTINATION_PLAYLIST.length);
  });

  planBtn.addEventListener('click', () => {
    sound.playClick();
    onExploreWorld();
  });

  exploreBtn.addEventListener('click', () => {
    sound.playClick();
    onExploreWorld();
  });

  // Initial load (fade in video smoothly on ready, no mismatched poster flash)
  v0.muted = true;
  if (v0.readyState >= 3) {
    v0.classList.remove('opacity-0');
    v0.classList.add('opacity-100');
  }
  v0.play().catch(() => {});
  updateUI(true);
  startAutoTimer();
}

/* =========================================================
   2. THE 8-STAGE ODYSSEY CHRONICLES
========================================================= */
export function initOdyssey({ onOpenConcierge }) {
  let currentIdx = 0;

  const counterEl = document.getElementById('odyssey-counter');
  const pillsEl = document.getElementById('odyssey-pills');
  const spotlightEl = document.getElementById('odyssey-spotlight');
  const prevBtn = document.getElementById('odyssey-prev');
  const nextBtn = document.getElementById('odyssey-next');

  if (!pillsEl || !spotlightEl) return;

  function render() {
    const scene = ODYSSEY_SCENES[currentIdx];
    counterEl.textContent = `${String(currentIdx + 1).padStart(2, '0')} / ${String(ODYSSEY_SCENES.length).padStart(2, '0')}`;

    pillsEl.innerHTML = ODYSSEY_SCENES.map((s, idx) => {
      const isSelected = idx === currentIdx;
      return `
        <button
          data-odyssey-idx="${idx}"
          class="flex flex-col text-left px-4 py-3 rounded-xl border shrink-0 transition-all cursor-pointer ${
            isSelected
              ? 'bg-gradient-to-r from-[#D4A64A] to-[#F5D58A] text-[#050505] border-[#D4A64A] font-bold shadow-[0_0_15px_rgba(212,166,74,0.3)] scale-[1.02]'
              : 'bg-[#101010] hover:bg-[#1A1A1A] border-[#D4A64A]/20 text-[#E8D8B8]/70 hover:text-[#FDFBF7]'
          }"
        >
          <span class="text-[10px] font-mono tracking-widest ${isSelected ? 'text-[#050505] font-bold' : 'text-[#D4A64A]'}">${s.step}</span>
          <span class="text-xs font-serif font-bold whitespace-nowrap mt-0.5">${s.country}</span>
        </button>
      `;
    }).join('');

    pillsEl.querySelectorAll('[data-odyssey-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        currentIdx = Number(btn.getAttribute('data-odyssey-idx'));
        render();
      });
    });

    spotlightEl.innerHTML = `
      <div class="lg:col-span-6 relative rounded-2xl overflow-hidden group shadow-2xl border border-[#D4A64A]/30">
        <img
          src="${scene.image}"
          alt="${escapeHtml(scene.title)}"
          onerror="this.onerror=null;this.src='/videos/london_4k.jpg'"
          class="w-full h-80 sm:h-[420px] object-cover object-center filter brightness-95 group-hover:scale-105 transition-transform duration-700"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent pointer-events-none"></div>
        <div class="absolute top-4 left-4 z-10 flex items-center gap-2">
          <span class="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-[#D4A64A]/50 text-[10px] font-mono text-[#F5D58A] uppercase font-bold">${scene.badge}</span>
          <span class="px-2.5 py-1 rounded-full bg-[#101010]/80 backdrop-blur-md border border-[#D4A64A]/40 text-[10px] font-mono text-[#D4A64A] font-bold">${scene.safetyTier}</span>
        </div>
        <div class="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between font-mono text-[11px] text-[#FDFBF7] bg-black/70 backdrop-blur-md p-3 rounded-xl border border-[#D4A64A]/30">
          <div class="flex items-center gap-1.5">
            ${icon('map-pin', 'w-3.5 h-3.5 text-[#D4A64A]')}
            <span>${scene.coordinates}</span>
          </div>
          <span class="text-[#F5D58A] font-bold">${scene.elevation}</span>
        </div>
      </div>

      <div class="lg:col-span-6 flex flex-col justify-between space-y-6">
        <div>
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4A64A]/10 border border-[#D4A64A]/30 text-[#D4A64A] text-[10px] font-mono tracking-widest uppercase mb-3">
            ${icon('compass', 'w-3 h-3 text-[#D4A64A]')}
            <span>${scene.step} • ${scene.location}</span>
          </div>
          <h3 class="text-2xl sm:text-4xl font-serif font-black tracking-tight text-[#FDFBF7] uppercase leading-tight">${scene.title}</h3>
          <h4 class="text-xs sm:text-sm font-mono text-[#F5D58A] uppercase tracking-wider mt-1 font-semibold">${scene.subtitle}</h4>
          <p class="text-sm text-[#E8D8B8]/90 font-light leading-relaxed mt-4">${scene.description}</p>
        </div>

        <div class="grid grid-cols-3 gap-3 pt-2">
          <div class="p-3 rounded-xl bg-[#050505] border border-[#D4A64A]/20 text-center">
            <div class="flex justify-center mb-1">${icon('thermometer', 'w-4 h-4 text-[#D4A64A]')}</div>
            <span class="text-[10px] font-mono text-zinc-400 block uppercase">WEATHER</span>
            <span class="text-xs sm:text-sm font-mono text-[#FDFBF7] font-bold mt-0.5 block">${scene.temperature}</span>
          </div>
          <div class="p-3 rounded-xl bg-[#050505] border border-[#D4A64A]/20 text-center">
            <div class="flex justify-center mb-1">${icon('wind', 'w-4 h-4 text-[#F5D58A]')}</div>
            <span class="text-[10px] font-mono text-zinc-400 block uppercase">WIND</span>
            <span class="text-xs sm:text-sm font-mono text-[#F5D58A] font-bold mt-0.5 block">${scene.windSpeed}</span>
          </div>
          <div class="p-3 rounded-xl bg-[#050505] border border-[#D4A64A]/20 text-center">
            <div class="flex justify-center mb-1">${icon('mountain', 'w-4 h-4 text-[#D4A64A]')}</div>
            <span class="text-[10px] font-mono text-zinc-400 block uppercase">HEIGHT</span>
            <span class="text-xs sm:text-sm font-mono text-[#FDFBF7] font-bold mt-0.5 block">${scene.elevation.split(' ')[0]}</span>
          </div>
        </div>

        <div class="bg-[#050505] border border-[#D4A64A]/20 rounded-2xl p-4">
          <span class="text-[10px] font-mono uppercase text-[#D4A64A] tracking-wider block mb-2 font-semibold">STAGE KEY METRICS:</span>
          <div class="grid grid-cols-3 gap-2">
            ${scene.telemetryHighlights.map((stat) => `
              <div class="text-left">
                <span class="text-[10px] text-zinc-400 font-mono block">${stat.label}</span>
                <span class="text-xs font-mono text-[#F5D58A] font-bold block">${stat.value}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-3 pt-2">
          <button id="odyssey-consult-btn" class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#D4A64A] via-[#F5D58A] to-[#D4A64A] text-[#050505] font-bold text-xs font-mono uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(212,166,74,0.3)] hover:opacity-95 transition-all cursor-pointer active:scale-95">
            <span>BOOK THIS TRIP</span>
            ${icon('arrow-right', 'w-4 h-4')}
          </button>
          <button id="odyssey-next-inline" class="px-4 py-3 rounded-xl border border-[#D4A64A]/30 hover:border-[#D4A64A] bg-[#050505] text-xs font-mono text-[#E8D8B8] hover:text-[#FDFBF7] transition-all cursor-pointer">
            <span>NEXT PLACE</span>
          </button>
        </div>
      </div>
    `;

    document.getElementById('odyssey-consult-btn').addEventListener('click', () => {
      sound.playChime();
      onOpenConcierge(`8-Stage Grand Tour: ${scene.title}`);
    });
    document.getElementById('odyssey-next-inline').addEventListener('click', () => {
      sound.playClick();
      currentIdx = (currentIdx + 1) % ODYSSEY_SCENES.length;
      render();
    });
  }

  prevBtn.addEventListener('click', () => {
    sound.playClick();
    currentIdx = (currentIdx - 1 + ODYSSEY_SCENES.length) % ODYSSEY_SCENES.length;
    render();
  });

  nextBtn.addEventListener('click', () => {
    sound.playClick();
    currentIdx = (currentIdx + 1) % ODYSSEY_SCENES.length;
    render();
  });

  render();
}

/* =========================================================
   3. BESPOKE AVIATION & SUPERYACHT CONFIGURATOR
========================================================= */
export function initConfigurator({ onOpenConcierge }) {
  let selectedVesselId = 'g700';
  let selectedSuiteId = 'executive';
  let selectedAddons = ['michelin', 'heli'];

  const vesselsEl = document.getElementById('config-vessels');
  const suitesEl = document.getElementById('config-suites');
  const addonsEl = document.getElementById('config-addons');
  const summaryEl = document.getElementById('config-summary');

  if (!vesselsEl || !suitesEl || !addonsEl || !summaryEl) return;

  function render() {
    const vessel = FLEET_OPTIONS.find(v => v.id === selectedVesselId) || FLEET_OPTIONS[0];
    const suite = INTERIOR_SUITES.find(s => s.id === selectedSuiteId) || INTERIOR_SUITES[0];
    const addonCost = selectedAddons.reduce((acc, id) => {
      const a = BESPOKE_ADDONS.find(x => x.id === id);
      return acc + (a ? a.cost : 0);
    }, 0);
    const totalEstimate = vessel.baseValuationUsd + suite.surcharge + addonCost;

    vesselsEl.innerHTML = FLEET_OPTIONS.map((v) => {
      const isSelected = v.id === selectedVesselId;
      return `
        <div data-vessel-id="${v.id}" class="rounded-2xl border p-4 transition-all duration-300 cursor-pointer flex flex-col justify-between backdrop-blur-md ${
          isSelected
            ? 'bg-[#101010] border-[#D4A64A] shadow-[0_0_25px_rgba(212,166,74,0.3)] ring-1 ring-[#D4A64A] scale-[1.02]'
            : 'bg-[#101010]/60 hover:bg-[#181818] border-[#D4A64A]/20 hover:border-[#D4A64A]/50'
        }">
          <div class="relative rounded-xl overflow-hidden h-36 mb-3 border border-[#D4A64A]/20">
            <img src="${v.image}" alt="${escapeHtml(v.name)}" onerror="this.onerror=null;this.src='/videos/london_4k.jpg'" class="w-full h-full object-cover filter brightness-90" />
            <div class="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 backdrop-blur-md text-[9px] font-mono text-[#F5D58A] uppercase border border-[#D4A64A]/40 font-bold">${v.category}</div>
          </div>
          <div>
            <h4 class="text-sm font-serif font-bold text-white tracking-tight leading-snug">${v.name}</h4>
            <div class="mt-3 grid grid-cols-2 gap-2 text-[10px] font-mono text-[#E8D8B8]/70 border-t border-[#D4A64A]/15 pt-2">
              <div><span class="text-zinc-500 block text-[9px]">RANGE</span><span class="text-[#FDFBF7] font-semibold">${v.rangeNm.toLocaleString()} nm</span></div>
              <div><span class="text-zinc-500 block text-[9px]">VELOCITY</span><span class="text-[#FDFBF7] font-semibold">${v.speed.split(' ')[0]}</span></div>
            </div>
          </div>
          <div class="mt-4 pt-3 border-t border-[#D4A64A]/20 flex items-center justify-between">
            <span class="text-xs font-mono text-[#D4A64A] font-bold">${formatINR(v.baseValuationUsd)} / leg</span>
            <span class="w-4 h-4 rounded-full border flex items-center justify-center ${isSelected ? 'border-[#D4A64A] bg-[#D4A64A]' : 'border-white/20'}">
              ${isSelected ? '<span class="w-1.5 h-1.5 rounded-full bg-[#050505]"></span>' : ''}
            </span>
          </div>
        </div>
      `;
    }).join('');

    suitesEl.innerHTML = INTERIOR_SUITES.map((s) => {
      const isSelected = s.id === selectedSuiteId;
      return `
        <div data-suite-id="${s.id}" class="p-4 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
          isSelected ? 'bg-[#181818] border-[#D4A64A] shadow-md ring-1 ring-[#D4A64A]/50' : 'bg-[#0A0A0A] hover:bg-[#141414] border-[#D4A64A]/15'
        }">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-sm font-serif font-bold text-white">${s.name}</span>
              ${s.surcharge > 0 ? `<span class="text-[10px] font-mono text-[#F5D58A] bg-[#D4A64A]/15 px-2 py-0.5 rounded border border-[#D4A64A]/40 font-bold">+${formatINR(s.surcharge)}</span>` : ''}
            </div>
            <p class="text-xs text-[#E8D8B8]/80 font-light mt-1 leading-relaxed">${s.desc}</p>
          </div>
          <div class="w-4 h-4 rounded-full border shrink-0 mt-1 flex items-center justify-center ${isSelected ? 'border-[#D4A64A] bg-[#D4A64A]' : 'border-white/20'}">
            ${isSelected ? '<span class="w-1.5 h-1.5 rounded-full bg-[#050505]"></span>' : ''}
          </div>
        </div>
      `;
    }).join('');

    addonsEl.innerHTML = BESPOKE_ADDONS.map((a) => {
      const isChecked = selectedAddons.includes(a.id);
      return `
        <div data-addon-id="${a.id}" class="p-4 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
          isChecked ? 'bg-[#181818] border-[#D4A64A] shadow-md ring-1 ring-[#D4A64A]/50' : 'bg-[#0A0A0A] hover:bg-[#141414] border-[#D4A64A]/15'
        }">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-sm font-serif font-bold text-white">${a.name}</span>
              <span class="text-[10px] font-mono text-[#F5D58A] bg-[#D4A64A]/15 px-2 py-0.5 rounded border border-[#D4A64A]/40 font-bold">+${formatINR(a.cost)}</span>
            </div>
            <p class="text-xs text-[#E8D8B8]/80 font-light mt-1 leading-relaxed">${a.desc}</p>
          </div>
          <div class="w-4 h-4 rounded border shrink-0 mt-1 flex items-center justify-center ${isChecked ? 'border-[#D4A64A] bg-[#D4A64A] text-[#050505]' : 'border-white/20'}">
            ${isChecked ? icon('check-circle', 'w-3.5 h-3.5') : ''}
          </div>
        </div>
      `;
    }).join('');

    summaryEl.innerHTML = `
      <div class="flex flex-col sm:flex-row sm:items-center gap-6">
        <div>
          <span class="text-[10px] font-mono uppercase text-[#F5D58A] tracking-widest block font-bold">YOUR SELECTION</span>
          <span class="text-lg sm:text-xl font-serif font-bold text-white mt-0.5 block">${vessel.name}</span>
          <span class="text-xs font-mono text-[#D4A64A]">${suite.name} • ${selectedAddons.length} Add-ons Selected</span>
        </div>
        <div class="hidden sm:block h-10 w-px bg-[#D4A64A]/20"></div>
        <div class="flex items-center gap-6 text-xs font-mono">
          <div><span class="text-[10px] text-zinc-400 uppercase block">SPEED</span><span class="text-white font-bold">${vessel.speed.split(' ')[0]}</span></div>
          <div><span class="text-[10px] text-zinc-400 uppercase block">TYPE</span><span class="text-[#FDFBF7] font-bold">${vessel.category}</span></div>
          <div><span class="text-[10px] text-zinc-400 uppercase block">PASSENGERS</span><span class="text-[#F5D58A] font-bold">Up to ${vessel.pax}</span></div>
        </div>
      </div>
      <div class="flex items-center gap-4 w-full lg:w-auto justify-between lg:justify-end border-t lg:border-t-0 border-[#D4A64A]/20 pt-4 lg:pt-0">
        <div class="text-left lg:text-right">
          <span class="text-[10px] font-mono uppercase text-[#F5D58A] tracking-wider block font-bold">ESTIMATED TOTAL</span>
          <span class="text-2xl sm:text-3xl font-mono text-[#D4A64A] font-black tracking-tight drop-shadow">${formatINR(totalEstimate)}</span>
        </div>
        <button id="config-lock-btn" class="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#D4A64A] to-[#F5D58A] hover:opacity-95 text-[#050505] font-bold text-xs font-mono uppercase tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(212,166,74,0.35)] transition-all cursor-pointer active:scale-95">
          <span>BOOK THIS PLAN</span>
          ${icon('arrow-right', 'w-4 h-4')}
        </button>
      </div>
    `;

    vesselsEl.querySelectorAll('[data-vessel-id]').forEach((el) => {
      el.addEventListener('click', () => {
        sound.playChime();
        selectedVesselId = el.getAttribute('data-vessel-id');
        render();
      });
    });
    suitesEl.querySelectorAll('[data-suite-id]').forEach((el) => {
      el.addEventListener('click', () => {
        sound.playClick();
        selectedSuiteId = el.getAttribute('data-suite-id');
        render();
      });
    });
    addonsEl.querySelectorAll('[data-addon-id]').forEach((el) => {
      el.addEventListener('click', () => {
        sound.playClick();
        const id = el.getAttribute('data-addon-id');
        selectedAddons = selectedAddons.includes(id)
          ? selectedAddons.filter(x => x !== id)
          : [...selectedAddons, id];
        render();
      });
    });
    document.getElementById('config-lock-btn').addEventListener('click', () => {
      sound.playChime();
      onOpenConcierge(`${vessel.name} with ${suite.name} (${selectedAddons.length} bespoke curations)`);
    });
  }

  render();
}

/* =========================================================
   4. EXPEDITION DOSSIER CATALOGUE
========================================================= */
export function initCatalogue({ onOpenConcierge }) {
  let selectedTerrain = 'ALL';
  let searchQuery = '';

  const tabsEl = document.getElementById('catalogue-tabs');
  const searchInput = document.getElementById('catalogue-search');
  const gridEl = document.getElementById('catalogue-grid');
  const dossierModal = document.getElementById('dossier-modal');
  const dossierContent = document.getElementById('dossier-modal-content');

  if (!tabsEl || !gridEl) return;

  function openDossier(exp) {
    sound.playChime();
    dossierModal.classList.remove('hidden');
    dossierModal.classList.add('flex');
    dossierContent.innerHTML = `
      <button id="dossier-close-btn" class="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition-all cursor-pointer">
        ${icon('x', 'w-5 h-5')}
      </button>
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4A64A]/10 border border-[#D4A64A]/30 text-[#D4A64A] text-[10px] font-mono tracking-widest uppercase mb-3 font-bold">
        ${icon('compass', 'w-3.5 h-3.5')}
        <span>TOUR DETAILS // ${exp.country.toUpperCase()}</span>
      </div>
      <h2 class="text-2xl sm:text-3xl font-serif font-black text-white uppercase tracking-tight">${exp.name}</h2>
      <p class="text-xs text-[#F5D58A] font-mono mt-1">${exp.headline}</p>

      <div class="mt-5 rounded-2xl overflow-hidden h-48 border border-[#D4A64A]/20 relative">
        <img src="${exp.image}" alt="${escapeHtml(exp.name)}" onerror="this.onerror=null;this.src='/videos/london_4k.jpg'" class="w-full h-full object-cover" />
        <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none"></div>
        <div class="absolute bottom-3 left-4 text-xs font-mono font-bold text-[#F5D58A]">PACKAGE PRICE: ${exp.packagePriceINR} (${exp.duration})</div>
      </div>

      <div class="mt-5 space-y-4">
        <div>
          <h4 class="text-xs font-mono uppercase text-[#D4A64A] tracking-wider font-bold mb-1">PACKAGE OVERVIEW</h4>
          <p class="text-xs text-zinc-300 font-light leading-relaxed">${exp.overview}</p>
        </div>
        <div>
          <h4 class="text-xs font-mono uppercase text-[#D4A64A] tracking-wider font-bold mb-2">INCLUDED EXPERIENCES</h4>
          <div class="space-y-1.5">
            ${exp.curations.map((c) => `
              <div class="flex items-center gap-2 text-xs font-mono text-zinc-300 bg-white/[0.03] p-2 rounded-lg border border-white/5">
                ${icon('check-circle', 'w-3.5 h-3.5 text-[#D4A64A]')}
                <span>${c}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3 pt-2 text-xs font-mono">
          <div class="p-3 rounded-xl bg-black/40 border border-[#D4A64A]/20">
            <span class="text-zinc-500 block text-[9px]">BEST TIME TO VISIT</span>
            <span class="text-white font-bold">${exp.bestSeason}</span>
          </div>
          <div class="p-3 rounded-xl bg-black/40 border border-[#D4A64A]/20">
            <span class="text-zinc-500 block text-[9px]">PRICE GUARANTEE</span>
            <span class="text-[#D4A64A] font-bold">100% Transparent Pricing</span>
          </div>
        </div>
        <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
          <button id="dossier-book-btn" class="w-full py-3 rounded-xl bg-gradient-to-r from-[#D4A64A] via-[#F5D58A] to-[#D4A64A] text-[#050505] font-bold text-xs font-mono uppercase tracking-wider cursor-pointer hover:brightness-110 transition-all">
            BOOK THIS PACKAGE
          </button>
        </div>
      </div>
    `;

    document.getElementById('dossier-close-btn').addEventListener('click', () => {
      dossierModal.classList.add('hidden');
      dossierModal.classList.remove('flex');
    });
    document.getElementById('dossier-book-btn').addEventListener('click', () => {
      dossierModal.classList.add('hidden');
      dossierModal.classList.remove('flex');
      onOpenConcierge(exp.name);
    });
  }

  function render() {
    tabsEl.innerHTML = TERRAIN_TABS.map((t) => {
      const isSelected = t.id === selectedTerrain;
      return `
        <button data-terrain="${t.id}" class="px-4 py-2 rounded-full text-xs font-mono uppercase tracking-wider border transition-all cursor-pointer ${
          isSelected
            ? 'bg-gradient-to-r from-[#D4A64A] to-[#F5D58A] text-[#050505] border-[#D4A64A] font-bold shadow-[0_0_15px_rgba(212,166,74,0.3)]'
            : 'bg-[#101010] hover:bg-[#1A1A1A] text-zinc-400 hover:text-white border-[#D4A64A]/20'
        }">
          ${t.label}
        </button>
      `;
    }).join('');

    tabsEl.querySelectorAll('[data-terrain]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        selectedTerrain = btn.getAttribute('data-terrain');
        render();
      });
    });

    const filtered = CATALOGUE_DATA.filter((exp) => {
      const matchesTerrain = selectedTerrain === 'ALL' || exp.terrainCategory === selectedTerrain;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        exp.name.toLowerCase().includes(q) ||
        exp.country.toLowerCase().includes(q) ||
        exp.headline.toLowerCase().includes(q);
      return matchesTerrain && matchesSearch;
    });

    if (filtered.length === 0) {
      gridEl.innerHTML = `
        <div class="col-span-full py-16 text-center text-zinc-500 font-mono text-sm">
          No expeditions matched "${escapeHtml(searchQuery)}". Try clearing your search filter.
        </div>
      `;
      return;
    }

    gridEl.innerHTML = filtered.map((exp) => `
      <div class="bg-[#101010] border border-[#D4A64A]/25 hover:border-[#D4A64A]/60 rounded-2xl overflow-hidden flex flex-col justify-between group transition-all duration-300 shadow-xl shadow-black/80 hover:-translate-y-1">
        <div class="relative h-56 overflow-hidden">
          <img src="${exp.image}" alt="${escapeHtml(exp.name)}" onerror="this.onerror=null;this.src='/videos/london_4k.jpg'" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 filter brightness-95" />
          <div class="absolute inset-0 bg-gradient-to-t from-[#101010] via-transparent to-black/30 pointer-events-none"></div>
          <div class="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/80 backdrop-blur-md border border-[#D4A64A]/40 text-[9px] font-mono text-[#F5D58A] font-bold uppercase tracking-wider">${exp.terrainCategory}</div>
          <div class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#101010]/90 backdrop-blur-md border border-[#D4A64A]/40 text-[10px] font-mono text-[#D4A64A] font-bold">${exp.packagePriceINR}</div>
          <div class="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-mono text-[#FDFBF7] bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10">
            ${icon('map-pin', 'w-3 h-3 text-[#D4A64A]')}
            <span>${exp.country}</span>
          </div>
        </div>

        <div class="p-5 flex-1 flex flex-col justify-between">
          <div>
            <span class="text-[10px] font-mono text-[#D4A64A] uppercase tracking-wider font-semibold block mb-1">${exp.duration}</span>
            <h3 class="text-lg font-serif font-bold text-white tracking-tight group-hover:text-[#F5D58A] transition-colors leading-snug">${exp.name}</h3>
            <p class="text-xs text-zinc-400 font-light mt-1.5 line-clamp-2 leading-relaxed">${exp.headline}</p>
          </div>

          <div class="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-[#D4A64A]/15 text-[10px] font-mono">
            <div><span class="text-zinc-500 block text-[9px] uppercase">PACKAGE PRICE</span><span class="text-[#D4A64A] font-bold text-xs">${exp.packagePriceINR}</span></div>
            <div><span class="text-zinc-500 block text-[9px] uppercase">DAILY ESTIMATE</span><span class="text-[#F5D58A] font-semibold">${exp.dailyRateINR}</span></div>
          </div>

          <div class="mt-5 pt-4 border-t border-[#D4A64A]/15 flex items-center justify-between gap-2">
            <button data-dossier-id="${exp.id}" class="px-3 py-2 rounded-lg bg-[#181818] hover:bg-[#202020] border border-[#D4A64A]/25 text-xs font-mono text-zinc-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5">
              <span>VIEW DETAILS</span>
            </button>
            <button data-book-id="${exp.id}" class="flex-1 px-3 py-2 rounded-lg bg-gradient-to-r from-[#D4A64A] to-[#F5D58A] text-[#050505] font-bold text-xs font-mono uppercase tracking-wider transition-all cursor-pointer hover:brightness-110 active:scale-95 text-center">
              BOOK PACKAGE
            </button>
          </div>
        </div>
      </div>
    `).join('');

    gridEl.querySelectorAll('[data-dossier-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exp = CATALOGUE_DATA.find(x => x.id === btn.getAttribute('data-dossier-id'));
        if (exp) openDossier(exp);
      });
    });

    gridEl.querySelectorAll('[data-book-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exp = CATALOGUE_DATA.find(x => x.id === btn.getAttribute('data-book-id'));
        if (exp) {
          sound.playChime();
          onOpenConcierge(`Bespoke Itinerary for ${exp.name}`);
        }
      });
    });
  }

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    render();
  });

  render();
}

/* =========================================================
   5. TELEMETRY COMPARATOR MATRIX
========================================================= */
export function initComparator({ onOpenConcierge }) {
  let destAId = 'swiss';
  let destBId = 'tokyo';

  const imgA = document.getElementById('comp-img-a');
  const imgB = document.getElementById('comp-img-b');
  const selA = document.getElementById('comp-select-a');
  const selB = document.getElementById('comp-select-b');
  const estA = document.getElementById('comp-est-a');
  const estB = document.getElementById('comp-est-b');
  const headA = document.getElementById('comp-head-a');
  const headB = document.getElementById('comp-head-b');
  const rowsEl = document.getElementById('comp-rows');
  const bookBtn = document.getElementById('comp-book-btn');

  if (!selA || !selB || !rowsEl) return;

  const optsHtml = COMPARATOR_DESTINATIONS.map(d => `<option value="${d.id}" class="bg-[#101010] text-[#FDFBF7]">${d.name} (${d.country})</option>`).join('');
  selA.innerHTML = optsHtml;
  selB.innerHTML = optsHtml;
  selA.value = destAId;
  selB.value = destBId;

  function render() {
    const destA = COMPARATOR_DESTINATIONS.find(d => d.id === destAId) || COMPARATOR_DESTINATIONS[0];
    const destB = COMPARATOR_DESTINATIONS.find(d => d.id === destBId) || COMPARATOR_DESTINATIONS[1];

    imgA.src = destA.image;
    imgA.alt = destA.name;
    imgB.src = destB.image;
    imgB.alt = destB.name;
    estA.textContent = `ESTIMATE: ${formatINR(destA.dailyEstimate)} / day`;
    estB.textContent = `ESTIMATE: ${formatINR(destB.dailyEstimate)} / day`;
    headA.textContent = destA.name;
    headB.textContent = destB.name;

    const metrics = [
      { label: 'ELEVATION / ALTITUDE', iconName: 'mountain', valA: destA.elevation, valB: destB.elevation },
      { label: 'FLIGHT DURATION', iconName: 'clock', valA: destA.flightTime, valB: destB.flightTime },
      { label: 'CLIMATE & WEATHER', iconName: 'sliders', valA: destA.climate, valB: destB.climate },
      { label: 'MICHELIN DINING', iconName: 'utensils', valA: `${destA.michelinStars} Starred Restaurants`, valB: `${destB.michelinStars} Starred Restaurants` },
      { label: 'SAFETY & SECURITY', iconName: 'shield', valA: destA.securityRating, valB: destB.securityRating },
      { label: 'HELICOPTER ACCESS', iconName: 'plane', valA: destA.helipadClearance, valB: destB.helipadClearance },
      { label: 'VISA REQUIREMENTS', iconName: 'shield', valA: destA.visaProtocol, valB: destB.visaProtocol },
      { label: 'DAILY ESTIMATE', iconName: 'sliders', valA: `${formatINR(destA.dailyEstimate)} / day`, valB: `${formatINR(destB.dailyEstimate)} / day` }
    ];

    rowsEl.innerHTML = metrics.map((row) => `
      <div class="grid grid-cols-12 p-4 items-center hover:bg-[#D4A64A]/5 transition-colors">
        <div class="col-span-4 flex items-center gap-2 text-[#E8D8B8]/80 font-light">
          ${icon(row.iconName, 'w-3.5 h-3.5 text-[#D4A64A] shrink-0')}
          <span>${row.label}</span>
        </div>
        <div class="col-span-4 text-[#FDFBF7] font-medium pr-2">${row.valA}</div>
        <div class="col-span-4 text-[#FDFBF7] font-medium pl-2">${row.valB}</div>
      </div>
    `).join('');
  }

  selA.addEventListener('change', (e) => {
    sound.playClick();
    destAId = e.target.value;
    render();
  });

  selB.addEventListener('change', (e) => {
    sound.playClick();
    destBId = e.target.value;
    render();
  });

  bookBtn.addEventListener('click', () => {
    sound.playChime();
    const destA = COMPARATOR_DESTINATIONS.find(d => d.id === destAId);
    const destB = COMPARATOR_DESTINATIONS.find(d => d.id === destBId);
    onOpenConcierge(`Comparative Expedition: ${destA.name} vs ${destB.name}`);
  });

  render();
}

/* =========================================================
   6. RETURNED TRAVELERS' REVIEWS SECTION (MONGODB POWERED)
========================================================= */
export function initReviews() {
  let reviews = [];
  let activeFilter = 'ALL';
  let selectedRating = 5;

  const filtersEl = document.getElementById('reviews-filters');
  const gridEl = document.getElementById('reviews-grid');
  const avgEl = document.getElementById('reviews-avg');
  const countEl = document.getElementById('reviews-total');
  const starsPickerEl = document.getElementById('review-stars-picker');
  const formEl = document.getElementById('review-form');
  const statusEl = document.getElementById('review-submit-status');

  if (!gridEl || !formEl) return;

  function renderStarsPicker() {
    starsPickerEl.innerHTML = [1, 2, 3, 4, 5].map((num) => `
      <button type="button" data-star="${num}" class="p-1.5 rounded-lg border transition-all cursor-pointer ${
        num <= selectedRating
          ? 'bg-[#D4A64A]/20 border-[#D4A64A] text-[#F5D58A]'
          : 'bg-[#050505] border-white/10 text-zinc-600 hover:text-zinc-400'
      }">
        ${icon('star', 'w-4 h-4', num <= selectedRating ? '#D4A64A' : 'none')}
      </button>
    `).join('');

    starsPickerEl.querySelectorAll('[data-star]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        selectedRating = Number(btn.getAttribute('data-star'));
        renderStarsPicker();
      });
    });
  }

  function render() {
    const destinations = ['ALL', ...Array.from(new Set(reviews.map(r => r.destination)))];

    filtersEl.innerHTML = destinations.map((dest) => {
      const isSelected = dest === activeFilter;
      return `
        <button data-rev-filter="${escapeHtml(dest)}" class="px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-all cursor-pointer ${
          isSelected
            ? 'bg-gradient-to-r from-[#D4A64A] to-[#F5D58A] text-[#050505] border-[#D4A64A] font-bold shadow-[0_0_12px_rgba(212,166,74,0.3)]'
            : 'bg-[#101010] hover:bg-[#1A1A1A] text-zinc-400 hover:text-white border-[#D4A64A]/20'
        }">
          ${dest === 'ALL' ? 'All Expeditions' : escapeHtml(dest)}
        </button>
      `;
    }).join('');

    filtersEl.querySelectorAll('[data-rev-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        activeFilter = btn.getAttribute('data-rev-filter');
        render();
      });
    });

    if (reviews.length > 0) {
      const avg = (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1);
      avgEl.textContent = `${avg} / 5.0`;
      countEl.textContent = `${reviews.length} Verified Returned Travelers`;
    }

    const filtered = activeFilter === 'ALL'
      ? reviews
      : reviews.filter(r => r.destination === activeFilter);

    gridEl.innerHTML = filtered.map((rev) => {
      const starsHtml = Array.from({ length: 5 }, (_, i) =>
        icon('star', 'w-3.5 h-3.5 text-[#D4A64A]', i < (rev.rating || 5) ? '#D4A64A' : 'none')
      ).join('');

      return `
        <article class="bg-[#101010] border border-[#D4A64A]/25 hover:border-[#D4A64A]/60 rounded-2xl p-6 flex flex-col justify-between transition-all duration-300 shadow-xl shadow-black/80 animate-fadeIn">
          <div class="space-y-4">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1">${starsHtml}</div>
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D4A64A]/10 border border-[#D4A64A]/30 text-[10px] font-mono text-[#F5D58A] font-bold">
                ${icon('shield-check', 'w-3 h-3 text-[#D4A64A]')}
                <span>VERIFIED RETURN</span>
              </span>
            </div>

            <div>
              <h3 class="text-base font-serif font-bold text-[#FDFBF7] leading-snug">
                "${escapeHtml(rev.title)}"
              </h3>
              <p class="text-xs text-zinc-300 font-light leading-relaxed mt-2.5">
                ${escapeHtml(rev.comment)}
              </p>
            </div>
          </div>

          <div class="mt-5 pt-4 border-t border-[#D4A64A]/15 flex items-center justify-between gap-2">
            <div>
              <div class="text-xs font-serif font-bold text-[#F5D58A]">${escapeHtml(rev.reviewerName)}</div>
              <div class="text-[10px] font-mono text-zinc-400">${escapeHtml(rev.cityOrigin)} • ${escapeHtml(rev.travelDate)}</div>
            </div>
            <div class="text-right">
              <span class="px-2.5 py-1 rounded-lg bg-[#050505] border border-[#D4A64A]/30 text-[10px] font-mono text-[#D4A64A] font-bold block">
                ${escapeHtml(rev.destination)}
              </span>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const reviewerName = document.getElementById('rev-name').value.trim();
    const cityOrigin = document.getElementById('rev-origin').value.trim();
    const destination = document.getElementById('rev-destination').value;
    const travelDate = document.getElementById('rev-date').value.trim() || 'December 2026';
    const title = document.getElementById('rev-title').value.trim();
    const comment = document.getElementById('rev-comment').value.trim();

    if (!reviewerName || !title || !comment) return;

    const submitBtn = document.getElementById('rev-submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'PUBLISHING TO ARCHIVE...';

    try {
      const saved = await createReview({
        reviewerName,
        cityOrigin: cityOrigin || 'India',
        destination,
        travelDate,
        rating: selectedRating,
        title,
        comment,
        packageType: 'Verified Returned Traveler'
      });
      sound.playChime();
      reviews = [saved, ...reviews];
      activeFilter = 'ALL';
      formEl.reset();
      selectedRating = 5;
      renderStarsPicker();
      render();
      statusEl.textContent = 'Thank you! Your expedition review has been verified and saved.';
      statusEl.className = 'text-xs font-mono text-[#F5D58A] mt-2';
      setTimeout(() => { statusEl.textContent = ''; }, 5000);
    } catch {
      statusEl.textContent = 'Could not reach server right now. Please ensure backend is running.';
      statusEl.className = 'text-xs font-mono text-red-400 mt-2';
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `${icon('send', 'w-3.5 h-3.5')} <span>SUBMIT REVIEW</span>`;
    }
  });

  renderStarsPicker();
  reviews = [...FALLBACK_REVIEWS];
  render();
  fetchReviews()
    .then((data) => {
      if (Array.isArray(data) && data.length > 0) {
        reviews = data;
        render();
      }
    })
    .catch(() => {
      // Keep fallback reviews rendered cleanly
    });
}
