/* ============================================================
   APP CONTROLLER — Main SPA state and orchestration
   ============================================================ */

const App = (() => {
  'use strict';

  /* ---- State ---- */
  const state = {
    currentSection: 'hero',
    searchMode: null, // 'profile' | 'manual'
    selectedProfile: null,
    currentResults: [],
    compareList: [],
    favorites: [],
    sortBy: 'relevance'
  };

  /* ---- Initialization ---- */
  function init() {
    loadState();
    setupNavbar();
    setupHeroActions();
    setupProfileCards();
    setupManualFilters();
    setupSortSelect();
    setupModalCloseHandlers();
    UI.initScrollAnimations();
    Comparator.updateBar();

    // Show hero by default
    UI.showSection('hero');

    console.log('🚀 Laptop Finder SPA initialized with', LAPTOPS_DB.length, 'laptops');
  }

  /* ---- Persist state to LocalStorage ---- */
  function saveState() {
    try {
      localStorage.setItem('laptopFinder_favorites', JSON.stringify(state.favorites));
      localStorage.setItem('laptopFinder_compare', JSON.stringify(state.compareList));
    } catch(e) { /* silent */ }
  }

  function loadState() {
    try {
      const favs = localStorage.getItem('laptopFinder_favorites');
      if (favs) state.favorites = JSON.parse(favs);
      const comp = localStorage.getItem('laptopFinder_compare');
      if (comp) state.compareList = JSON.parse(comp);
    } catch(e) { /* silent */ }
  }

  /* ---- Navbar ---- */
  function setupNavbar() {
    const navbar = document.querySelector('.navbar');
    const toggle = document.querySelector('.navbar-toggle');
    const nav = document.querySelector('.navbar-nav');

    // Scroll effect
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 50);
    });

    // Mobile toggle
    if (toggle) {
      toggle.addEventListener('click', () => {
        nav.classList.toggle('open');
      });
    }

    // Nav link clicks
    document.querySelectorAll('.navbar-nav a[data-section]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const section = link.getAttribute('data-section');
        UI.showSection(section);
        nav.classList.remove('open');
      });
    });
  }

  /* ---- Hero Actions ---- */
  function setupHeroActions() {
    document.getElementById('btn-profile-search')?.addEventListener('click', () => {
      state.searchMode = 'profile';
      UI.showSection('search-profile');
    });

    document.getElementById('btn-manual-search')?.addEventListener('click', () => {
      state.searchMode = 'manual';
      UI.showSection('search-manual');
    });
  }

  /* ---- Profile Cards ---- */
  function setupProfileCards() {
    document.querySelectorAll('.profile-card').forEach(card => {
      card.addEventListener('click', () => {
        // Toggle selection
        const profileKey = card.dataset.profile;
        document.querySelectorAll('.profile-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        state.selectedProfile = profileKey;
      });
    });

    document.getElementById('btn-search-profile')?.addEventListener('click', () => {
      if (!state.selectedProfile) {
        UI.showToast('Selecciona un perfil de uso', '⚠️');
        return;
      }
      const results = Filters.filterByProfile(state.selectedProfile);
      state.currentResults = results;
      UI.renderResults(results);
      UI.showSection('results');
    });
  }

  /* ---- Manual Filter Submit ---- */
  function setupManualFilters() {
    document.getElementById('btn-search-manual')?.addEventListener('click', () => {
      const selections = Filters.getManualSelections();
      const hasAny = Object.values(selections).some(arr => arr.length > 0);
      if (!hasAny) {
        UI.showToast('Selecciona al menos un filtro', '⚠️');
        return;
      }
      const results = Filters.filterBySpecs(selections);
      state.currentResults = results;
      UI.renderResults(results);
      UI.showSection('results');
    });

    document.getElementById('btn-clear-filters')?.addEventListener('click', () => {
      document.querySelectorAll('.filter-checkbox').forEach(cb => cb.checked = false);
      UI.showToast('Filtros limpiados', '🧹');
    });
  }

  /* ---- Sort ---- */
  function setupSortSelect() {
    document.getElementById('sort-select')?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      const sorted = Filters.sortLaptops(state.currentResults, state.sortBy);
      UI.renderResults(sorted);
    });
  }

  /* ---- Modal Close Handlers ---- */
  function setupModalCloseHandlers() {
    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          UI.closeDetailModal();
          Comparator.closeCompareModal();
        }
      });
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        UI.closeDetailModal();
        Comparator.closeCompareModal();
      }
    });
  }

  /* ---- Favorites ---- */
  function toggleFavorite(laptopId) {
    const idx = state.favorites.indexOf(laptopId);
    if (idx > -1) {
      state.favorites.splice(idx, 1);
      UI.showToast('Removido de favoritos', '💔');
    } else {
      state.favorites.push(laptopId);
      UI.showToast('Añadido a favoritos', '❤️');
    }
    UI.updateFavoriteBtns();
    saveState();
  }

  /* ---- Show Favorites ---- */
  function showFavorites() {
    if (state.favorites.length === 0) {
      UI.showToast('No tienes favoritos aún', '💡');
      return;
    }
    const favLaptops = LAPTOPS_DB.filter(l => state.favorites.includes(l.id));
    state.currentResults = favLaptops;
    UI.renderResults(favLaptops);
    UI.showSection('results');
  }

  /* ---- Back Navigation ---- */
  function goBack(section) {
    UI.showSection(section);
  }

  return {
    state,
    init,
    saveState,
    toggleFavorite,
    showFavorites,
    goBack
  };
})();

/* ---- Bootstrap ---- */
document.addEventListener('DOMContentLoaded', App.init);
