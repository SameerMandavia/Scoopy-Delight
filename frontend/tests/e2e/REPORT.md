# Test report, 28 December 2026

Commit `377ad3d`, branch `ui-redesign`. Tested on a fresh clone with an empty temporary database. No application code was changed.

## Update: all 13 problems are fixed

Tested again the same day after the fixes:

| Layer | Total | Passed | Failed |
|---|---|---|---|
| Backend tests (6 new) | 57 | 57 | 0 |
| Frontend tests (1 new) | 121 | 121 | 0 |
| API, browser and accessibility tests | 299 | 299 | 0 |

- No 500 answers in 604 saved requests. Before: 6 in 697.
- 84 quick double reloads: nobody was logged out. Before: 3.
- Problem 1: a replaced login cookie works for 30 more seconds, but never after a log out.
- Problem 12: unknown ids now give 404.

Everything below describes the state **before** the fixes.

## Summary

| Layer | Total | Passed | Failed | Skipped |
|---|---|---|---|---|
| Backend tests (existing) | 51 | 51 | 0 | 0 |
| Frontend tests (existing) | 120 | 120 | 0 | 0 |
| API tests (new) | 187 | 171 | 16 | 0 |
| Browser tests at 375 and 1280 px (new) | 68 | 59 | 9 | 0 |
| Accessibility tests at 375 and 1280 px (new) | 44 | 44 | 0 | 0 |
| **All** | **470** | **445** | **25** | **0** |

The 25 failures come from **12 problems: 0 blockers, 2 major, 10 minor**. Problem 13 (minor) was found while running the existing backend tests with other settings.

The linter and type checker steps were not run: the project has neither.

## Major

### 1. Customers can be logged out by a quick reload
- **Steps:** log in, reload the page, and reload again straight away. A lost mobile connection at that moment does the same.
- **Expected:** still logged in. **Actual:** sent to the login page.
- **How often:** 3 of 84 quick double reloads on this computer, all with 60 to 100 ms between the reloads. The risky moment lasts longer on a slow network.
- **Why:** on every page load the app swaps the login cookie for a new one. If the page is left before the answer arrives, the browser keeps the old cookie. The server sees a used cookie, treats it as stolen and ends the login.
- **Possible fix:** accept the previous cookie for a few seconds after a swap.
- **Evidence:** `HTTP 401 POST /api/auth/refresh`; test "leaving a page while the login is being renewed".

### 2. Notifications cannot be read on a phone
- **Steps:** at 375 px, log in with an order, open the menu, tap Notifications.
- **Expected:** a readable list. **Actual:** the list opens below the menu, behind the bottom bar. Scrolling does not help.
- **Measured:** at 375x812 the list starts at 710 px and the bar at 742 px. Messages could not be tapped at 375x667, 375x812 or 430x932.
- **Evidence:** `results/notifications-behind-bottom-bar.png`; test "after delivery: rate the order; the bell shows the news".

## Minor

| # | Problem | Steps | Expected | Actual | Failed tests |
|---|---|---|---|---|---|
| 3 | Log out opens the login page | Account, Log out | Home page (the code asks for it) | `/login` | 4 |
| 4 | Password rule missing on sign up | Open `/signup` | "At least 8 characters, with a letter and a number." | Nothing until you make a mistake. Lost from `Field.jsx` in commit `9b6705f` | 2 |
| 5 | The invisible character `\u0000` in text is not refused | Send it in a name, address, review, coupon or order search | 400 | Order and address: 500. Sign up: 409 "An account with this email already exists", which is false. Review: 409 "You have already reviewed this flavour", also false. Order search: ignored, lists all orders | 6 |
| 6 | Very large page number | `GET /api/admin/orders?page=2147483647`, same for `activity` | 400 or an empty page | 500 | 2 |
| 7 | Impossible report date | `GET /api/admin/reports/overview?from=+999999999-12-31T23:59:59Z` | 400 | 500 | 1 |
| 8 | Decimal price is cut | `PATCH /api/admin/flavours/mint-chip` with `{"price":99.5}` | 400 | 200, saved as 99 | 1 |
| 9 | Report days are wrong for zones like `UTC+5` | `GET /api/admin/reports/overview?zone=UTC%2B5` | 400 or correct days | 200, but days start at 05:00 UTC, the wrong side of the world. The app itself sends names like `Asia/Kolkata`, so its own pages are not affected | 1 |
| 10 | Coupon can end in the year 999999999 | `POST /api/admin/coupons` | 400 | 201 | 1 |
| 11 | Theme settings accept nonsense | `PUT /api/admin/theme` with date `99-99`, or theme `zzz` | 400 | 204, saved | 2 |
| 12 | Unknown ids without 404 | `GET /api/flavours/nope/reviews`; `DELETE /api/me/addresses/999999` | 404 | 200 with an empty list; 200 with your list. This may be on purpose | 2 |
| 13 | Backend tests depend on your own `.env` | Set `CORS_ORIGINS=http://localhost:5190`, run `mvn test` | 51 pass | 50 pass; `SecurityTest.onlyOurOwnFrontendMayCallFromABrowser` gets 403, expected 200 | 0 (all 51 pass with the default value) |

Problems 5 to 12 need a hand-made request; normal use of the pages did not cause them. The 500 answers show only "Something went wrong on our side."

## What worked

- **Access:** every customer and admin endpoint refused guests (401), and every admin endpoint refused customers (403). Changed and unsigned tokens were refused.
- **Many requests at once:** no overselling of stock or delivery times, and no double use of orders, points, coupons, sign-ups or reviews.
- **Database afterwards:** 8 checks, 0 wrong rows (points, stock, coupon uses, delivery times, order totals, order items, default addresses, emails).
- **Leaks:** 697 saved requests, no stack traces, SQL or passwords in the answers.
- **Browser:** no console errors or unexpected failed requests, apart from problem 1.
- **Accessibility:** axe found no WCAG A/AA problems on 22 pages and admin tabs, plus dark mode on Home and Menu.

## Quick checks

| Check | Result |
|---|---|
| Home page, empty cache, 1280 px | main content after 0.44 s, 616 KB, 41 requests |
| Home page, empty cache, 375 px | main content after 0.44 s, 408 KB, 37 requests |
| `GET /api/flavours`, 50 requests, 10 at once | 0 errors, median 8 ms, 95% under 20 ms |
| `GET /api/flavours`, 1000 requests, 50 at once | 0 errors, median 21 ms, 95% under 46 ms |
| Secrets in the built frontend | none found |
| `npm audit` (packages used by the app) | 0 known problems |

Browser and servers ran on the same computer, so real visitors will see slower page loads.

## Not covered

- Safari, Firefox, real phones and screen readers. Only Edge was used, with a phone-sized window.
- Accessibility in themes other than Christmas, in Hindi, in dark mode beyond Home and Menu, and inside open windows (cart, search, quick view, order details).
- Hindi: only switching and remembering it. The translations were not checked.
- Browser tests for: the quick view, the cart drawer, sample orders, changing several orders at once, menu reset, the theme calendar form, "Reduce animations", sound, installing the app.
- Orders while the shop is closed in the browser (the backend tests cover it).
- A login that expires after 15 minutes of use, and load tests on ordering.
- The GitHub workflow has never run, because the project has no GitHub remote. Docker is not installed here.

## Evidence

In `results/` next to this file (not in git; each run replaces it, so it now shows the run after the fixes): `api-log.jsonl` (requests and answers), `output.txt` (full error text), `failures/` (screenshots), `report.json`. To run again, see [README.md](README.md).
