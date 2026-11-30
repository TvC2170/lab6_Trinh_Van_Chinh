const fs = require('node:fs');
const path = require('node:path');

async function main() {

const resultsDir = path.resolve('results');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(resultsDir, name), 'utf8'));
const newman = readJson('newman-report.json');
const zap = readJson('zap-report.json');
const previousSummary = fs.existsSync(path.join(resultsDir, 'summary.json'))
  ? readJson('summary.json')
  : {};
const sites = Array.isArray(zap.site) ? zap.site : [];
const alerts = sites.flatMap((site) => Array.isArray(site.alerts) ? site.alerts : []);
const severity = { high: 0, medium: 0, low: 0, informational: 0 };
for (const alert of alerts) {
  const code = String(alert.riskcode ?? '0');
  if (code === '3') severity.high += 1;
  else if (code === '2') severity.medium += 1;
  else if (code === '1') severity.low += 1;
  else severity.informational += 1;
}

let sonarIssues = previousSummary.sonarIssues ?? null;
let sonarIssueTypes = previousSummary.sonarIssueTypes ?? { bugs: null, vulnerabilities: null, codeSmells: null };
if (process.env.SONAR_TOKEN && process.env.SONAR_HOST_URL) {
  const auth = Buffer.from(`${process.env.SONAR_TOKEN}:`).toString('base64');
  const response = await fetch(`${process.env.SONAR_HOST_URL}/api/issues/search?componentKeys=devops-lab6&resolved=false&ps=500`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  if (response.ok) {
    const body = await response.json();
    sonarIssues = Number(body.total || 0);
    sonarIssueTypes = {
      bugs: body.issues.filter((item) => item.type === 'BUG').length,
      vulnerabilities: body.issues.filter((item) => item.type === 'VULNERABILITY').length,
      codeSmells: body.issues.filter((item) => item.type === 'CODE_SMELL').length,
    };
  }
}

const summary = {
  apiRequests: newman.run.stats.requests.total,
  assertions: newman.run.stats.assertions.total,
  assertionsPassed: newman.run.stats.assertions.total - newman.run.stats.assertions.failed,
  assertionsFailed: newman.run.stats.assertions.failed,
  zapAlertInstances: alerts.length,
  zapSeverity: severity,
  sonarIssues,
  sonarIssueTypes,
};
fs.writeFileSync(path.join(resultsDir, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);

const sonarText = sonarIssues === null ? 'Not available' : `${sonarIssues} (${sonarIssueTypes.bugs} bugs, ${sonarIssueTypes.vulnerabilities} vulnerabilities, ${sonarIssueTypes.codeSmells} code smells)`;
const rows = [
  ['Tiêu chí', 'Postman / Newman', 'OWASP ZAP', 'SonarQube'],
  ['Loại kiểm thử', 'Functional API test', 'DAST', 'SAST'],
  ['Chạy ứng dụng?', 'Có', 'Có', 'Không'],
  ['Phát hiện chính', 'Sai response, status code, contract API', 'XSS, headers thiếu, lỗi runtime', 'Bugs, code smells, security hotspots'],
  ['Cần source code?', 'Không', 'Không', 'Có'],
  ['Giai đoạn CI', 'Sau deploy', 'Sau deploy', 'Trước / trong build'],
  ['Kết quả lab', `${summary.apiRequests} requests; ${summary.assertionsPassed}/${summary.assertions} assertions passed`, `${alerts.length} alert instances (High ${severity.high}, Medium ${severity.medium}, Low ${severity.low}, Info ${severity.informational})`, sonarText],
];
const escapeHtml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><title>Lab 6 Test Comparison</title><style>body{font:18px Arial,sans-serif;margin:48px;color:#172033}h1{color:#102a43}table{border-collapse:collapse;width:100%;margin-top:24px}th,td{border:1px solid #93a4b7;padding:16px;text-align:left;vertical-align:top}th{background:#1f4e78;color:white}tr:nth-child(even){background:#eef4f8}.note{margin-top:24px;color:#425466}</style><h1>Lab 6 — Test Type Comparison</h1><p>Generated from the latest CI run reports.</p><table>${rows.map((row, index) => `<tr>${row.map((cell) => index === 0 ? `<th>${escapeHtml(cell)}</th>` : `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</table><p class="note">All three test layers complement each other: SAST analyzes source, Newman checks API behavior, and ZAP probes the running application.</p></html>`;
fs.writeFileSync(path.join(resultsDir, 'comparison.html'), `${html}\n`);
const markdown = [
  '# Lab 6 — Kết quả và so sánh kiểm thử',
  '',
  '| Tiêu chí | Postman / Newman | OWASP ZAP | SonarQube |',
  '|---|---|---|---|',
  ...rows.slice(1).map((row) => `| ${row.map((cell) => String(cell).replaceAll('|', '\\|')).join(' | ')} |`),
  '',
  'SAST phân tích source trước / trong build; Newman xác nhận API sau deploy; DAST dò bảo mật trên ứng dụng đang chạy. Ba lớp này bổ trợ nhau.',
  '',
].join('\n');
fs.writeFileSync(path.join(resultsDir, 'comparison.md'), markdown);
process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
