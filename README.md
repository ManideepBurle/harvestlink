# harvestlink

HarvestLink connects local shoppers with fresh harvests from nearby farmers.

## Get started

```sh
npm install
npm run dev
```

Create a production build with `npm run build`.

## Voice listing

Voice listing uses the browser's built-in speech recognition service, which
requires an internet connection and is not available in every browser or
region. Use a supported browser such as Chrome or Edge, open the app on
`localhost` or over HTTPS, and allow microphone access. If the browser's
speech service is unavailable, the harvest description can still be entered
manually.

## App structure

- `src/app` contains the app shell and routes.
- `src/components` contains shared UI components.
- `src/features/marketplace`, `farmer`, and `bookings` contain feature screens.
- `src/features/services` and `src/features/types` contain shared data logic and types.
- `src/features/data/mockData.ts` provides demo farmers, harvest listings, and bookings.

## Data and accounts

The shared listing contract is `HarvestListing` in `src/features/types/index.ts`.
`harvestService.ts` and `bookingService.ts` persist listings, bookings, and inventory
in this browser's `localStorage`; data is not shared with other devices or users.
The profile form is a demo identity selector, not secure authentication: it does
not verify email ownership, use passwords, or enforce authorization on a server.
Use a real authentication provider and backend before deploying with real user data.