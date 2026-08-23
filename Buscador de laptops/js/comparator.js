/* ============================================================
   COMPARATOR — Side-by-side comparison (max 3 laptops)
   ============================================================ */

const Comparator = (() => {
  'use strict';

  const MAX_COMPARE = 3;

  /**
   * Toggle a laptop in the compare list
   */
  function toggle(laptopId) {
    const idx = App.state.compareList.indexOf(laptopId);
    if (idx > -1) {
      App.state.compareList.splice(idx, 1);
      UI.showToast('Removido de comparación', '➖');
    } else {
      if (App.state.compareList.length >= MAX_COMPARE) {
        UI.showToast(`Máximo ${MAX_COMPARE} laptops para comparar`, '⚠️');
        return;
      }
      App.state.compareList.push(laptopId);
      UI.showToast('Agregado a comparación', '➕');
    }
    updateBar();
    updateCardButtons();
    App.saveState();
  }

  /**
   * Remove from compare list
   */
  function remove(laptopId) {
    const idx = App.state.compareList.indexOf(laptopId);
    if (idx > -1) {
      App.state.compareList.splice(idx, 1);
    }
    updateBar();
    updateCardButtons();
    App.saveState();
  }

  /**
   * Update the floating comparison bar
   */
  function updateBar() {
    const bar = document.getElementById('comparator-bar');
    const slotsContainer = document.getElementById('comparator-items');

    if (App.state.compareList.length === 0) {
      bar.classList.remove('active');
      return;
    }

    bar.classList.add('active');

    let html = '';
    for (let i = 0; i < MAX_COMPARE; i++) {
      const laptopId = App.state.compareList[i];
      if (laptopId) {
        const laptop = LAPTOPS_DB.find(l => l.id === laptopId);
        html += `
          <div class="comparator-slot">
            <img src="${laptop.image}" alt="${laptop.name}"
                 onerror="this.style.display='none'">
            <span class="slot-name">${laptop.name}</span>
            <button class="slot-remove" onclick="Comparator.remove('${laptop.id}')" title="Quitar">✕</button>
          </div>
        `;
      } else {
        html += `<div class="comparator-slot empty">Slot ${i + 1} vacío</div>`;
      }
    }

    slotsContainer.innerHTML = html;
  }

  /**
   * Update compare buttons on product cards
   */
  function updateCardButtons() {
    document.querySelectorAll('.product-card').forEach(card => {
      const id = card.dataset.id;
      const btn = card.querySelector('.btn-outline');
      if (btn) {
        const isCompared = App.state.compareList.includes(id);
        btn.classList.toggle('active', isCompared);
        btn.innerHTML = isCompared ? '✓ Comp.' : '+ Comp.';
      }
    });
  }

  /**
   * Open comparison modal — builds side-by-side table
   */
  function openCompareModal() {
    if (App.state.compareList.length < 2) {
      UI.showToast('Selecciona al menos 2 laptops para comparar', '⚠️');
      return;
    }

    const laptops = App.state.compareList
      .map(id => LAPTOPS_DB.find(l => l.id === id))
      .filter(Boolean);

    const modal = document.getElementById('compare-modal');
    const content = document.getElementById('compare-modal-content');

    // Define comparison rows
    const rows = [
      { label: 'Procesador', get: l => `${l.processor.brand} ${l.processor.model}`, compare: 'cores' },
      { label: 'Núcleos', get: l => `${l.processor.cores}`, compare: 'max' },
      { label: 'RAM Máx.', get: l => `${Math.max(...l.ram)}GB`, compare: 'max' },
      { label: 'Almacenamiento Máx.', get: l => { const m = Math.max(...l.storage); return m >= 1024 ? `${m/1024}TB` : `${m}GB`; }, compare: 'max-storage' },
      { label: 'GPU', get: l => l.gpu, compare: 'none' },
      { label: 'Pantalla', get: l => `${l.display.size}" ${l.display.panel}`, compare: 'none' },
      { label: 'Resolución', get: l => l.display.resolution, compare: 'none' },
      { label: 'Tasa de Refresco', get: l => `${l.display.refreshRate}Hz`, compare: 'max' },
      { label: 'Batería', get: l => `${l.battery.wh}Wh`, compare: 'max' },
      { label: 'Autonomía', get: l => `~${l.battery.hours}h`, compare: 'max' },
      { label: 'Peso', get: l => `${l.weight}kg`, compare: 'min' },
      { label: 'Precio Nueva (desde)', get: l => `$${l.priceNew.min.toLocaleString()}`, compare: 'min' },
      { label: 'Precio Usada (desde)', get: l => `$${l.priceUsed.min.toLocaleString()}`, compare: 'min' }
    ];

    // Determine best per row
    function getBestIndex(row) {
      if (row.compare === 'none') return -1;
      const values = laptops.map(l => {
        const text = row.get(l);
        const num = parseFloat(text.replace(/[^0-9.]/g, ''));
        return isNaN(num) ? 0 : num;
      });
      if (row.compare === 'max' || row.compare === 'cores') {
        const max = Math.max(...values);
        return values.indexOf(max);
      }
      if (row.compare === 'min') {
        const min = Math.min(...values);
        return values.indexOf(min);
      }
      if (row.compare === 'max-storage') {
        const maxS = laptops.map(l => Math.max(...l.storage));
        const max = Math.max(...maxS);
        return maxS.indexOf(max);
      }
      return -1;
    }

    content.innerHTML = `
      <button class="modal-close" onclick="Comparator.closeCompareModal()" aria-label="Cerrar">✕</button>
      <div style="padding: var(--space-2xl) var(--space-2xl) var(--space-md);">
        <h2>📊 Comparativa Side-by-Side</h2>
      </div>
      <div class="compare-table-wrapper">
        <table class="compare-table">
          <thead>
            <tr>
              <th>Especificación</th>
              ${laptops.map(l => `
                <th>
                  <img src="${l.image}" alt="${l.name}" class="compare-img"
                       onerror="this.style.display='none'">
                  <div style="font-size:0.75rem;color:var(--accent);margin-bottom:2px;">${l.brand}</div>
                  <div>${l.name}</div>
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows.map(row => {
              const bestIdx = getBestIndex(row);
              return `
                <tr>
                  <td>${row.label}</td>
                  ${laptops.map((l, i) => `
                    <td class="${i === bestIdx ? 'best' : ''}">${row.get(l)}</td>
                  `).join('')}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeCompareModal() {
    const modal = document.getElementById('compare-modal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  return {
    toggle,
    remove,
    updateBar,
    updateCardButtons,
    openCompareModal,
    closeCompareModal
  };
})();
