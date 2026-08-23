/* ============================================================
   UI RENDERER — Product cards, modals, toasts, animations
   ============================================================ */

const UI = (() => {
  'use strict';

  /* ---- Toast Notification System ---- */
  function showToast(message, icon = '✓') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }

  /* ---- Intersection Observer for scroll animations ---- */
  function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }

  /* ---- Product Card HTML ---- */
  function createProductCard(laptop, index) {
    const specTags = [
      laptop.processor.model,
      `${Math.max(...laptop.ram)}GB`,
      `${Math.max(...laptop.storage) >= 1024 ? (Math.max(...laptop.storage)/1024) + 'TB' : Math.max(...laptop.storage) + 'GB'}`,
      `${laptop.display.size}"`,
      laptop.display.type,
      laptop.display.refreshRate > 60 ? `${laptop.display.refreshRate}Hz` : null,
      laptop.gpu.includes('RTX') ? laptop.gpu.split(' ').slice(-2).join(' ') : null
    ].filter(Boolean);

    const isFav = App.state.favorites.includes(laptop.id);
    const isCompared = App.state.compareList.includes(laptop.id);
    const delay = Math.min(index * 0.05, 0.4);

    return `
      <article class="product-card animate-fade-in-up" style="animation-delay: ${delay}s" data-id="${laptop.id}">
        ${laptop.tags.includes('Gaming') ? '<span class="product-card-badge">Gaming</span>' : ''}
        ${laptop.tags.includes('Premium') ? '<span class="product-card-badge" style="background:var(--warning)">Premium</span>' : ''}
        ${laptop.tags.includes('Budget-Friendly') ? '<span class="product-card-badge" style="background:var(--success)">Mejor Valor</span>' : ''}
        <div class="product-card-image">
          <img src="${laptop.image}" alt="${laptop.name}" loading="lazy"
               onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 200 150%22><rect fill=%22%231a1a22%22 width=%22200%22 height=%22150%22/><text x=%2250%%22 y=%2250%%22 text-anchor=%22middle%22 fill=%22%23666%22 font-size=%2216%22>${encodeURIComponent(laptop.brand)}</text></svg>'">
        </div>
        <div class="product-card-body">
          <div class="product-card-brand">${laptop.brand}</div>
          <h3 class="product-card-name">${laptop.name}</h3>
          <div class="product-card-specs">
            ${specTags.map(t => `<span class="spec-tag">${t}</span>`).join('')}
          </div>
          <div class="product-card-prices">
            <div class="price-block">
              <div class="price-label">Nueva</div>
              <div class="price-value">$${laptop.priceNew.min.toLocaleString()} – $${laptop.priceNew.max.toLocaleString()}</div>
            </div>
            <div class="price-block">
              <div class="price-label">Usada</div>
              <div class="price-value used">$${laptop.priceUsed.min.toLocaleString()} – $${laptop.priceUsed.max.toLocaleString()}</div>
            </div>
          </div>
          <div class="product-card-actions">
            <button class="btn btn-primary btn-sm" onclick="UI.openDetailModal('${laptop.id}')">Ver Detalles</button>
            <button class="btn btn-outline btn-sm ${isCompared ? 'active' : ''}" onclick="Comparator.toggle('${laptop.id}')" title="Comparar">
              ${isCompared ? '✓ Comp.' : '+ Comp.'}
            </button>
            <button class="btn btn-icon btn-sm ${isFav ? 'active' : ''}" onclick="App.toggleFavorite('${laptop.id}')" title="Favorito">
              ${isFav ? '♥' : '♡'}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  /* ---- Render Results Grid ---- */
  function renderResults(laptops) {
    const grid = document.getElementById('results-grid');
    const countEl = document.getElementById('results-count');

    if (laptops.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="icon">🔍</div>
          <p>No se encontraron laptops con estos criterios. Intenta ajustar los filtros.</p>
        </div>
      `;
      countEl.innerHTML = `<strong>0</strong> resultados`;
      return;
    }

    countEl.innerHTML = `<strong>${laptops.length}</strong> laptop${laptops.length !== 1 ? 's' : ''} encontrada${laptops.length !== 1 ? 's' : ''}`;
    grid.innerHTML = laptops.map((l, i) => createProductCard(l, i)).join('');
  }

  /* ---- Detail Modal ---- */
  function openDetailModal(laptopId) {
    const laptop = LAPTOPS_DB.find(l => l.id === laptopId);
    if (!laptop) return;

    const modal = document.getElementById('detail-modal');
    const content = document.getElementById('detail-modal-content');

    const specRows = [
      ['Procesador', `${laptop.processor.brand} ${laptop.processor.model} (${laptop.processor.cores} núcleos)`],
      ['Memoria RAM', laptop.ram.map(r => `${r}GB`).join(' / ')],
      ['Almacenamiento', laptop.storage.map(s => s >= 1024 ? `${s/1024}TB SSD` : `${s}GB SSD`).join(' / ')],
      ['GPU', laptop.gpu],
      ['Pantalla', `${laptop.display.size}" ${laptop.display.panel} (${laptop.display.resolution}) ${laptop.display.refreshRate}Hz`],
      ['Batería', `${laptop.battery.wh}Wh (~${laptop.battery.hours}h autonomía)`],
      ['Peso', `${laptop.weight} kg`],
      ['Año', laptop.releaseYear]
    ];

    content.innerHTML = `
      <button class="modal-close" onclick="UI.closeDetailModal()" aria-label="Cerrar">✕</button>

      <div class="modal-hero">
        <div class="modal-image">
          <img src="${laptop.image}" alt="${laptop.name}"
               onerror="this.style.display='none'">
        </div>
        <div class="modal-info">
          <div class="brand-label">${laptop.brand}</div>
          <h2>${laptop.name}</h2>
          <div class="modal-prices">
            <div class="modal-price-tag">
              <div class="label">Precio Nueva</div>
              <div class="value">$${laptop.priceNew.min.toLocaleString()} – $${laptop.priceNew.max.toLocaleString()}</div>
            </div>
            <div class="modal-price-tag">
              <div class="label">Precio Usada</div>
              <div class="value used">$${laptop.priceUsed.min.toLocaleString()} – $${laptop.priceUsed.max.toLocaleString()}</div>
            </div>
          </div>
          <div class="modal-strengths">
            <h4>✨ Fortalezas</h4>
            <ul>
              ${laptop.strengths.map(s => `<li>${s}</li>`).join('')}
            </ul>
          </div>
          <p style="margin-top: var(--space-md); font-size: 0.85rem; color: var(--text-secondary);">
            <strong style="color: var(--text-primary);">Perfil destinado:</strong> ${laptop.targetAudience}
          </p>
        </div>
      </div>

      <div class="modal-specs">
        <h3>📋 Ficha Técnica Completa</h3>
        <table class="specs-table">
          ${specRows.map(([label, value]) => `
            <tr><td>${label}</td><td>${value}</td></tr>
          `).join('')}
        </table>
      </div>

      ${laptop.youtubeVideoId ? `
      <div class="modal-video">
        <h3>🎬 Video Oficial</h3>
        <div class="video-wrapper">
          <iframe src="https://www.youtube.com/embed/${laptop.youtubeVideoId}"
                  title="${laptop.name} - Video"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowfullscreen loading="lazy"></iframe>
        </div>
      </div>
      ` : ''}

      <div class="modal-stores">
        <h3>🛒 Comprar en Tiendas Verificadas</h3>
        <div class="store-links">
          ${Object.entries(laptop.buyLinks).map(([key, url]) => {
            const store = STORE_INFO[key];
            return `
              <a href="${url}" target="_blank" rel="noopener noreferrer" class="store-link">
                <span class="store-icon">${store.icon}</span>
                <span>${store.name}</span>
                <span style="margin-left:auto; font-size:0.7rem; color:var(--text-muted);">↗</span>
              </a>
            `;
          }).join('')}
        </div>
      </div>
    `;

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeDetailModal() {
    const modal = document.getElementById('detail-modal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
    // Stop YouTube video
    const iframes = modal.querySelectorAll('iframe');
    iframes.forEach(f => { f.src = f.src; });
  }

  /* ---- Section Navigation ---- */
  function showSection(sectionId) {
    document.querySelectorAll('section[data-section]').forEach(s => {
      s.classList.remove('section-active');
      s.classList.add('section-hidden');
    });
    const target = document.querySelector(`section[data-section="${sectionId}"]`);
    if (target) {
      target.classList.remove('section-hidden');
      target.classList.add('section-active');
      // Scroll to top of section smoothly
      setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    }
    // Update navbar active state
    document.querySelectorAll('.navbar-nav a').forEach(a => {
      a.classList.toggle('active', a.getAttribute('data-section') === sectionId);
    });
  }

  /* ---- Update Favorites UI ---- */
  function updateFavoriteBtns() {
    document.querySelectorAll('.product-card').forEach(card => {
      const id = card.dataset.id;
      const btn = card.querySelector('.btn-icon');
      if (btn) {
        const isFav = App.state.favorites.includes(id);
        btn.classList.toggle('active', isFav);
        btn.innerHTML = isFav ? '♥' : '♡';
      }
    });
    // Update navbar count
    const badge = document.querySelector('.favorites-count .badge');
    if (badge) {
      const count = App.state.favorites.length;
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
  }

  return {
    showToast,
    initScrollAnimations,
    renderResults,
    openDetailModal,
    closeDetailModal,
    showSection,
    updateFavoriteBtns,
    createProductCard
  };
})();
