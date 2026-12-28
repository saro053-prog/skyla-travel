import {
  initHero,
  initOdyssey,
  initConfigurator,
  initCatalogue,
  initComparator,
  initReviews
} from './sections.js';
import {
  initBookingModal,
  initAIAssistant,
  initSavedTripsDrawer,
  initDatabaseInspector
} from './modals.js';

document.addEventListener('DOMContentLoaded', () => {
  // 1. Navbar scroll state & mobile drawer
  const navbar = document.getElementById('main-navbar');
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      navbar.className = 'fixed top-0 left-0 right-0 z-40 transition-all duration-300 py-3.5 bg-[#050505]/95 backdrop-blur-xl border-b border-[#D4A64A]/25 shadow-[0_10px_35px_rgba(0,0,0,0.8)]';
    } else {
      navbar.className = 'fixed top-0 left-0 right-0 z-40 transition-all duration-300 py-5 bg-gradient-to-b from-[#050505]/95 via-[#050505]/60 to-transparent';
    }
  });

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      mobileDrawer.classList.toggle('hidden');
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => mobileDrawer.classList.add('hidden'));
    });
  }

  // 2. Initialize Modals & Drawers
  const bookingModal = initBookingModal();
  initAIAssistant();
  initSavedTripsDrawer();
  initDatabaseInspector();

  const navBookBtn = document.getElementById('nav-book-btn');
  const mobileBookBtn = document.getElementById('mobile-book-btn');
  if (navBookBtn) {
    navBookBtn.addEventListener('click', () => bookingModal.open('General Executive Concierge'));
  }
  if (mobileBookBtn) {
    mobileBookBtn.addEventListener('click', () => {
      mobileDrawer.classList.add('hidden');
      bookingModal.open('General Executive Concierge');
    });
  }

  // 3. Initialize All Page Sections
  initHero({
    onExploreWorld: () => {
      const el = document.getElementById('catalogue');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  });

  initOdyssey({
    onOpenConcierge: (interest) => bookingModal.open(interest)
  });

  initConfigurator({
    onOpenConcierge: (summary) => bookingModal.open(summary)
  });

  initCatalogue({
    onOpenConcierge: (interest) => bookingModal.open(interest)
  });

  initComparator({
    onOpenConcierge: (interest) => bookingModal.open(interest)
  });

  initReviews();
});
