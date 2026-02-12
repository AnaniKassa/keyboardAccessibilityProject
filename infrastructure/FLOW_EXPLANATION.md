# System Flow Explanation

## Overview
This document explains how requests and data flow through the Keyboard Navigation Tester application from start to finish.

---

## Complete User Journey Flow

### Phase 1: User Accesses the Application

```
User Browser
    │
    │ 1. User types URL or clicks link
    │
    ▼
S3 Bucket (Frontend)
    │
    │ 2. S3 serves static React application files
    │    - index.html
    │    - JavaScript bundles
    │    - CSS files
    │    - Assets
    │
    ▼
User Browser
    │
    │ 3. React app loads and displays UI
    │    - URL input field
    │    - "Test" button
    │    - Results display area
```

**What happens:**
- User navigates to the application URL
- S3 static website hosting serves the React app directly (no CloudFront)
- React app loads in the browser and displays the testing interface

---

### Phase 2: User Submits a URL for Testing

```
User Browser (React App)
    │
    │ 1. User enters URL (e.g., "https://example.com")
    │    and clicks "Test" button
    │
    │ 2. React app makes HTTP POST request
    │    POST /api/test/url
    │    Body: { "url": "https://example.com" }
    │
    ▼
API Gateway
    │
    │ 3. API Gateway receives request
    │    - Validates request format
    │    - Checks CORS headers
    │    - Routes to Lambda function
    │
    ▼
Lambda Function: Test Navigation
    │
    │ 4. Lambda function starts execution
    │    - Memory: 2048 MB
    │    - Timeout: 10 minutes
    │
    │ 5. Lambda launches Playwright browser
    │    - Opens headless Chromium
    │    - Navigates to the target URL
    │
    │ 6. Playwright simulates keyboard navigation
    │    - Discovers all focusable elements
    │    - Simulates Tab key presses
    │    - Records focus order
    │    - Tests Enter/Space/Arrow keys
    │    - Detects focus traps
    │    - Checks for invisible indicators
    │    - Identifies skipped elements
    │
    │ 7. Detection engine analyzes results
    │    - Focus traps detected?
    │    - Skipped elements found?
    │    - Invisible indicators?
    │    - Missing skip links?
    │    - Non-functional interactions?
    │
    │ 8. Scoring engine evaluates
    │    - Focus Management: PASS/FAIL
    │    - Reachability: PASS/FAIL
    │    - Consistency: PASS/FAIL
    │    - Recovery: PASS/FAIL
    │    - Skip Links: PASS/FAIL
    │
    │ 9. Lambda saves results to S3
    │    - Creates JSON file with test results
    │    - Stores in S3 data bucket
    │    - File: tests/{testId}.json
    │    - Sets TTL for auto-deletion (7 days)
    │
    │ 10. Lambda returns response
    │     - Status: 200 OK
    │     - Body: Complete test results JSON
    │
    ▼
API Gateway
    │
    │ 11. API Gateway forwards response
    │
    ▼
User Browser (React App)
    │
    │ 12. React app receives results
    │     - Displays test results
    │     - Shows pass/fail criteria
    │     - Visualizes tab order
    │     - Lists detected issues
```

**What happens:**
1. User submits URL → API Gateway → Test Lambda
2. Lambda runs Playwright to test the website
3. Results are analyzed and scored
4. Results saved to S3 as JSON
5. Results returned to user's browser

---

### Phase 3: User Views Test Results

```
User Browser (React App)
    │
    │ 1. React app displays results:
    │    - Overall pass/fail status
    │    - Criteria breakdown
    │    - Tab order visualization
    │    - List of issues found
    │    - Focus path timeline
    │
    │ 2. User can:
    │    - Review each criterion
    │    - See evidence for failures
    │    - View tab order sequence
    │    - See focus traps detected
```

**What happens:**
- Results are displayed in the React UI
- User can explore the detailed findings
- Visualization shows tab order and focus path

---

### Phase 4: User Requests a Report

