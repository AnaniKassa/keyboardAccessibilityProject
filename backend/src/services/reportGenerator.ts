import type { NavigationResult } from '@navigation-tester/detection';

export async function generatePDFReport(result: NavigationResult): Promise<Buffer> {
  const html = await generateHTMLReport(result);
  
  try {
    const puppeteer = require('puppeteer');
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' },
    });
    await browser.close();
    return Buffer.from(pdf);
  } catch (error) {
    throw new Error(`PDF generation failed: ${error}`);
  }
}

export async function generateHTMLReport(result: NavigationResult): Promise<string> {
  const { url, detection, scoring, metadata } = result;

  const criteriaRows = scoring.criteria.map((criteria) => {
    const statusIcon = criteria.passed ? '✅' : criteria.requiresManualCheck ? '⚠️' : '❌';
    const statusText = criteria.passed ? 'PASS' : criteria.requiresManualCheck ? 'MANUAL CHECK' : 'FAIL';
    
    const subsectionRows = criteria.subsections.map((sub) => {
      const subStatusIcon = sub.passed ? '✅' : sub.requiresManualCheck ? '⚠️' : '❌';
      return `
        <tr>
          <td style="padding-left: 30px;">${subStatusIcon} ${sub.name}</td>
          <td>${sub.standard}</td>
          <td>${sub.passed ? 'PASS' : sub.requiresManualCheck ? 'MANUAL CHECK' : 'FAIL'}</td>
          <td>${sub.description}</td>
        </tr>
      `;
    }).join('');

    return `
      <tr style="background-color: ${criteria.passed ? '#d4edda' : criteria.requiresManualCheck ? '#fff3cd' : '#f8d7da'};">
        <td><strong>${statusIcon} ${criteria.name}</strong></td>
        <td>-</td>
        <td><strong>${statusText}</strong></td>
        <td>${criteria.feedback.join('; ')}</td>
      </tr>
      ${subsectionRows}
    `;
  }).join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Navigation Accessibility Report - ${url}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
    }
    h1 { color: #2c3e50; }
    h2 { color: #34495e; margin-top: 30px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
    }
    th, td {
      border: 1px solid #ddd;
      padding: 12px;
      text-align: left;
    }
    th {
      background-color: #34495e;
      color: white;
    }
    .summary {
      background-color: #f8f9fa;
      padding: 20px;
      border-radius: 5px;
      margin: 20px 0;
    }
    .issue-list {
      background-color: #fff3cd;
      padding: 15px;
      border-left: 4px solid #ffc107;
      margin: 10px 0;
    }
    .evidence {
      font-size: 0.9em;
      color: #666;
      margin-top: 5px;
    }
  </style>
</head>
<body>
  <h1>Keyboard Navigation Accessibility Report</h1>
  
  <div class="summary">
    <h2>Summary</h2>
    <p><strong>URL:</strong> ${url}</p>
    <p><strong>Page Title:</strong> ${metadata.pageTitle}</p>
    <p><strong>Test Date:</strong> ${new Date(result.timestamp).toLocaleString()}</p>
    <p><strong>Test Duration:</strong> ${metadata.testDuration}ms</p>
    <p><strong>Overall Status:</strong> ${scoring.overallPassed ? '✅ PASS' : '❌ FAIL'}</p>
    <p><strong>Total Focusable Elements:</strong> ${metadata.focusableElements}</p>
    <p><strong>Criteria Passed:</strong> ${scoring.summary.passedCriteria}/${scoring.summary.totalCriteria}</p>
    <p><strong>Manual Checks Required:</strong> ${scoring.summary.manualCheckRequired}</p>
  </div>

  <h2>Evaluation Criteria</h2>
  <table>
    <thead>
      <tr>
        <th>Criteria</th>
        <th>Standard</th>
        <th>Status</th>
        <th>Description</th>
      </tr>
    </thead>
    <tbody>
      ${criteriaRows}
    </tbody>
  </table>

  <h2>Issues Detected</h2>
  
  ${detection.focusTraps.length > 0 ? `
    <div class="issue-list">
      <h3>Focus Traps (${detection.focusTraps.length})</h3>
      ${detection.focusTraps.map((trap) => `
        <p><strong>${trap.type.toUpperCase()}:</strong> ${trap.description}</p>
        <div class="evidence">Evidence: ${trap.evidence.join('; ')}</div>
      `).join('')}
    </div>
  ` : ''}

  ${detection.skippedElements.length > 0 ? `
    <div class="issue-list">
      <h3>Skipped Elements (${detection.skippedElements.length})</h3>
      ${detection.skippedElements.map((skip) => `
        <p><strong>${skip.element.id}:</strong> ${skip.description}</p>
      `).join('')}
    </div>
  ` : ''}

  ${detection.invisibleIndicators.length > 0 ? `
    <div class="issue-list">
      <h3>Invisible Focus Indicators (${detection.invisibleIndicators.length})</h3>
      ${detection.invisibleIndicators.map((el) => `
        <p><strong>${el.id}:</strong> Element has invisible or unclear focus indicator</p>
      `).join('')}
    </div>
  ` : ''}

  ${detection.nonFunctionalInteractions.length > 0 ? `
    <div class="issue-list">
      <h3>Non-Functional Interactions (${detection.nonFunctionalInteractions.length})</h3>
      ${detection.nonFunctionalInteractions.map((issue) => `
        <p><strong>${issue.element.id}:</strong> ${issue.actual}</p>
        <div class="evidence">Expected: ${issue.expected}</div>
      `).join('')}
    </div>
  ` : ''}

  ${detection.missingSkipLink ? `
    <div class="issue-list">
      <h3>Missing Skip Link</h3>
      <p>No "skip to main content" link found. This violates WCAG 2.4.1 - Bypass Blocks.</p>
    </div>
  ` : ''}

  <h2>Tab Order</h2>
  <p>Total elements in tab sequence: ${detection.tabOrder.length}</p>
  <ol>
    ${detection.tabOrder.slice(0, 50).map((el) => `
      <li>${el.tagName}${el.id ? ` (#${el.id})` : ''} - ${el.textContent.substring(0, 50)}</li>
    `).join('')}
    ${detection.tabOrder.length > 50 ? `<li>... and ${detection.tabOrder.length - 50} more elements</li>` : ''}
  </ol>

  <h2>Improvements</h2>
  <ul>
    ${scoring.criteria.flatMap((c) => c.feedback).map((f) => `<li>${f}</li>`).join('')}
  </ul>

  <footer style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 0.9em;">
    <p>Generated by Navigation Tester - Keyboard Accessibility Testing Tool</p>
  </footer>
</body>
</html>
  `;
}

export function generateJSONReport(result: NavigationResult): NavigationResult {
  return result;
}


