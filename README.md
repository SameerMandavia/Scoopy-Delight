# Scoopy Delight

React 19 + Vite, React-Bootstrap, React Router, Framer Motion, React Icons.

## Run
```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the production build
```
Requires Node 18+. For real photos see `src/data/imageManifest.md`.

## Business rules (src/data/config.js, src/utils/pricing.js)
Sizes Small +₹0 / Medium +₹40 / Large +₹80; toppings +₹20 each; coupon `SCOOP10` = 10% off items;
delivery ₹49, free when items after discount > ₹499. The cart persists in localStorage.

## Accounts and admin (demo)

- `/signup`, `/login`, `/account` (order history + reorder) and `/admin` (overview, orders, menu, customers).
- Demo admin: `admin@scoopy.demo` / `Admin@123`. Change it before launch (see `DEMO_ADMIN` in `src/utils/auth.js`).
- **Everything is stored in the browser's localStorage** (users, orders, price/availability overrides). Passwords are salted + PBKDF2-hashed, but this is not real security: anyone with the browser can edit storage, and the admin area is only hidden in the UI. Replace `src/utils/auth.js`, `src/utils/orders.js` and the catalog overrides in `src/data/flavours.js` with a real backend (and server-side role checks) before taking real orders.

## Site themes (admin-controlled)

Visitors cannot switch the seasonal theme. An admin controls it in **Admin > Themes**:

- **Manual:** pick one theme (Classic, Summer, Diwali, Rainy, Christmas, Winter, Holi, Pongal / Sankranti, Navratri, Ganesh Chaturthi, Raksha Bandhan, Eid, Republic / Independence Day) and apply it.
- **Auto (by calendar):** a schedule of `MM-DD` windows that repeat every year, plus a fallback theme for uncovered days. Windows can wrap over New Year and must not overlap. Festival dates move every year, so adjust them when needed.

Where things live: `src/data/seasons.js` (registry: names, particles, hero text, badge, chef lines), `src/data/seasonDefaults.json` (default schedule, also copied into the pre-paint script in `index.html` by `vite.config.js`), `src/utils/seasonConfig.js` (resolve + validate), `src/styles/seasons/<id>.css` (colours). To add a theme: add a registry entry, a CSS file, import it in `main.jsx`, add its id to `KNOWN` in `index.html`, and give it a schedule window.

**Demo limitation:** the setting is stored in the admin's own browser (localStorage). Other visitors and devices will not see a manual change; they follow the default calendar. A real deployment needs a server to store the setting.

## Tests

`npm test` runs the unit tests (Vitest, in `tests/`): pricing and delivery rules, coupons, form validation, order timeline, and the theme schedule (including a check that the default schedule covers every day of the year and that every theme has its CSS, Hindi text and pre-paint entry). `npm run test:watch` re-runs on save.
