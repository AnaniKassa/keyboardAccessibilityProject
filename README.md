# Keyboard Navigation Accessibility Tester

A cloud-hosted application that evaluates whether a website can be fully navigated using only a keyboard. The app runs automated and semi-automated checks to visualize tab order, detect focus traps, and score overall navigability based on accessibility best practices.

## Features

- **Keyboard Navigation Simulation**: Tab, Shift+Tab, Enter, Space, Arrow keys
- **Focus Movement Recording**: Track focus across all interactive elements
- **Visual Tab Order**: Overlay numbered markers showing navigation sequence
- **Focus Path Timeline**: Visual representation of focus transitions
- **Custom Validation Functions**: Run custom validation logic on each focusable element with audit tracking
- **Detection Engine**:
  - Focus traps (stuck focus, unexpected loops)
  - Invisible/unclear focus indicators (including color contrast)
  - Skipped interactive elements
  - Non-functional keyboard interactions
  - Missing "skip to main content" links
- **Navigability Scoring**: Pass/fail criteria with detailed breakdowns
- **Exportable Reports**: PDF, HTML, and JSON formats for accessibility evaluators

## Project Structure

```
Navigation-tester/
├── frontend/          # React UI for visualization and reports
├── backend/          # Node.js API and detection engine
├── detection/        # Core accessibility detection logic
├── infrastructure/   # AWS infrastructure as code
└── docs/            # Project documentation
```

## Tech Stack

- **Frontend**: React, TypeScript, TailwindCSS
- **Backend**: Node.js, Express, TypeScript
- **Browser Automation**: Playwright
- **Cloud**: AWS (Lambda, API Gateway, S3, CloudFront)
- **Reports**: PDF generation, HTML templates

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn

### Installation

```bash
# Install dependencies for all packages
npm install

# Install detection engine dependencies
cd detection
npm install

# Install frontend dependencies
cd ../frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

### Running the Detection Engine

```bash
cd detection
npm run build
npm start
```

### Running with Custom Validation

```typescript
import { NavigationTester } from './detection/src/core/NavigationTester';

const tester = new NavigationTester();

// Run with custom validation function
const result = await tester.testNavigation(
  'https://example.com',
  (element) => {
    // Your validation logic - return true/false
    if (element.tabIndex < 0) return false;
    if (!element.isVisible) return false;
    return true;
  }
);

// Check audit results
console.log('Audit passed:', result.auditPassed);

if (result.auditFailures) {
  console.log('Failures:');
  result.auditFailures.forEach(failure => {
    console.log(`- ${failure.textContent} (tabIndex: ${failure.tabIndex})`);
    console.log(`  Reason: ${failure.reason}`);
  });
}

// Close browser when done
await tester.close();
```

### Running the Frontend

```bash
cd frontend
npm run dev
```

The frontend will be available at `http://localhost:5173`

### Running the Backend

```bash
cd backend
npm run dev
```

The API will be available at `http://localhost:3000`

## Usage Examples

### Basic Navigation Test

```typescript
const tester = new NavigationTester();
const result = await tester.testNavigation('https://example.com');

console.log('Detection Results:', result.detection);
console.log('Scoring Results:', result.scoring);
```

### With Validation Function

```typescript
const result = await tester.testNavigation(
  'https://example.com',
  (element) => {
    // Validate tab index is non-negative
    return element.tabIndex >= 0;
  }
);
```

### Accessing Results

```typescript
// Navigation metadata
console.log(result.metadata.pageTitle);
console.log(result.metadata.focusableElements);

// Detection issues
console.log(result.detection.focusTraps);
console.log(result.detection.invisibleIndicators);
console.log(result.detection.skippedElements);

// Scoring criteria
console.log(result.scoring.overallPassed);
console.log(result.scoring.criteria);

// Audit results (if validation function provided)
console.log(result.auditPassed);
console.log(result.auditFailures);
```

## Development

### Build Detection Engine

```bash
cd detection
npm run build
```

### Run Tests

```bash
npm test
```

### Type Checking

```bash
npm run type-check
```

## Documentation

See individual README files in each directory for detailed setup instructions and API documentation.

