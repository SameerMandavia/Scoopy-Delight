# Scoopy Delight

Ice cream shop. `frontend/` is React 19 + Vite, `backend/` is Spring Boot 3 (Java 21) + PostgreSQL.

## Where things live

**Frontend** (`frontend/src/`)

| Folder | What is in it |
|---|---|
| `app/` | `App.jsx` with the routes, and who may open a page |
| `layout/` | what every page shows: menu bar, footer, switches |
| `pages/` | simple pages: home, about, contact, not found |
| `features/` | one folder for each part of the shop: `menu`, `cart`, `checkout`, `orders`, `admin` (with the kitchen) and so on |
| `shared/` | used by many features: `ui`, `hooks`, `context`, `utils`, `data` |
| `styles/` | all CSS. Keep the order in `main.jsx`: later files win |

Where to put new code:
- Used by one feature: in that feature's folder. Used by many: in `shared/`.
- `shared/` never imports from another folder. Write `@/shared/ui/Field` between folders and `./CartCone` inside one.
- Make subfolders only in a big feature, like `admin/sections/` (one file for each admin page).
- Windows sees `Addresses.jsx` and `addresses.js` as one name, so do not use both in one folder.

**Backend** (`backend/src/main/java/com/scoopydelight/`): also one package for each part. Controllers answer requests; SQL belongs in a service or repository. Each test is in the package it tests; `IntegrationTest` has the helpers for all of them. Never change a file in `db/migration`, not even a comment: add a new one.

## Set up (once)
Needs Java 21, Maven, Node 22+ and PostgreSQL running on port 5432.

```powershell
cd backend
powershell -ExecutionPolicy Bypass -File setup-db.ps1   # asks for your "postgres" password
cd ../frontend
npm install
```
The script creates the database user `scoopy`, the databases `scoopy` and `scoopy_test`, and `backend/.env` with random secrets.
Tables and the starting menu are created when the backend first starts.

## Run (two terminals)
```bash
cd backend && mvn spring-boot:run     # http://localhost:8080
cd frontend && npm run dev            # http://localhost:5173  <- open this
```

**Showing the shop to someone?** Follow [DEMO.md](DEMO.md) (5 minutes).

**Admin on your computer:** `admin@scoopy.demo` (or your `ADMIN_EMAIL`), password = `ADMIN_PASSWORD` in `backend/.env`.
The admin is created on the first start. Changing the variable later does not change the password.

Other links: API docs http://localhost:8080/swagger-ui.html (log in via `/api/auth/login`, then press *Authorize*),
health http://localhost:8080/actuator/health

## Tests
```bash
cd backend && mvn test      # uses scoopy_test, and empties it
cd frontend && npm test
cd frontend && npm run build
```
CI (`.github/workflows/ci.yml`) runs the same on GitHub.

## Shop rules (enforced by the server: `order/Pricing.java`)
The amounts and opening hours below are the start values. The admin changes them in **Admin > Shop details** (saved in `shop_settings`); they count from the next order.
Small +0, Medium +40, Large +80, toppings +20 each (rupees). Delivery 49, free when items after discount are above 499.
Coupons SCOOP10, RAIN10, XMAS10: 10% off items (change them in Admin > Coupons). A coupon can have a title and a description that customers see in the cart; this is only text and does not change the discount. Staff accounts cannot shop. Each order takes stock.
Delivery slots: one hour each, today and tomorrow, inside opening hours. Each takes `SLOT_CAPACITY` orders (`backend/.env`, 8 if missing).
"Deliver now" works only while the shop is open. A new size or topping still needs code, because each has its own drawing.
Scoop points: 1 point per 10 rupees paid for items, given when the order is delivered. 1 point = 1 rupee off, up to half the items' price.
Delivery area: enter the PIN codes in **Admin > Shop details**. Empty = the shop delivers everywhere. The server checks it for every order.

A coupon can be limited to categories or to single flavours. Only those items get the discount; a custom sundae counts when all its scoops do. The minimum order counts all items.

A cancelled order gives back its stock, slot, coupon use and points. Customers can cancel on the tracking page until the shop starts scooping. A signed-in customer needs the account; a guest can cancel only in the browser that ordered, because the tracking link is often shared.

Order emails: enter an address in **Admin > Shop details** and it gets an email for each new order, and when a customer cancels one. It needs `MAIL_API_KEY` and `MAIL_FROM`. The email has no phone number and no address, only a link to the order. A mail problem never stops an order; it is written to the server log.
Gifts: the friend's name, number and address go in the delivery fields; the sender adds their own name, number and a message for the card. Someone with only the order number does not see the message, and the page hides the prices.
Birthday treat: customers save day and month in their account. From 3 days before to 3 days after they get one personal coupon (`BIRTHDAY_PERCENT`, 20 if missing), once a year.
Kitchen screen: `/kitchen` (admin or kitchen login) shows open orders of the last 24 hours and booked ones. "Ready" means packed and waiting; "Rider took it" sets the order to "On the way".
Guests can order; with only an order number you see status and items, not the address or phone.

The frontend has a copy of the prices only to show totals. If they differ, the server refuses the order and says why.

