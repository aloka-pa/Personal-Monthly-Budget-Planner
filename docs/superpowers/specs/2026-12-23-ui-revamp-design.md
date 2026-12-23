# Wallet Check UI revamp: plan

Date: 2026-12-23. Status: **built 2026-12-23.** Branch: `feature_ui_revamp/aloka_main`.

## Goals

1. A modern desktop web UI, replacing the current forms-and-tables look.
2. Income made of several entries (salary, freelance, bonus...), recorded the same way as expenses.
3. A Budgets page that takes about a minute to set up and is useful daily.

**Out of scope:** mobile design, bank linking, wallets/accounts, sharing, receipt scanning, any framework or build step. Existing small-screen behaviour stays as it is but gets no new work.

## What is wrong today

| Area | Finding in the code |
|---|---|
| Income | `monthly_incomes` allows one row per user per month. Saving again overwrites the figure, so its make-up is never recorded. |
| Home | Profile card, five equal tiles and two forms come before the expense list. |
| Budgets: effort | Each category is set one at a time in a pop-up. Every month starts empty. |
| Budgets: copying | "Copy" only looks at the month immediately before. After one skipped month there is nothing to copy. |
| Budgets: totals | "Total Spent" includes categories with no budget, while "Overall Budget" does not. A partly filled budget therefore looks overspent. |
| Knock-on effect | With no budgets, the daily spending streak and the budget-based calendar colours have no target to work from. |

## Navigation

| Page | Purpose |
|---|---|
| **Home** | This month at a glance. No forms. |
| **Transactions** (new, `transactions.html`) | All income, expenses and savings: search, filter, edit, calendar view. |
| **Budgets** | Plan the month and see what is left. |
| **Dashboard** | History and trends (existing three tabs). |
| **Goals**, **Planner** | Same features, new look. |

An **Add** button in the header of every signed-in page opens a side panel. Profile moves to the bottom of the sidebar.

## Visual direction

- Light mode only. Dark mode, its header button and the per-page theme script are removed.
- Colours come from the existing app: teal `#00b7c2`, pie red `#c62828` and green `#78c841`, and the current chart colours, slightly darker where lines were hard to tell apart. Full-strength colour on buttons, tile icons and charts; light tints only behind them.
- No progress bars except on Goals. Amounts are shown as numbers, tables and pies.
- Small figures: 18px in tiles, never oversized headline numbers.
- White cards with a thin border on one shared grid with equal spacing. Segmented switches and small chips.
- Rows with a coloured category icon instead of bordered tables.
- Teal stays the only accent for buttons. Fixed meanings everywhere: income teal on light blue, savings light green, expenses/spent red, balance/remaining yellow, budget slate, per-day teal on light blue. Top cards on every page use the Planner card colours; green is one light shade (`#72c93a`) everywhere, including Confirmed. No dark purple icons. Users pick each category's colour. Every page reads a category's colour from one shared place, so it is the same everywhere; no page has its own chart palette. Income sources each have one fixed colour.
- One modern typeface throughout, with equal-width digits so amounts line up.
- Side panels instead of centre pop-ups for add and edit. Designed empty and loading states.
- Wallet Check keeps its own identity. Spendee is a reference for structure, not something to copy.

Every category has an icon, chosen on the Categories page (see below).

## Income

Add panel: **Expense | Saving | Income**. Income asks for amount, source, date received, budget month and an optional note.

- Sources: Salary, Freelance, Business, Bonus, Interest, Gift, Refund, Other income.
- A month's income is the sum of its entries. Home shows the total; Dashboard > Monthly summary shows the breakdown by source.
- **Copy last month's income** adds the previous entries for review. Nothing is added automatically.
- The one-time currency choice moves to the first income entry; the rule itself is unchanged.

### Migration `12 - income entries.sql`

New `income_entries` table: `user_id`, `amount` (> 0), `source`, `received_date` (nullable), `budget_month` (first of month), `description`, timestamps. RLS follows the existing four-policy pattern.

- Each existing non-zero `monthly_incomes` row becomes one entry with source "Other income", described as "Imported monthly income". `received_date` stays empty because it was never recorded.
- `monthly_incomes` is **not** changed or deleted, so it remains as a backup.
- The live site keeps writing to the old table until the new version is deployed. Run the migration immediately before deploying, otherwise income saved in between will be missed.

Code that reads income today and must change: `income.js`, `expenses.js` (`refreshBalance`), `dashboard.js` (`fetchAllIncomes`).

## Budgets

### Setup: one screen

1. Shows this month's income.
2. Lists all categories with an editable amount, prefilled with a suggestion: average expense over the last three complete months, savings excluded.
3. Shows **Income - budgeted = left to assign**, updating live.
4. One **Save budget** button for everything.

Suggestions are only saved after the user presses Save.

### Starting a new month

If the current month has no budget, Home and Budgets show **Use my last budget**, taken from the most recent month that has one, however old. One click, then adjust.

