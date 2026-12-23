# Wallet Check

Wallet Check is a browser-based personal finance application for recording income, expenses, and savings, setting monthly budgets, planning future costs, tracking savings goals, and reviewing long-term financial patterns.

**Live application:** [aloka-pa.github.io/Personal-Monthly-Budget-Planner](https://aloka-pa.github.io/Personal-Monthly-Budget-Planner/)

### Demo Access

Anyone interested in exploring the application can use the following demo account:

- **Email:** `isabellataylortest@gmail.com`
- **Password:** `Test@123_Isabella`
- Note: Populated data available for July and August 2026

Feel free to log in and explore the available features. 

## Development Status

Wallet Check is a working application that is still actively evolving. Development follows an iterative **100-day plan**, with regular updates improving its personal finance tools, analytics, usability, and architecture.

The features documented below reflect what is currently implemented in the repository.

## Overview

Wallet Check began as a personal monthly expense tracker. Its original workflow (record income, add categorized expenses, and review the remaining balance) now forms the foundation of a broader personal finance platform.

The application has grown to include category budgets, savings goals, planned expenses, historical spending and savings analytics, and spending streaks. The current implementation remains a lightweight static frontend, while Supabase provides authentication and persistent, user-isolated financial data.

## Pages

Every page shares one sidebar and an **Add** button, which opens a side panel for recording an expense, a saving, or income. The app uses a light theme.

### Home

The selected month at a glance: balance, income, expenses, and savings, followed by one card each for Transactions, Budgets, Dashboard, Monthly summary, Goals, and Planner. The Dashboard card shows the year's income, spending, and savings.

<!-- SCREENSHOT: Home -->

### Transactions

Income, expenses, and savings in one list, grouped by day. Search, filter by type, or switch to a calendar that colours each day by its share of the month's budget.

<!-- SCREENSHOT: Transactions, list view -->
<!-- SCREENSHOT: Transactions, calendar view -->
<!-- SCREENSHOT: Add panel -->

### Budgets

Budget, spent, remaining, and a daily allowance for the month, with a status for each category. Set the whole month on one screen using suggestions from recent months, or reuse the last budget. Spending streaks open from here.

<!-- SCREENSHOT: Budgets -->
<!-- SCREENSHOT: Budgets, setting a month -->

### Dashboard

The full history in three tabs, each with its own year filter:

- **Monthly summary:** a card per month with expenses, remaining, savings, and the three biggest categories, plus where income came from.
- **Spending:** a line per category over time, with totals and monthly averages.
- **Savings:** overall goal progress and monthly savings by category, with a running total.

<!-- SCREENSHOT: Dashboard, Monthly summary -->
<!-- SCREENSHOT: Dashboard, Spending -->
<!-- SCREENSHOT: Dashboard, Savings -->

### Goals

Savings goals with a target, date, priority, icon, and colour. Add contributions and follow each goal's progress.

<!-- SCREENSHOT: Goals -->

### Planner

Upcoming costs for a month by status: confirmed, tentative, completed, or cancelled. **Mark paid** records what an expense actually cost. Planned and actual totals stay separate, and planned expenses do not affect the balance.

<!-- SCREENSHOT: Planner -->

### Categories

Add, rename, hide, or delete categories, and choose an icon and colour that are used across the whole app. Deleting a category moves its entries to another one first.

<!-- SCREENSHOT: Categories -->

## Development Log

What was added on each day of the plan. Notes in italics mark features that were later changed or removed.

| Day | Feature Name | Description |
| --- | --- | --- |
| 01 | Authentication | Register, sign in, sign out, persist browser sessions, and protect application pages with Supabase Auth. |
| 02 | Profile and Currency Preferences | Maintain a name, designation, and company profile, and select LKR or USD when income is first configured. |
| 03 | Themes and Responsive Navigation | Persist dark or light mode and use a collapsible desktop sidebar and mobile navigation drawer. *(Day 23: light mode only; the theme switch was removed.)* |
| 04 | Monthly Income Tracking | Add or update one income amount per month and browse past or future months. *(Day 23: replaced by income entries.)* |
| 05 | Expense Management | Record, edit, delete, categorize, date, describe, and manage expenses for a selected budget month. |
| 06 | Categories and Payment Methods | Use predefined or custom categories, optionally exclude custom categories from budget tracking, and record supported payment methods. |
| 07 | Expense Calendar | Switch between table and calendar views, inspect budget-based daily spending indicators, and manage expenses from a day-details dialog. *(Day 23: moved to the Transactions page.)* |
| 08 | Monthly Category Budgets | Set category-level budgets and review the overall budget, spending, remaining amount, usage percentage, and per-category status. |
| 09 | Budget Search, Sorting, and Copy | Search and sort category budgets and copy the previous month's configured amounts into the selected month. *(Day 23: replaced by the one-screen setup and "Use my last budget".)* |
| 10 | Dashboard and Monthly History | Review all recorded months through income, spending, balance, and color-coded monthly summary tiles. |
| 11 | Category Spending Trends | Compare category spending across the complete recorded history with a multi-series Chart.js line chart. |
| 12 | Financial Goals | Create, edit, delete, search, and sort goals with targets, dates, priorities, icons, notes, status, and progress. |
| 13 | Goal Contributions and Completion | Add, edit, and delete dated contributions; view saved, remaining, completion percentage, and aggregate dashboard progress. |
| 14 | Financial Planner | Create and manage monthly planned expenses, assign categories and statuses, filter the list, and review totals by status. |
| 15 | Spending Streaks and Statistics | Show consecutive under-budget days and months plus today's spending, daily target, and on-track status. |
| 16 | In-App Calculator | Open a keyboard-accessible calculator for arithmetic, percentages, sign changes, decimals, and operator precedence from any workspace page. |
| 17 | Quick Goal View | Quickly view active financial goals, their current progress, and completion percentages directly from the header. Goals are prioritized by those closest to completion. *(Day 23: moved from the header to the Goals card on Home.)* |
| 18 | Financial Health Score *(removed 2026-11-13)* | Evaluate the latest completed month using budgeting, saving, spending consistency, and goal progress, with data-aware weighting.  <br> Compare the result with the immediately preceding month when both scores use the same available components, and provide a short explanation of the factors affecting the result. <br> • Removed on 2026-11-13 along with its logic document; see git history for the original implementation. <img width="1582" height="510" alt="image" src="https://github.com/user-attachments/assets/e4d9e0ba-6130-4cb7-bf9a-3419c60d0e40" />|
| 19 | Expense vs. Saving Classification | Classify each expense as genuine spending or money set aside as savings. Savings are excluded from Budgets and spending streaks and are charted separately on the Dashboard's Savings tab—balances always reflect the full amount either way. |
| 20 | Financial Health Guide *(removed 2026-11-13)* | A dedicated guide explaining how the Financial Health Score is calculated, including its components, weighting logic, data requirements, scoring rules, and edge cases. Removed together with the Financial Health Score. <img width="1887" height="853" alt="image" src="https://github.com/user-attachments/assets/99925622-77b5-4bd2-b60f-2b17786c90a6" />|
| 21 | Dashboard Spending, Savings, and Monthly Summary Tabs | The Dashboard is split into three tabs. **Spending** charts expenses marked *Expense* by category over time; **Savings** shows financial goal progress plus monthly savings (expenses marked *Saving*) stacked by category with a cumulative total-saved line; **Monthly Summary** shows one card per month with income, money out, balance, and a pie chart of the expense vs. savings share of that month's money out. Charts use soft colors drawn from the app theme. `dashboard.html#savings` and `#summary` open those tabs directly. Categories hidden by clicking a chart legend stay hidden after a refresh (remembered per user in this browser). *(Day 23: Monthly Summary is now the first tab and its cards show expenses, remaining, and savings; Home has four figures: Balance, Income, Expenses, and Savings.)* |
| 22 | Dashboard Year Filter | Each Dashboard tab (Spending, Savings, Monthly Summary) has its own **Year** filter. The dashboard opens on **All Years**; choosing a year narrows that tab's chart series, totals, and monthly cards to that calendar year, and choosing *All Years* restores the combined view. On the Savings tab the cumulative line becomes the running total within the selected year; the Financial Goals progress widget stays all-time. |
| 23 | UI Revamp | New light look on every page, a shared sidebar with your profile, matching dropdowns, and an **Add** panel that opens from any page. **Home** summarises every page in one card each. **Transactions** is a new page listing income, expenses, and savings together, with search, filters, and the calendar. |
| 24 | Income Entries | A month's income is made of separate entries, each with an amount, source, and date. Last month's entries can be copied after review. Dashboard shows where income came from. |
| 25 | Categories Page | Create, rename, delete, or hide categories, and choose a colour and one of 148 searchable icons. The chosen look is used on every page. Goals use the same icons and colours. |
| 26 | Budgets Rebuilt | Set the whole month on one screen with suggestions from the last three complete months, or reuse the last budget. Headline figures compare budgeted categories only; other spending is listed as *Not budgeted*. |
| 27 | Planner "Mark Paid" | Record what a planned expense actually cost in one step, without changing the planned amount. |

## Technology Stack

| Technology | Use |
| --- | --- |
| HTML5 | Multi-page application structure and accessible forms/dialogs |
| CSS3 | Custom layout and page styling |
| JavaScript | Client-side application logic with no framework or build step |
| Bootstrap 5.3.3 | Responsive components, forms, tables, modals, and utilities |
| Chart.js 4 | Spending line chart and savings bar chart |
| Supabase JS 2 | Browser client for authentication and database access |
| Supabase Auth and PostgreSQL | User accounts, relational finance data, constraints, and Row Level Security |
| GitHub Pages | Static application hosting |

Bootstrap, Bootstrap Icons, Chart.js, and Supabase JS are loaded from CDNs. The repository does not use npm, a JavaScript framework, or a compilation step.

## Setup / Running the Project

Wallet Check is a static application and does not require dependency installation or a build command.

1. Clone or download the repository.
2. Create or select a Supabase project.
3. Review the numbered files in `Supbase scripts/`. They are incremental scripts for the existing schema and define the application's tables, constraints, triggers, indexes, and Row Level Security policies. For a new project, first account for the schema note below.
4. Apply the compatible scripts in numerical order through the Supabase SQL editor.
   When upgrading an existing project, run `12 - income entries.sql` immediately before publishing this version. It copies past monthly income into entries and leaves the old table untouched.
5. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `config.js` to the target project's URL and publishable anonymous key. The checked-in file currently targets the hosted Wallet Check project.
6. Serve the repository root through a static web server, or deploy it as a static site. Open `index.html` to register or sign in.

The external CDN resources must be reachable in the browser. Supabase email-confirmation behavior depends on the authentication settings of the selected project.

## Data and Security

Supabase Row Level Security policies restrict profiles, income, expenses, budgets, goals, contributions, planned expenses, and category preferences to their owning authenticated user. Shared default categories are readable by all authenticated users, while custom categories remain user-specific.

The Supabase anonymous key in `config.js` is a browser-facing publishable key; data isolation depends on the included RLS policies being applied correctly.