```
User Browser (React App)
    │
    │ 1. User clicks "Export Report" button
    │    - Selects format: PDF, HTML, or JSON
    │
    │ 2. React app makes HTTP POST request
    │    POST /api/report/pdf (or /html or /json)
    │    Body: { "navigationResult": {...} }
    │
    ▼
API Gateway
    │
    │ 3. API Gateway routes to Report Lambda
    │
    ▼
Lambda Function: Report Generator
    │
    │ 4. Lambda function starts execution
    │    - Memory: 512 MB
    │    - Timeout: 3 minutes
    │
    │ 5. Lambda generates report based on format:
    │
    │    For PDF:
    │    - Uses Puppeteer to render HTML
    │    - Converts HTML to PDF
    │    - Includes all test results
    │    - Adds charts and visualizations
    │
    │    For HTML:
    │    - Generates styled HTML report
    │    - Includes all test results
    │    - Embedded CSS and JavaScript
    │
    │    For JSON:
    │    - Formats test results as JSON
    │    - Includes all raw data
    │
    │ 6. Lambda saves report to S3
    │    - Creates file in reports bucket
    │    - File: reports/{reportId}.{pdf|html|json}
    │    - Sets TTL for auto-deletion (7 days)
    │
    │ 7. Lambda generates presigned URL
    │    - Creates temporary download link
    │    - Valid for 1 hour
    │
    │ 8. Lambda returns response
    │    - Status: 200 OK
    │    - Body: { "downloadUrl": "https://..." }
    │
    ▼
API Gateway
    │
    │ 9. API Gateway forwards response
    │
    ▼
User Browser (React App)
    │
    │ 10. React app receives download URL
    │     - Displays download button
    │     - User clicks to download report
    │
    ▼
S3 Bucket (Reports)
    │
    │ 11. S3 serves report file directly
    │     - User downloads PDF/HTML/JSON
```

**What happens:**
1. User requests report → API Gateway → Report Lambda
2. Lambda generates report in requested format
3. Report saved to S3
4. Presigned URL returned to user
5. User downloads report from S3

---

## Data Storage Flow

### Test Results Storage

```
Test Lambda
    │
    │ Creates JSON file:
    │ {
    │   "testId": "uuid-123",
    │   "url": "https://example.com",
    │   "timestamp": 1234567890,
    │   "detection": { ... },
    │   "scoring": { ... },
    │   "metadata": { ... }
    │ }
    │
    ▼
S3 Bucket (Data)
    │
    │ Path: tests/{testId}.json
    │
    │ Lifecycle Rule:
    │ - Auto-delete after 7 days
    │ - Saves storage costs
```

### Report Storage

```
Report Lambda
    │
    │ Creates report file:
    │ - PDF: reports/{reportId}.pdf
    │ - HTML: reports/{reportId}.html
    │ - JSON: reports/{reportId}.json
    │
    ▼
S3 Bucket (Reports)
    │
    │ Lifecycle Rule:
    │ - Auto-delete after 7 days
    │ - Saves storage costs
```

---

## Error Handling Flow

### If Test Lambda Fails

```
Test Lambda
    │
    │ Error occurs (e.g., website unreachable)
    │
    │ 1. Lambda catches error
    │ 2. Logs error to CloudWatch
    │ 3. Returns error response:
    │    {
    │      "error": "Failed to test navigation",
    │      "message": "Website unreachable"
    │    }
    │
    ▼
API Gateway
    │
    │ Returns 500 status code
    │
    ▼
User Browser
    │
    │ React app displays error message
```

### If Report Generation Fails

```
Report Lambda
    │
    │ Error occurs (e.g., PDF generation fails)
    │
    │ 1. Lambda catches error
    │ 2. Logs error to CloudWatch
    │ 3. Returns error response
    │
    ▼
User Browser
    │
    │ React app displays error message
```

---

## Monitoring Flow

### CloudWatch Logs

```
Lambda Functions
    │
    │ Every execution logs:
    │ - Start time
    │ - Input parameters
    │ - Execution steps
    │ - Results
    │ - Errors (if any)
    │ - End time
    │
    ▼
CloudWatch Logs
    │
    │ Log Groups:
    │ - /aws/lambda/navigation-tester-test
    │ - /aws/lambda/navigation-tester-report
    │
    │ Retention: 7 days
    │ - Auto-deletes old logs
    │ - Saves storage costs
```

---

## Cost Optimization Points in Flow

1. **No CloudFront**: Direct S3 serving saves $10-30/month
2. **No DynamoDB**: S3 JSON storage saves $5-15/month
3. **Short Retention**: 7-day TTL saves $2-5/month
4. **Reduced Lambda Memory**: Lower costs per execution
5. **Free Tier Usage**: First 1M API requests, 5GB S3 storage free

---

## Example: Complete Request Timeline

```
Time    Action
─────────────────────────────────────────────────
0:00    User clicks "Test" button
0:01    API Gateway receives request
0:02    Lambda starts (cold start ~2-3 seconds)
0:05    Playwright launches browser
0:10    Browser navigates to target URL
0:15    Keyboard navigation simulation starts
1:00    Navigation testing completes
1:05    Detection engine analyzes results
1:10    Scoring engine evaluates criteria
1:15    Results saved to S3
1:16    Response returned to user
1:17    React app displays results
```

**Total time: ~1-2 minutes** (depending on website complexity)

---

## Key Points

1. **Stateless**: Each request is independent
2. **Serverless**: No servers to manage
3. **Scalable**: Auto-scales with demand
4. **Cost-Effective**: Pay only for what you use
5. **Simple**: Direct flow, minimal components