## How it is secured
- BCrypt passwords. Access token (JWT, 15 min) kept in memory.
- Refresh token in an HttpOnly, SameSite=Strict cookie, stored hashed, replaced on every use. Reuse ends the session, except within 30 seconds, when the browser most likely missed the answer.
- CSRF token on `/api/auth/**` (the only place a cookie is used).
- Login limit: 5 tries a minute per email, 30 per address. Kept in memory (one server only).
- Forgotten password: the link in the email works once, for 30 minutes, and is stored hashed. At most 3 emails an hour per account. A new password ends every login. The answer never says whether an account exists.
- Before putting it online: use https, set `COOKIE_SECURE=true`, `CORS_ORIGINS`, `API_DOCS=false`.

## Still stored only in the browser
The cart, a cached copy of the menu and theme (so they work offline), and favourites and notifications of guests.
Accounts and orders made before the backend existed are not moved over.

## Site themes (admin-controlled)

Visitors cannot switch the seasonal theme. An admin controls it in **Admin > Themes**:

- **Manual:** pick one theme (Classic, Summer, Diwali, Rainy, Christmas, Winter, Holi, Pongal / Sankranti, Navratri, Ganesh Chaturthi, Raksha Bandhan, Eid, Republic / Independence Day) and apply it.
- **Auto (by calendar):** a schedule of `MM-DD` windows that repeat every year, plus a fallback theme for uncovered days. Windows can wrap over New Year and must not overlap. Festival dates move every year, so adjust them when needed.

Where things live (under `frontend/`): `src/shared/data/seasons.js` (registry: names, particles, hero text, badge, chef lines), `src/shared/data/seasonDefaults.json` (default schedule, also copied into the pre-paint script in `index.html` by `vite.config.js`), `src/shared/utils/seasonConfig.js` (resolve + validate), `src/styles/seasons/<id>.css` (colours). To add a theme: add a registry entry, a CSS file, import it in `main.jsx`, add its id to `KNOWN` in `index.html`, and give it a schedule window.

The setting is stored on the server (`/api/theme`), so every visitor sees it within a minute.

## Before the real opening
- **Shop details:** fill in **Admin > Shop details**: contact details, opening hours, delivery fee, prices of sizes and toppings. Empty contact fields are not shown.
- **Allergies:** check vegan, eggless and nut-free for every flavour against the real recipes. Change them in **Admin > Menu > Edit**.
- **Texts:** check that the story and promises on the About page (`frontend/src/pages/About.jsx`) are true.
- **Sample orders:** press **Admin > Overview > Remove sample orders** if any are left. They can only be added on localhost.

## Running the shop
- **Flavours:** **Admin > Menu > New flavour** or **Edit**: name, photo, description, Hindi texts, allergy information. The browser makes the photo small; it is saved in the database (`flavour_photos`). "Take off the menu" hides a flavour; it is not deleted, because old orders need its name. Price and stock are changed in the list.
- **Close the shop:** **Admin > Shop details**. Write a message and choose when you open again, or open it yourself. Every shop page shows it. Until then nobody can order for now; customers can still order for a time after you open.
- **Staff logins:** **Admin > Staff logins** makes a login for the kitchen. It opens only `/kitchen`: orders to make, without customers or prices. It cannot cancel an order. Removing it works at once.
- **Reports:** **Admin > Reports**: best hours and days, repeat customers, and what each coupon brought in. A guest is known by the phone number.

## Messages
The contact form saves to the database. Read and answer them in **Admin > Messages**; the menu shows how many are open. No email is sent to the shop.

**Admin > Activity** shows who changed orders, the menu, coupons, shop details or themes, with the old and the new value. Orders, customers, messages, coupons and activity can be searched and filtered; the search is kept in the page address, so you can reload or save it as a bookmark.

## Reviews, favourites, notifications
Only signed-in customers can write reviews, one per flavour; the admin can delete any. A flavour's rating is the average of these reviews; without one, no rating is shown. Favourites and order notifications follow the account to any device.

## Deploy (Neon + Render + Vercel)
1. **Neon:** create a PostgreSQL database.
2. **Render:** new web service from this repo. Root Directory `backend`, language Docker, health check path `/actuator/health`. Environment variables:

| Name | Value |
|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<neon host>/<database>?sslmode=require` |
| `DB_USER`, `DB_PASSWORD` | from Neon |
| `JWT_SECRET` | at least 32 random characters |
| `ADMIN_EMAIL` | your real email, needed for "Forgot your password?". Only used when the first admin is created |
| `ADMIN_PASSWORD` | your own, at least 8 characters with a letter and a number |
| `COOKIE_SECURE` | `true` |
| `CORS_ORIGINS` | your Vercel address, no slash at the end |
| `API_DOCS` | `false` |
| `MAIL_API_KEY`, `MAIL_FROM` | for "Forgot your password?" and order emails: make a free account at brevo.com, confirm a sender address, create an API key. Without them the page says that emails cannot be sent. (Render's free plan blocks normal SMTP, so the app uses Brevo's web API.) The link in the email uses the first address in `CORS_ORIGINS`. |

3. In `frontend/vercel.json`, replace `REPLACE-WITH-YOUR-BACKEND.onrender.com` with the Render address, commit and push.
4. **Vercel:** import this repo with Root Directory `frontend`. Set `VITE_SITE_URL` to the Vercel address.

Known limit: behind the proxies, the per-address login limit (30 a minute) may be shared by several visitors.
