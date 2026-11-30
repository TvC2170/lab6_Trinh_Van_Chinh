const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function main() {
const resultsDir = path.resolve('results');
const screenshotsDir = path.resolve('screenshots');
fs.mkdirSync(screenshotsDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });

try {
  const zapReport = path.join(resultsDir, 'zap-report.html');
  if (fs.existsSync(zapReport)) {
    await page.goto(pathToFileURL(zapReport).href, { waitUntil: 'load' });
    await page.screenshot({ path: path.join(screenshotsDir, '02-zap-alerts.png'), fullPage: true });
  }

  const sonarUrl = process.env.SONAR_HOST_URL || 'http://127.0.0.1:9000';
  await page.goto(`${sonarUrl}/sessions/new`, { waitUntil: 'domcontentloaded' });
  await page.locator('input[name="login"]').fill('admin');
  await page.locator('input[name="password"]').fill(process.env.SONAR_PASSWORD || '');
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(2500);

  await page.goto(`${sonarUrl}/dashboard?id=devops-lab6`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: path.join(screenshotsDir, '03-sonarqube-dashboard.png'), fullPage: false });

  await page.goto(`${sonarUrl}/project/issues?id=devops-lab6&resolved=false`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: path.join(screenshotsDir, '04-sonarqube-issues.png'), fullPage: false });

  const comparison = path.join(resultsDir, 'comparison.html');
  await page.goto(pathToFileURL(comparison).href, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(screenshotsDir, '05-comparison-table.png'), fullPage: true });
} finally {
  await browser.close();
}
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
