/* ============================================================
   DATA SERVICE — API Integration Interface (Ready to Connect)
   ============================================================
   
   This module provides the interface for connecting to external
   APIs for real-time price updates and data synchronization.
   
   Currently uses local data from data.js. To enable live updates:
   1. Set up API keys (see comments per function)
   2. Uncomment the fetch calls
   3. Configure the updater.js script for daily cron execution
   ============================================================ */

const DataService = (() => {
  'use strict';

  const CONFIG = {
    // Google Custom Search API
    // Set up at: https://programmablesearchengine.google.com/
    googleApiKey: '', // YOUR_GOOGLE_API_KEY
    googleSearchEngineId: '', // YOUR_SEARCH_ENGINE_ID

    // YouTube Data API v3
    // Enable at: https://console.cloud.google.com/apis/library/youtube.googleapis.com
    youtubeApiKey: '', // YOUR_YOUTUBE_API_KEY

    // Cache duration (ms) — 24 hours
    cacheDuration: 24 * 60 * 60 * 1000,
  };

  /**
   * Fetch current prices for a laptop model via Google Custom Search
   * Searches Amazon, eBay, B&H for pricing data
   * 
   * @param {string} modelName - e.g. "MacBook Air M3 2024"
   * @returns {Promise<Object>} - { priceNew: {min, max}, priceUsed: {min, max}, links: {} }
   */
  async function fetchPrices(modelName) {
    if (!CONFIG.googleApiKey) {
      console.log('[DataService] Google API key not configured — using local data');
      return null;
    }

    /* 
    // READY TO ACTIVATE:
    try {
      const query = encodeURIComponent(`${modelName} price buy USD`);
      const url = `https://www.googleapis.com/customsearch/v1?key=${CONFIG.googleApiKey}&cx=${CONFIG.googleSearchEngineId}&q=${query}&num=10`;
      const response = await fetch(url);
      const data = await response.json();
      
      // Parse price data from search results
      const prices = parsePriceResults(data.items || []);
      return prices;
    } catch (error) {
      console.error('[DataService] Price fetch error:', error);
      return null;
    }
    */

    return null;
  }

  /**
   * Fetch official launch/review video from YouTube
   * 
   * @param {string} modelName - e.g. "MacBook Air M3 2024"
   * @returns {Promise<string|null>} - YouTube video ID
   */
  async function fetchYouTubeVideo(modelName) {
    if (!CONFIG.youtubeApiKey) {
      console.log('[DataService] YouTube API key not configured — using local data');
      return null;
    }

    /*
    // READY TO ACTIVATE:
    try {
      const query = encodeURIComponent(`${modelName} official launch review`);
      const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${query}&type=video&maxResults=1&order=relevance&key=${CONFIG.youtubeApiKey}`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.items && data.items.length > 0) {
        return data.items[0].id.videoId;
      }
      return null;
    } catch (error) {
      console.error('[DataService] YouTube fetch error:', error);
      return null;
    }
    */

    return null;
  }

  /**
   * Sync entire database — called by updater.js
   * Iterates all laptops and updates prices + videos
   */
  async function syncDatabase() {
    console.log('[DataService] Starting database sync...');
    const updates = [];

    for (const laptop of LAPTOPS_DB) {
      const prices = await fetchPrices(laptop.name);
      const videoId = await fetchYouTubeVideo(laptop.name);

      if (prices || videoId) {
        updates.push({
          id: laptop.id,
          ...(prices && { priceNew: prices.priceNew, priceUsed: prices.priceUsed }),
          ...(videoId && { youtubeVideoId: videoId }),
          lastUpdated: new Date().toISOString()
        });
      }

      // Rate limiting — 1 second between requests
      await new Promise(r => setTimeout(r, 1000));
    }

    console.log(`[DataService] Sync complete. ${updates.length} laptops updated.`);
    return updates;
  }

  /**
   * Get cached data or fetch fresh
   */
  function getCachedOrFetch(key, fetchFn) {
    try {
      const cached = localStorage.getItem(`ds_cache_${key}`);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < CONFIG.cacheDuration) {
          return Promise.resolve(data);
        }
      }
    } catch(e) { /* ignore */ }

    return fetchFn().then(data => {
      if (data) {
        try {
          localStorage.setItem(`ds_cache_${key}`, JSON.stringify({
            data,
            timestamp: Date.now()
          }));
        } catch(e) { /* storage full */ }
      }
      return data;
    });
  }

  /**
   * Check API connection status
   */
  function getStatus() {
    return {
      googleSearch: !!CONFIG.googleApiKey,
      youtubeData: !!CONFIG.youtubeApiKey,
      localData: LAPTOPS_DB.length,
      lastSync: localStorage.getItem('ds_lastSync') || 'Never'
    };
  }

  return {
    fetchPrices,
    fetchYouTubeVideo,
    syncDatabase,
    getCachedOrFetch,
    getStatus
  };
})();
