# GymPro Mobile

React Native app for GymPro, built with **Expo SDK 58** (React Native 0.88, React 19.3) and **Expo Router**.
It talks to the same backend as the website (`backend/`, REST + Socket.io), so everything stays in sync.

## Run it

```bash
# 1. Start the backend (from the repo root)
cd backend && npm run dev          # http://localhost:5030

# 2. Start the app
cd mobile
npm install
npx expo start                     # scan the QR code with Expo Go (Android/iOS)
```

The phone must be on the **same Wi-Fi** as the PC. The app finds the backend automatically at
`http://<PC-IP>:5030`. If Windows Firewall asks, allow Node.js on private networks.

- Android emulator: press `a`. It falls back to `10.0.2.2:5030` if no dev host is detected.
- Web preview: press `w`.
- Tunnel (`npx expo start --tunnel`) or a deployed server: set `EXPO_PUBLIC_SERVER_URL` in `mobile/.env` (see `.env.example`).

Every library used is included in Expo Go, so no development build is needed.

## What's in the app

**Member app (bottom tabs)**

| Tab | Features |
|-----|----------|
| Home | Live banners from Admin → Banners, gym stats, programs, membership plans, trainers, testimonials, hours, call and directions |
| Book | Class sessions with date and time picker and live seat counts (Socket.io); memberships |
| Cart | Quantities, GST totals, checkout (needs a member account) |
| Account | Dashboard (bookings, spend, upcoming sessions), My bookings with filters, booking details, **tax invoice PDF** (share/save), profile, change password, log out |
| More | About us, Workouts and weekly timetable, Contact form, Membership enquiry, Admin panel |

Checkout → payment → status works like the website:
- **Razorpay** (`PAYMENT_MODE=razorpay` + keys in `backend/.env`): Razorpay Checkout opens **inside the app**
  (WebView, works in Expo Go). It offers UPI (GPay, PhonePe and Paytm links open the installed app), cards, net banking, wallets, EMI and Pay Later.
  After payment the app sends the Razorpay signature to `/api/bookings/verify`, and the server checks it and the captured
  amount before marking the booking paid. If the app is closed before that check, the response is kept on the phone and
  verified the next time the booking's payment screen opens. A "Pay in browser" link is the fallback.
- **Demo mode** (`PAYMENT_MODE=dummy`): built-in GymPay screen. UPI, card (`4111 1111 1111 1111`, OTP `123456`), net banking and wallet.

### Switching to Razorpay test mode
1. Razorpay Dashboard → switch to **Test Mode** → Account & Settings → API Keys → Generate Test Key.
2. In `backend/.env`: set `PAYMENT_MODE=razorpay`, `RAZORPAY_KEY_ID=rzp_test_...` and `RAZORPAY_KEY_SECRET=...`, then restart the backend.
3. In the app: add a class or plan to the cart → Checkout → Pay. Test UPI `success@razorpay` / `failure@razorpay`,
   or card `4111 1111 1111 1111` with any future expiry and CVV. The payment screen shows these while a test key is in use.

Auth: log in, register, forgot password, reset password (paste the link from the email).

**Admin panel** (More → Admin panel; separate login from members)

- Dashboard: counters, monthly and day-wise collection charts, birthdays and renewals coming up, recent members, live connection, and visitor count
- Members, Trainers, Fee Records (+ invoice PDF), Orders, Contacts, Enquiries, Class Master, Banners (photo upload), Bookings (details + invoice PDF)
  - Every module has summary metrics, search, infinite scroll, add/edit/delete, PDF export, and call/email/WhatsApp actions where relevant
- Plan Completed: month completed or expiring in 7 days, with WhatsApp reminder and call
- Birthdays: today and this month, with WhatsApp wishes
- Reports: filters (dates, month, year, plan, trainer, source), member/month/year/plan grouping, trend chart, invoice per record, PDF export
- Gym Details (updates the website and app live), Change Password
- Live notifications for new paid bookings, enquiries and contact messages

## Invoices

After a successful payment the status screen offers **Download invoice (PDF)** to everyone, including guests who did not log in (logged-in members get their billing address on it too). For membership plans the screen shows a *Membership active* card, and the invoice lists the plan's validity: it starts on the payment date and ends the day before the same date N months later (Monthly 1, Quarterly 3, Half-Yearly 6, Yearly 12). The same invoice is available later from **Account → My bookings** and, for admins, from **Reports**.

## Colour themes

The app ships with four colour themes defined in `src/lib/theme.js`. Change one line to switch:

```js
export const THEME = 'sunset';   // 'sunset' (default) | 'ocean' | 'forest' | 'royal'
```

- **sunset**: violet → pink → orange
- **ocean**: blue → cyan → emerald (same colours as the website)
- **forest**: emerald → teal → lime
- **royal**: indigo → purple → gold

Restart with `npx expo start --clear` after switching. If you switch, also update the Android icon background in `app.json` (`#6D28D9` for sunset).

## Animations

All motion lives in `src/components/motion.js` (Reanimated 4), so timing is defined in one place:

- **Screen entrance**: every `<Screen>` fades its sections up one after another (pass `animate={false}` to turn it off on a screen).
- **Navigation**: stack screens slide in from the right; login/register rise from the bottom; checkout slides up; payment status fades. Bottom tabs use the `shift` transition, and the active tab icon springs up.
- **Touch feedback**: buttons, cards, menu rows, chips and tiles scale down slightly while pressed (`PressableScale`).
- **Data**: metric values count up, meters and report bars fill/grow from zero, admin list rows rise in and slide out when deleted, and skeleton cards pulse while loading.
- **Home & login**: the hero banner swipes with a parallax effect (photo drifts, text slides), pager dots stretch, logos float, and the call button and login icons have a soft pulsing glow.
- **Colour**: the stats banners, the "Best value" plan card and the admin login backdrop slowly drift between gradient colours; hero highlight words change colour; chips, date/time tiles, class cards, payment methods, tabs and the active tab-bar pill fade their colours when selected.
- **Payment success**: firework bursts and falling confetti play once when the payment status screen shows *paid* (not on refresh; skipped when Reduce motion is on), and the success tick glows.
- **Details**: the toast drops in with a spring, the cart quantity pops when it changes, and the payment result icon zooms in.

Entrance animations follow the phone's *Reduce motion* setting. After pulling these changes, start once with `npx expo start --clear`.

## Structure

```
mobile/src/
  app/              Expo Router screens (file = route)
    (site)/         member bottom tabs: index (Home), book, cart, account, more
    admin/          admin stack: index (dashboard), [resource] (generic CRUD), reports, ...
    account/ auth/ payment/   member stack screens
  admin/resources.js  admin module definitions (fields, list cards, metrics, exports)
  components/       ui kit, ResourceScreen (generic list/CRUD), RecordForm, DummyGateway, charts
  context/          Auth (admin + member sessions), Cart, Toast, AdminLive (socket)
  lib/              api clients, config, socket, live site data, PDF, formatting, theme
  data/site.js      static website content (programs, plans, testimonials)
```

Tokens are stored in the device keychain/keystore (`expo-secure-store`); the cart is stored with AsyncStorage.

## Checks

```bash
npx expo lint      # ESLint (eslint-config-expo)
npx expo-doctor    # dependency and config health
```

## Release builds

Use Expo's build service: `npx eas-cli@latest build -p android` (or `-p ios`). App id: `in.gympro.mobile`, deep link scheme: `gympro://`.
Before release, set `EXPO_PUBLIC_SERVER_URL` to your HTTPS server.