### Daily view

- Tiles: Budget, Spent, Remaining (or Over by), Per day = remaining / days left including today.
- Table: Category, Budget, Spent, Remaining, Used %, Status, with a total row. Existing 70% and 90% thresholds decide the status.
- Pies: spent and remaining; spent by category. Streak shown beside the first.
- **Not budgeted** section: spending in categories without a budget, with a "Set budget" action.

**Calculation change to approve:** the headline compares budgeted categories only, and unbudgeted spending is listed separately. This fixes the misleading total described above. `include_in_budget` and savings exclusions stay as they are. No database change.

## Home

An overview of every page, on one grid.

- Top row of four tiles: Balance, Income, Expenses, Savings.
- Six equal cards with the same structure (icon and title, one figure, short body, Open link): Transactions, Budgets, Dashboard, Goals, Planner, Monthly summary.

Balance keeps its current rule: income - (expenses + savings), per month.

## Dashboard

Same three tabs, opening on Monthly summary, then Spending and Savings. Same year filters and remembered hidden categories.

- Spending: the existing Chart.js line chart, one line per category, smooth curves.
- Savings: existing format kept. Overall goals progress on top, then monthly stacked bars with the dashed running-total line and a year filter. Bars use each category's own colour.
- Under each chart: a pie by category and a table with total, monthly average and share.
- Monthly summary: one compact card per month. Pie and list show expenses, remaining and savings as shares of income (this replaces the current split of money out only); a "Saved x% of income" or "Overspent" chip; the three biggest expense categories. When a month is overspent there is no remaining slice and the list shows the negative amount. Plus a pie of income by source.

## Goals

Existing page layout and features stay: four summary tiles, search, all sort options, coloured priority and status chips, percent and remaining, notes, contributions. Only the colours and spacing change. Each goal's progress bar uses its icon's colour.

Create and Edit goal get an icon grid and a colour picker in place of the typed icon field. Both save to the existing `financial_goals.icon` and `color` columns, so no migration; existing typed icons and emoji keep working. Cards: Total goals yellow, Total target red, Total saved light green, Completed goals teal on light blue. The Low priority chip uses the Confirmed green.

## Planner

The four top cards use the current page's exact colours (`--color-green/yellow/blue/red` and their `-bg` tints) in the same tinted-card layout as the other pages. The help tooltips are removed. Status chips match them.

Chips use one style on every page: same size, corner radius and padding; only the colour differs.

Four status tiles stay. New "Mark paid" action asks for the actual cost and never changes the planned amount. Status and category filters and separate planned and actual totals stay. Planned expenses store a month, not a date, so a calendar view is not possible without a new due-date field. Left out for now.

## Categories (new page, `categories.html`)

- **Your categories**: create, rename, choose a colour and an icon, include in budget totals (existing `include_in_budget`), delete.
- **Built-in categories**: shared by every account (`user_id is null`), so they cannot be renamed or deleted by a user. Each user can change the colour and icon, and hide them, for themselves only.
- **Hidden**: no longer offered in the Add panel, budget setup or Planner. Past entries still count. Can be shown again.
- Deleting a category that is in use: `expenses.category_id` is `on delete restrict`, so the user first picks where its entries move. Expenses and planned expenses are moved, then the category is deleted. Its `category_budgets` rows are removed by the existing cascade, and the dialog says so.
- Creating a category from the Add panel opens the same form, then returns to the entry.
- Colour: 16 ready colours or any custom one. The chosen colour is used for that category in icons, labels, pies and charts on every page. A new category starts on a colour not already in use.

Database: migration **`13 - category preferences.sql`**, a per-user table (`user_id`, `category_id`, `icon`, `color` (checked as `#rrggbb`), `hidden`, unique per user and category) with the standard four RLS policies and the global-or-own category check. Categories without a row use the built-in icon and colour, or the first letter. This replaces the unused `category_colors` table from the removed colour feature.

## Transactions

Rows grouped by day with aligned columns: icon, name, category, paid with, amount. A side panel shows totals and a pie for whatever is filtered or searched.

## Order of work

| Step | Result |
|---|---|
| 1 | Mockups of every signed-in page and the Add panel, light mode. **Approval point** |
| 2 | Shared look: colours, type, sidebar, header, cards, buttons, panels |
| 3 | Migration 12 and income entries |
| 4 | Migration 13, Categories page, Transactions page and Add panel |
| 5 | Budgets |
| 6 | Home |
| 7 | Dashboard, Goals, Planner and Login restyled; README and CLAUDE.md updated |

Steps 3 and 5 are the functional changes. Each step is a separate commit, and the revamp stays on its branch until everything is checked.

## Checks

There are no automated tests in this repo. For each step: Node checks for the calculations (income totals, suggestions, per-day amount), and a browser check. After migration 12, every past month's income and balance must equal its value before the migration.
