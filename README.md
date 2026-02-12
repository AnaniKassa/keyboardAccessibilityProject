# Keyboard Navigation Accessibility Tester

A cloud-hosted application that evaluates whether a website can be fully navigated using only a keyboard. The app runs automated and semi-automated checks to visualize tab order, detect focus traps, and score overall navigability based on accessibility best practices.

## Features

- **Keyboard Navigation Simulation**: Tab, Shift+Tab, Enter, Space, Arrow keys
- **Focus Movement Recording**: Track focus across all interactive elements
- **Visual Tab Order**: Overlay numbered markers showing navigation sequence
- **Focus Path Timeline**: Visual representation of focus transitions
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
- **Browser Automation**: Puppeteer/Playwright
- **Cloud**: AWS (Lambda, API Gateway, S3, CloudFront)
- **Reports**: PDF generation, HTML templates

## Getting Started

See individual README files in each directory for setup instructions.


