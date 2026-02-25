/**
 * Analyze performance test result (.perf.json) files.
 * Usage:
 *   node utils/analyzePerf.js [pageNameOrPath]
 *   npm run perf:analyze -- [pageName]
 *
 * Examples:
 *   node utils/analyzePerf.js           → most recent .perf.json
 *   node utils/analyzePerf.js home       → most recent home.perf.json
 *   node utils/analyzePerf.js test-results/run-123/home.perf.json
 */

const fs = require('fs');
const path = require('path');

const TEST_RESULTS_DIR = path.resolve(__dirname, '..', 'test-results');

// Severity thresholds: [goodMax, mediumMax] -> above mediumMax = high/critical
const THRESHOLDS = {
  loadEventTime: [3, 5],           // seconds
  domContentLoaded: [2, 3],
  ttfb: [0.2, 0.6],
  LCP: [2.5, 4],
  CLS: [0.1, 0.25],
  FCP: [1.8, 3],
};

function severity(value, key) {
  if (value == null || typeof value !== 'number') return '';
  const t = THRESHOLDS[key];
  if (!t) return '';
  const [goodMax, mediumMax] = t;
  if (value <= goodMax) return '✅ GOOD';
  if (value <= mediumMax) return '📊 MEDIUM';
  if (value <= mediumMax * 1.5) return '⚠️ HIGH';
  return '🚨 CRITICAL';
}

function findPerfFiles(dir, pageName = null) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      results.push(...findPerfFiles(full, pageName));
    } else if (e.isFile() && e.name.endsWith('.perf.json')) {
      if (!pageName || e.name === `${pageName}.perf.json`) {
        const stat = fs.statSync(full);
        results.push({ path: full, mtime: stat.mtimeMs });
      }
    }
  }
  return results;
}

function resolveInput(arg) {
  if (!arg) {
    const all = findPerfFiles(TEST_RESULTS_DIR);
    if (all.length === 0) return null;
    all.sort((a, b) => b.mtime - a.mtime);
    return all[0].path;
  }
  const hasPath = arg.includes(path.sep) || arg.endsWith('.perf.json');
  if (hasPath) {
    const resolved = path.isAbsolute(arg) ? arg : path.resolve(process.cwd(), arg);
    return fs.existsSync(resolved) ? resolved : null;
  }
  const byPage = findPerfFiles(TEST_RESULTS_DIR, arg);
  if (byPage.length === 0) return null;
  byPage.sort((a, b) => b.mtime - a.mtime);
  return byPage[0].path;
}

function formatSeconds(s) {
  if (s == null || typeof s !== 'number') return 'N/A';
  return `${s.toFixed(2)}s`;
}

function formatBytes(bytes) {
  if (bytes == null || typeof bytes !== 'number') return 'N/A';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${bytes} B`;
}

function printReport(filePath, data) {
  const metrics = data.metrics || {};
  const network = data.network || {};
  const pageName = (data.pageName || path.basename(filePath, '.perf.json')).toUpperCase();
  const url = data.url || 'N/A';
  const browser = data.browser || 'chromium';
  const testDate = data.testDate || 'N/A';

  const loadEventTime = metrics.loadEventTime ?? metrics.loadComplete;
  const domContentLoaded = metrics.domContentLoaded;
  const ttfb = metrics.ttfb ?? metrics.TTFB;
  const transferSize = metrics.transferSize ?? 0;
  const totalNavDuration = metrics.totalNavigationDuration ?? loadEventTime;
  const lcp = metrics.LCP ?? metrics.lcp;
  const cls = metrics.CLS ?? metrics.cls;
  const fcp = metrics.FCP ?? metrics.fcp;

  const totalRequests = network.totalRequests ?? 0;
  const successfulRequests = network.successfulRequests ?? totalRequests;
  const failedCount = network.failedRequests ?? 0;
  const totalBytes = network.totalBytes ?? 0;

  const failedList = data.failedRequests || [];
  const slowest = (data.slowestRequests || []).slice(0, 5);

  const line = '================================================================================';
  const thin = '--------------------------------------------------------------------------------';

  console.log('');
  console.log(line);
  console.log('PERFORMANCE ANALYSIS REPORT');
  console.log(line);
  console.log('Page:', pageName);
  console.log('URL:', url);
  console.log('Browser:', browser);
  console.log('Test Date:', testDate);
  console.log(line);
  console.log('');

  console.log('📊 NAVIGATION METRICS');
  console.log(thin);
  console.log('Load Event Time:', formatSeconds(loadEventTime), severity(loadEventTime, 'loadEventTime'));
  console.log('DOM Content Loaded:', formatSeconds(domContentLoaded), severity(domContentLoaded, 'domContentLoaded'));
  console.log('Time to First Byte:', formatSeconds(ttfb), severity(ttfb, 'ttfb'));
  console.log('Total Navigation Duration:', formatSeconds(totalNavDuration));
  console.log('Transfer Size:', formatBytes(transferSize));
  console.log('');

  console.log('⚡ WEB VITALS');
  console.log(thin);
  console.log('LCP (Largest Contentful Paint):', formatSeconds(lcp), severity(lcp, 'LCP'));
  console.log('CLS (Cumulative Layout Shift):', cls != null ? cls.toFixed(3) : 'N/A', severity(cls, 'CLS'));
  console.log('FCP (First Contentful Paint):', formatSeconds(fcp), severity(fcp, 'FCP'));
  console.log('');

  console.log('🌐 NETWORK METRICS');
  console.log(thin);
  console.log('Total Requests:', totalRequests);
  console.log('Successful Requests:', successfulRequests);
  console.log('Failed Requests:', failedCount);
  console.log('');
  console.log('Total Bytes:', formatBytes(totalBytes));
  console.log('');
  console.log('🐌 Slowest Requests (Top 5):');
  slowest.forEach((r, i) => {
    const urlStr = (r.url || r.name || '').trim();
    const durationSec = (r.duration ?? r.durationMs ?? 0) / 1000;
    const sizeStr = r.size != null ? formatBytes(r.size) : 'N/A';
    const status = r.status != null ? r.status : 'N/A';
    const type = r.type || 'other';
    console.log(`  ${i + 1}. ${urlStr}`);
    console.log(`     Duration: ${durationSec.toFixed(2)}s, Size: ${sizeStr}, Status: ${status}, Type: ${type}`);
  });
  console.log('');
  console.log(line);
  console.log('📋 SUMMARY');
  console.log(line);
  console.log('');
  console.log('💡 Next Steps:');
  console.log('  1. Review the issues and warnings above');
  console.log('  2. Check if issues are consistent across multiple test runs');
  console.log('  3. Use the reporting template in docs/PERFORMANCE_METRICS_GUIDE.md');
  console.log('  4. Attach this JSON file when reporting to developers');
  console.log('');
  console.log(line);
}

function main() {
  const arg = process.argv[2];
  const filePath = resolveInput(arg);
  if (!filePath) {
    console.error('No .perf.json found.');
    if (arg) {
      console.error('  Page or path:', arg);
      console.error('  Looked in:', TEST_RESULTS_DIR);
    } else {
      console.error('  Run performance tests first: npm run perf');
      console.error('  Then run: npm run perf:analyze -- home');
    }
    process.exit(1);
  }
  let data;
  try {
    data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    console.error('Failed to read', filePath, err.message);
    process.exit(1);
  }
  printReport(filePath, data);
}

main();
