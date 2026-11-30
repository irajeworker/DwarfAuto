# Iraje EPM Dashboard - Playwright Tests

This project contains Playwright tests for accessing and verifying the **Iraje EPM Dashboard** hosted at `https://192.168.1.61/`.

## Project Structure
```
playwright-project/
├── playwright.config.ts    # Playwright configuration
├── package.json            # Node.js project file
├── tests/
│   └── epm-dashboard.spec.ts # Test cases
└── test-results/           # Screenshots and reports
```

## Setup Instructions

### 1. Install Node.js
Ensure Node.js (v16 or later) is installed on your system.
Download: [https://nodejs.org/](https://nodejs.org/)

### 2. Install Dependencies
Run the following command in the project directory:
```bash
npm install
```

### 3. Run Tests
Execute the tests using:
```bash
npx playwright test
```

### 4. View Test Report
After running tests, view the report with:
```bash
npx playwright show-report
```

## Configuration
- **TLS Bypass**: The `ignoreHTTPSErrors: true` setting in `playwright.config.ts` allows Playwright to bypass TLS validation for the self-signed certificate.
- **Headed Mode**: Tests run in headed mode (`headless: false`) for debugging. Set to `true` for CI/CD environments.

## Test Cases
1. **Access Dashboard**: Navigates to the dashboard and logs the page title.
2. **Check Login Form**: Verifies the presence of login form elements (username, password, submit button).

## Notes
- Ensure the **self-signed certificate** is trusted on your laptop (see previous instructions).
- Adjust the `pageTitle` regex in `epm-dashboard.spec.ts` based on the actual dashboard title.
