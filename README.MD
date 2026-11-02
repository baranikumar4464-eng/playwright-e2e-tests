# Instructions and Notes

## In this session...

Let's create the following folder structure:

```sh
PLAYWRIGHT-E2E-TESTS/| I
-.github/ # CI Config folder
— .vscode/ # Editor-specific settings
--mcp.json # MCP server config for VS Code
-config/ # Environment-specific config files
data/ # Static data and constants
--constants.json # Common constants used in tests
debug/ # Optional: Debug-related outputs/logs
- logs/ # Application/test logs
node_modules/ # Auto-generated dependencies
playwright-report/ # Playwright HTML test report output
-resources/ # Misc test resources (e.g. images, files)
tests/ # All organized test files
--api/ # API test specs
--demo/ # Demo-related test specs
--devices/ # Device related scenarios
--e2e/ # End-to-end test specs
--functional/ # Functional test cases
--helpers/ # Utility functions for tests
--page-objects/ # Page Object Model files
-tests-examples/ # Auto-generated sample test scenarios
.env.example # Template for environment files
- .gitignore # Git ignored files and folders
package-lock.json # Dependency lock file
package.json # Project and scripts
playwright.config.ts # Playwright configuration file
README.md # Project overview and instructions

//git url
https://github.com/baranikumar4464-eng/playwright-e2e-tests.git

# Instructions and Notes

## In this session ...

** Setup Git Repo **
1. Git commands
git init
git status
git add .
git commit -m "<commit-message>"

2. git ignore the following files
- /debug
- logs/
- .env
- allure-results
- tests-examples/
- example .*
*. log

definitions of leading and trailing slash
node_modules/	any node_modules dir, anywhere
/test-results/	only a test-results dir at repo root
.env	any file/folder named .env, anywhere
/debug	only debug at repo root (file or folder)
*.log	any file ending in .log, anywhere

//commit
** Push Changes to Remote **
1. Git commands
`git branch -M main'
`git remote add origin <remote-url>'
`git remote -v
git push -u origin main"'
2. Issues
`git config -- list
git push -f origin main'-> force push

3. Remember this -'ACP'- 'Add commit push'
```

## Auto Quote E2E

The Auto Quote flow is in `tests/e2e/auto-quote-and-bind.e2e.spec.ts`. Its Excel workbook is read from `data/auto-quote-test-data.xlsx` by default; set `AUTO_QUOTE_DATA_FILE` to use another path and `AUTO_QUOTE_WORKSHEET` to select a worksheet (the first worksheet is used by default).

Add these column headers to the first row:

| First Name | Last Name | DOB | VIN | Address |
| --- | --- | --- | --- | --- |

`DOB` can be an Excel date or `MM/DD/YYYY`. Each data row must provide first name, last name, DOB, VIN, and an address. Instead of an `Address` column, a worksheet may provide `House No`, `Street`, `City`, `State`, `Zip`, `Gender`, `DL Number`, and `DL State`; these driver columns are required by the UAT bind test. When the selected worksheet has no `VIN` column, the first non-empty VIN in the workbook's `VIN` worksheet is used. Optional columns are `Test ID`, `Email`, and `Phone`; missing contact values use `AUTO_QUOTE_EMAIL` / `AUTO_QUOTE_PHONE`, then test-safe defaults. `AUTO_QUOTE_STATE` can limit loaded rows to a state abbreviation. Keep workbooks containing real personal data out of source control.

The Auto Quote environment is selected with `AUTO_QUOTE_ENV` (`qa`, `stg`, `uat`, or `qa1`); it defaults to `qa`. By default, the configured environment is used in `https://memberapps.<environment>.acg.aaa.com`. Set `AUTO_QUOTE_BASE_URL` to override the host, or `AUTO_QUOTE_URL` to override the complete quote URL.

To switch environments, set the value before running the suite:

```powershell
$env:AUTO_QUOTE_ENV = "stg" # or "uat", "qa1", "qa"
```

The nine-state bind smoke suite uses each state row in the selected worksheet. It reads the UAT membership ID from the row on the `Memberships` worksheet whose `Note` is `Membership id for UAT`, and reads Discover and checking-account test fixtures from `Card & Checking`. Use the real-MVR `smoke test data` worksheet (not the `_Stub` worksheet):

```powershell
$env:AUTO_QUOTE_DATA_FILE = "data/auto-quote-test-data-final.xlsx"
$env:AUTO_QUOTE_WORKSHEET = "smoke test data"
$env:AUTO_QUOTE_STATE = ""
$env:AUTO_QUOTE_ENV = "qa"
npm run auto-quote-smoke
```

In `tests/e2e/auto-quote-uat-bind.e2e.spec.ts`, `paymentPlanCode` controls the plan: `EFT6` selects monthly EFT, `PAY6` selects monthly direct bill, and `EFT1` selects pay-in-full EFT. `paymentType` independently selects `Credit Card` or `Checking Account`. The test fills the corresponding sandbox fixture and completes the policy, so run it only against the QA/UAT site with test data. The provided test card expiry and CVV are test-only values; keep real payment details out of source control.

Run headed or headless (headless is the default):

```powershell
npm run auto-quote-smoke
npm run auto-quote-smoke:headed
```

Run just one state by setting `AUTO_QUOTE_STATE` to `WI`, `IA`, `MN`, `NE`, `IN`, `MI`, `FL`, `TN`, or `IL`. For example:

```powershell
$env:AUTO_QUOTE_STATE = "FL"
npm run auto-quote-smoke:headed
$env:AUTO_QUOTE_STATE = ""
```

The nine state tests are parallel-capable. Set the worker count explicitly to control load:

```powershell
npx playwright test --config=config/test.playwright.config.ts tests/e2e/auto-quote-uat-bind.e2e.spec.ts --workers=2
npx playwright test --config=config/test.playwright.config.ts tests/e2e/auto-quote-uat-bind.e2e.spec.ts --headed --workers=2
```

Each case completes a policy using payment test data. Confirm the selected environment is approved for test-policy creation before running the suite; increase workers only if that environment supports concurrent bind transactions. Workbook appends are serialized so parallel tests preserve every policy row.

After the final policy confirmation appears, the test saves a full-page screenshot under `auto-quote-results/screenshots/`, appends the policy number, state, applicant name, coverage plan, payment plan, payment method, and screenshot path to `auto-quote-results/auto-quote-policies.xlsx`, and logs the captured record at INFO level. Existing rows in the workbook are preserved and each completed policy is appended as a new row. The local results folder is git-ignored.
