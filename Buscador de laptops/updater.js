/**
 * LAPTOP DATABASE UPDATER — Node.js Script
 * ==========================================
 * 
 * This script is designed to run daily via:
 *   - Windows Task Scheduler
 *   - Linux/Mac cron job
 *   - Cloud Functions / Cloud Scheduler
 * 
 * SETUP INSTRUCTIONS:
 * 
 * 1. Install Node.js (v18+)
 * 2. Run: npm init -y && npm install node-fetch
 * 3. Set your API keys below
 * 4. Test: node updater.js
 * 5. Schedule daily execution:
 * 
 *    Windows Task Scheduler:
 *      - Action: Start a program
 *      - Program: node
 *      - Arguments: "C:\path\to\updater.js"
 *      - Trigger: Daily at 3:00 AM
 * 
 *    Linux/Mac cron:
 *      crontab -e
 *      0 3 * * * /usr/bin/node /path/to/updater.js >> /var/log/laptop-updater.log 2>&1
 */

const fs = require('fs');
const path = require('path');

// ============================================================
// CONFIGURATION — Set your API keys here
// ============================================================
const CONFIG = {
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY || '',
  GOOGLE_CX: process.env.GOOGLE_SEARCH_ENGINE_ID || '',
  YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY || '',
  DATA_FILE: path.join(__dirname, 'js', 'data.js'),
  LOG_FILE: path.join(__dirname, 'update-log.json')
};

// ============================================================
// MAIN UPDATE FUNCTION
// ============================================================
async function runUpdate() {
  const startTime = Date.now();
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📡 Laptop Database Updater — ${new Date().toISOString()}`);
  console.log(`${'='.repeat(60)}\n`);

  // Validate configuration
  if (!CONFIG.GOOGLE_API_KEY && !CONFIG.YOUTUBE_API_KEY) {
    console.log('⚠️  No API keys configured. Set environment variables:');
    console.log('   GOOGLE_API_KEY=your_key');
    console.log('   GOOGLE_SEARCH_ENGINE_ID=your_cx');
    console.log('   YOUTUBE_API_KEY=your_key');
    console.log('\nTo get API keys:');
    console.log('   Google Custom Search: https://programmablesearchengine.google.com/');
    console.log('   YouTube Data API: https://console.cloud.google.com/apis/library/youtube.googleapis.com');
    console.log('\nExiting without changes.\n');
    return;
  }

  const updates = [];
  const errors = [];

  // Read current data
  console.log('📂 Reading current database...');
  const dataContent = fs.readFileSync(CONFIG.DATA_FILE, 'utf-8');
  
  // Extract laptop names from data (simple regex)
  const nameMatches = dataContent.matchAll(/name:\s*["'](.+?)["']/g);
  const laptopNames = [...nameMatches].map(m => m[1]);
  console.log(`   Found ${laptopNames.length} laptops in database\n`);

  for (const name of laptopNames) {
    console.log(`🔍 Processing: ${name}`);
    
    try {
      // Fetch price data
      if (CONFIG.GOOGLE_API_KEY) {
        const priceData = await searchPrices(name);
        if (priceData) {
          updates.push({ name, type: 'price', data: priceData });
          console.log(`   ✅ Price data found`);
        }
      }

      // Fetch YouTube video
      if (CONFIG.YOUTUBE_API_KEY) {
        const videoId = await searchYouTube(name);
        if (videoId) {
          updates.push({ name, type: 'video', data: videoId });
          console.log(`   ✅ YouTube video found: ${videoId}`);
        }
      }

      // Rate limiting
      await sleep(1500);
    } catch (err) {
      console.log(`   ❌ Error: ${err.message}`);
      errors.push({ name, error: err.message });
    }
  }

  // Write update log
  const log = {
    timestamp: new Date().toISOString(),
    duration: `${((Date.now() - startTime) / 1000).toFixed(1)}s`,
    totalLaptops: laptopNames.length,
    updatesFound: updates.length,
    errors: errors.length,
    updates,
    errors: errors.length > 0 ? errors : undefined
  };

  fs.writeFileSync(CONFIG.LOG_FILE, JSON.stringify(log, null, 2));

  console.log(`\n${'='.repeat(60)}`);
  console.log(`✅ Update complete in ${log.duration}`);
  console.log(`   Updates: ${updates.length} | Errors: ${errors.length}`);
  console.log(`   Log saved to: ${CONFIG.LOG_FILE}`);
  console.log(`${'='.repeat(60)}\n`);
}

// ============================================================
// SEARCH FUNCTIONS (Stubs — activate with API keys)
// ============================================================

async function searchPrices(modelName) {
  if (!CONFIG.GOOGLE_API_KEY) return null;

  // Dynamic import for node-fetch (ESM)
  const fetch = (await import('node-fetch')).default;
  
  const query = encodeURIComponent(`${modelName} buy price USD new`);
  const url = `https://www.googleapis.com/customsearch/v1?key=${CONFIG.GOOGLE_API_KEY}&cx=${CONFIG.GOOGLE_CX}&q=${query}&num=5`;
  
  const response = await fetch(url);
  const data = await response.json();

  if (data.error) {
    throw new Error(data.error.message);
  }

  // Parse prices from search snippets
  const prices = [];
  (data.items || []).forEach(item => {
    const matches = (item.snippet || '').match(/\$[\d,]+\.?\d*/g);
    if (matches) {
      matches.forEach(m => {
        const val = parseFloat(m.replace(/[$,]/g, ''));
        if (val > 100 && val < 10000) prices.push(val);
      });
    }
  });

  if (prices.length > 0) {
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      sources: (data.items || []).slice(0, 3).map(i => ({ title: i.title, link: i.link }))
    };
  }
  return null;
}

async function searchYouTube(modelName) {
  if (!CONFIG.YOUTUBE_API_KEY) return null;

  const fetch = (await import('node-fetch')).default;

  const query = encodeURIComponent(`${modelName} official review 2024`);
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${query}&type=video&maxResults=1&order=relevance&key=${CONFIG.YOUTUBE_API_KEY}`;
  
  const response = await fetch(url);
  const data = await response.json();

  if (data.error) {
    throw new Error(data.error.message);
  }

  if (data.items && data.items.length > 0) {
    return data.items[0].id.videoId;
  }
  return null;
}

// ============================================================
// UTILITY
// ============================================================

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================================
// RUN
// ============================================================
runUpdate().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
