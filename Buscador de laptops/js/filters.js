/* ============================================================
   FILTERS ENGINE — Profile-based and Manual checkbox filtering
   ============================================================ */

const Filters = (() => {
  'use strict';

  /**
   * Filter laptops by user profile.
   * Scores each laptop based on how well it fits the profile requirements.
   * Returns sorted array (best match first).
   */
  function filterByProfile(profileKey) {
    const req = PROFILE_REQUIREMENTS[profileKey];
    if (!req) return [];

    return LAPTOPS_DB
      .map(laptop => {
        let score = 0;
        let matches = true;

        // Check if laptop lists this profile
        if (laptop.profiles.includes(profileKey)) {
          score += 30;
        }

        // RAM check — max available RAM must meet minimum
        const maxRAM = Math.max(...laptop.ram);
        if (maxRAM >= req.minRAM) {
          score += 15;
          if (maxRAM >= req.minRAM * 2) score += 5;
        } else {
          matches = false;
        }

        // Storage check
        const maxStorage = Math.max(...laptop.storage);
        if (maxStorage >= req.minStorage) {
          score += 10;
          if (maxStorage >= req.minStorage * 2) score += 5;
        } else {
          matches = false;
        }

        // Battery check
        if (laptop.battery.wh >= req.minBattery) {
          score += 10;
          if (laptop.battery.wh >= 70) score += 5;
        }

        // Processor tier check
        if (req.preferredTiers.includes(laptop.processor.tier)) {
          score += 15;
        }

        // Panel preference
        if (req.preferredPanel.length > 0) {
          if (req.preferredPanel.includes(laptop.display.type)) {
            score += 10;
          }
        } else {
          score += 5; // No preference = slight bonus for any
        }

        // Refresh rate
        if (laptop.display.refreshRate >= req.minRefreshRate) {
          score += 10;
          if (laptop.display.refreshRate >= 120) score += 5;
        } else if (req.minRefreshRate > 60) {
          matches = false;
        }

        // GPU requirement
        if (req.needsGPU) {
          const hasDiscrete = laptop.gpu.toLowerCase().includes('rtx') ||
                              laptop.gpu.toLowerCase().includes('radeon rx') ||
                              laptop.gpu.toLowerCase().includes('m3 pro') ||
                              laptop.gpu.toLowerCase().includes('m3 max');
          if (hasDiscrete) {
            score += 20;
          } else {
            score -= 10;
          }
        }

        return { laptop, score, matches };
      })
      .filter(item => item.matches || item.score > 30) // Allow near-matches
      .sort((a, b) => b.score - a.score)
      .map(item => item.laptop);
  }

  /**
   * Filter by manual checkbox selections.
   * Logic: OR within a category, AND across categories.
   * @param {Object} selections - { processors: [], ram: [], storage: [], screenSize: [], screenType: [], battery: [] }
   */
  function filterBySpecs(selections) {
    return LAPTOPS_DB.filter(laptop => {
      // Processor filter (OR)
      if (selections.processors && selections.processors.length > 0) {
        const matchesProcessor = selections.processors.some(p => {
          const pLower = p.toLowerCase();
          const tierMap = {
            'intel i3': 'i3', 'intel i5': 'i5', 'intel i7': 'i7', 'intel i9': 'i9',
            'amd ryzen 3': 'ryzen3', 'amd ryzen 5': 'ryzen5', 'amd ryzen 7': 'ryzen7', 'amd ryzen 9': 'ryzen9'
          };
          const tier = tierMap[pLower];
          if (tier) return laptop.processor.tier === tier;
          // Apple / special
          if (pLower.includes('apple') || pLower.includes('m3')) {
            return laptop.processor.brand === 'Apple';
          }
          return false;
        });
        if (!matchesProcessor) return false;
      }

      // RAM filter (OR)
      if (selections.ram && selections.ram.length > 0) {
        const matchesRAM = selections.ram.some(r => {
          const val = parseInt(r);
          return laptop.ram.includes(val);
        });
        if (!matchesRAM) return false;
      }

      // Storage filter (OR)
      if (selections.storage && selections.storage.length > 0) {
        const matchesStorage = selections.storage.some(s => {
          const val = parseInt(s);
          return laptop.storage.includes(val);
        });
        if (!matchesStorage) return false;
      }

      // Screen Size filter (OR)
      if (selections.screenSize && selections.screenSize.length > 0) {
        const matchesSize = selections.screenSize.some(s => {
          if (s === '13"-13.9"') return laptop.display.size >= 13 && laptop.display.size < 14;
          if (s === '14"-14.9"') return laptop.display.size >= 14 && laptop.display.size < 15;
          if (s === '15.6"') return laptop.display.size >= 15 && laptop.display.size < 16;
          if (s === '16"+') return laptop.display.size >= 16;
          if (s === '17"+') return laptop.display.size >= 17;
          return false;
        });
        if (!matchesSize) return false;
      }

      // Screen Type filter (OR)
      if (selections.screenType && selections.screenType.length > 0) {
        const matchesType = selections.screenType.some(t => {
          if (t === 'OLED') return laptop.display.type === 'OLED';
          if (t === 'IPS') return laptop.display.type === 'IPS';
          if (t === '120Hz+') return laptop.display.refreshRate >= 120;
          return false;
        });
        if (!matchesType) return false;
      }

      // Battery filter (OR)
      if (selections.battery && selections.battery.length > 0) {
        const matchesBattery = selections.battery.some(b => {
          if (b === '<50Wh') return laptop.battery.wh < 50;
          if (b === '50-70Wh') return laptop.battery.wh >= 50 && laptop.battery.wh <= 70;
          if (b === '>70Wh') return laptop.battery.wh > 70;
          return false;
        });
        if (!matchesBattery) return false;
      }

      return true;
    });
  }

  /**
   * Sort results
   */
  function sortLaptops(laptops, sortBy) {
    const copy = [...laptops];
    switch(sortBy) {
      case 'price-low':
        return copy.sort((a, b) => a.priceNew.min - b.priceNew.min);
      case 'price-high':
        return copy.sort((a, b) => b.priceNew.min - a.priceNew.min);
      case 'name':
        return copy.sort((a, b) => a.name.localeCompare(b.name));
      case 'brand':
        return copy.sort((a, b) => a.brand.localeCompare(b.brand));
      case 'battery':
        return copy.sort((a, b) => b.battery.wh - a.battery.wh);
      case 'weight':
        return copy.sort((a, b) => a.weight - b.weight);
      default:
        return copy;
    }
  }

  /**
   * Get manual filter selections from DOM checkboxes
   */
  function getManualSelections() {
    const get = (name) => {
      return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`))
                   .map(el => el.value);
    };
    return {
      processors: get('processor'),
      ram: get('ram'),
      storage: get('storage'),
      screenSize: get('screenSize'),
      screenType: get('screenType'),
      battery: get('battery')
    };
  }

  return {
    filterByProfile,
    filterBySpecs,
    sortLaptops,
    getManualSelections
  };
})();
