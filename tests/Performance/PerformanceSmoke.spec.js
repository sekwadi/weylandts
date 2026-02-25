// @ts-check
import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';
import { HomePage } from '../../pages/HomePage.js';
import { PLPPage } from '../../pages/PLPPage.js';
import { ProductDetailsPage } from '../../pages/ProductDetailsPage.js';

/**
 * @typedef {PerformanceEntry & { domContentLoadedEventEnd?: number; loadEventEnd?: number; domComplete?: number; responseStart?: number; transferSize?: number; encodedBodySize?: number; responseEnd?: number; responseStatus?: number; initiatorType?: string }} NavEntry
 * @typedef {PerformanceEntry & { renderTime?: number; loadTime?: number }} LCPEntry
 * @typedef {PerformanceEntry & { transferSize?: number; responseEnd?: number; responseStatus?: number; initiatorType?: string }} ResourceEntry
 */

/** Install CLS observer early so we can read it after load. Call before navigation. */
async function installClsObserver(page) {
  await page.addInitScript(() => {
    /** @type {Window & { __clsValue?: number }} */
    const win = window;
    win.__clsValue = 0;
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const e = /** @type {{ hadRecentInput?: boolean; value?: number }} */ (entry);
          if (!e.hadRecentInput && e.value !== undefined) {
            win.__clsValue = (win.__clsValue || 0) + e.value;
          }
        }
      });
      observer.observe({ type: 'layout-shift', buffered: true });
    } catch (_) {}
  });
}

/** Collect navigation, paint, LCP, CLS and resource metrics from the page (run in browser). */
async function collectPageMetrics(page) {
  return page.evaluate(() => {
    /** @type {NavEntry | undefined} */
    const nav = performance.getEntriesByType('navigation')[0];
    const paint = performance.getEntriesByType('paint');
    const navTiming = nav
      ? {
          domContentLoaded: ((nav.domContentLoadedEventEnd || 0) - nav.startTime) / 1000,
          loadEventTime: ((nav.loadEventEnd || 0) - nav.startTime) / 1000,
          loadComplete: ((nav.loadEventEnd || 0) - nav.startTime) / 1000,
          domComplete: ((nav.domComplete || 0) - nav.startTime) / 1000,
          responseStart: ((nav.responseStart || 0) - nav.startTime) / 1000,
          transferSize: nav.transferSize ?? 0,
          encodedBodySize: nav.encodedBodySize ?? 0,
        }
      : {};
    const firstPaint = paint.find((e) => e.name === 'first-paint');
    const firstContentfulPaint = paint.find((e) => e.name === 'first-contentful-paint');
    const fcpMs = firstContentfulPaint ? firstContentfulPaint.startTime : null;

    let lcp = null;
    try {
      const lcpEntries = /** @type {LCPEntry[]} */ (performance.getEntriesByType('largest-contentful-paint'));
      if (lcpEntries.length > 0) {
        const last = lcpEntries[lcpEntries.length - 1];
        lcp = ((last.renderTime ?? last.loadTime ?? last.startTime) || 0) / 1000;
      }
    } catch (_) {}
    const win = /** @type {Window & { __clsValue?: number }} */ (window);
    const cls = typeof win.__clsValue === 'number' ? win.__clsValue : null;

    const resources = /** @type {ResourceEntry[]} */ (performance.getEntriesByType('resource'));
    const totalBytes = resources.reduce((sum, r) => sum + (r.transferSize || 0), 0);
    const failed = resources.filter(
      (r) =>
        ((r.responseEnd ?? 0) === 0 && r.duration === 0) ||
        (typeof r.responseStatus !== 'undefined' && r.responseStatus >= 400)
    );
    const slowest = [...resources]
      .filter((r) => r.duration > 0)
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 10)
      .map((r) => ({
        url: (r.name || '').slice(0, 500),
        duration: Math.round(r.duration),
        durationMs: Math.round(r.duration),
        size: r.transferSize ?? null,
        status: typeof r.responseStatus !== 'undefined' ? r.responseStatus : null,
        type: r.initiatorType || 'other',
      }));

    return {
      metrics: {
        loadEventTime: navTiming.loadEventTime,
        domContentLoaded: navTiming.domContentLoaded,
        ttfb: nav ? ((nav.responseStart || 0) - nav.startTime) / 1000 : null,
        totalNavigationDuration: navTiming.loadEventTime,
        transferSize: nav ? (nav.transferSize ?? 0) : 0,
        LCP: lcp,
        CLS: cls,
        FCP: fcpMs != null ? fcpMs / 1000 : null,
      },
      network: {
        totalRequests: resources.length,
        successfulRequests: resources.length - failed.length,
        failedRequests: failed.length,
        totalBytes,
      },
      failedRequests: failed.slice(0, 20).map((r) => ({ url: (r.name || '').slice(0, 200) })),
      slowestRequests: slowest,
    };
  });
}

/** Write perf result to test output dir so perf:analyze can find it. */
function writePerfJson(testInfo, pageName, data, browser, testDate) {
  const dir = testInfo.outputDir;
  if (!dir) return;
  const outPath = path.join(dir, `${pageName}.perf.json`);
  fs.mkdirSync(dir, { recursive: true });
  const payload = {
    pageName: data.pageName || pageName.toUpperCase(),
    url: data.url,
    browser: browser || 'chromium',
    testDate: testDate || new Date().toISOString(),
    metrics: data.metrics || {},
    network: data.network || {},
    failedRequests: data.failedRequests || [],
    slowestRequests: data.slowestRequests || [],
  };
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
}

function getBrowserName(page) {
  try {
    const browser = page.context().browser();
    return browser ? browser.browserType().name() : 'chromium';
  } catch {
    return 'chromium';
  }
}

test.describe('Performance smoke', () => {
  test('homepage – collect metrics and write home.perf.json', async ({ page }, testInfo) => {
    await installClsObserver(page);
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await expect(home.header).toBeVisible({ timeout: 15_000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 2000));
    const data = await collectPageMetrics(page);
    data.pageName = 'HOME';
    data.url = page.url();
    writePerfJson(testInfo, 'home', data, getBrowserName(page), new Date().toISOString());
  });

  test('PLP – collect metrics and write plp.perf.json', async ({ page }, testInfo) => {
    await installClsObserver(page);
    const home = new HomePage(page);
    const plp = new PLPPage(page);
    await home.goto();
    await page.waitForLoadState('domcontentloaded');
    await plp.goto('/furniture');
    await page.waitForLoadState('domcontentloaded');
    await plp.productCards.first().waitFor({ state: 'attached', timeout: 20_000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 2000));
    const data = await collectPageMetrics(page);
    data.pageName = 'PLP';
    data.url = page.url();
    writePerfJson(testInfo, 'plp', data, getBrowserName(page), new Date().toISOString());
  });

  test('PDP – collect metrics and write pdp.perf.json', async ({ page }, testInfo) => {
    await installClsObserver(page);
    const pdp = new ProductDetailsPage(page);
    await pdp.goto('amalfiarmchairbrique-i00006854');
    await page.waitForLoadState('load');
    await expect(pdp.productTitle).toBeVisible({ timeout: 15_000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 2000));
    const data = await collectPageMetrics(page);
    data.pageName = 'PDP';
    data.url = page.url();
    writePerfJson(testInfo, 'pdp', data, getBrowserName(page), new Date().toISOString());
  });
});
