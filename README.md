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
`harvestService.ts` and `bookingService.ts` use the Supabase Postgres database
configured by `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

The service mapping follows these tables and snake_case columns:

- `profiles`: `id`, `full_name` (and the profile fields used by `authService.ts`).
- `farmers`: `profile_id`, `farm_name`, `location`, `bio`, `land_photo_urls`;
  `profile_id` references `profiles.id`. The farmer row's `id` is the listing
  foreign key; the UI's farmer ID maps to `profile_id`.
- `harvest_listings`: `id`, `farmer_id`, `crop_name`, `category`, `yield_kg`,
  `available_kg`, `price_per_kg`, `harvest_date`, `photo_url`, `notes`.
  Farmer name, farm name, and location are joined from `farmers` and the
  `farmer_public_profiles` view.
- `bookings`: `id`, `listing_id`, `buyer_id`, `buyer_name`, `buyer_email`,
  `quantity_kg`, `total_price`, `status`, `pickup_or_delivery_note`, `created_at`.
  Crop and farmer details are joined from the linked listing and farmer profile.
  `buyer_id` is required, so shoppers must sign in before booking.

Apply the SQL files in `supabase/migrations` to grant the required table access
and configure row-level security. Booking creation and cancellation use
transactional database functions so inventory updates cannot oversell harvests.
Farmer listing deletion uses a guarded database function and is blocked when a
listing has booking history; apply every migration before using that action.

Signup and sign-in use email and password without email confirmation. In the
Supabase Dashboard, disable **Confirm email** under **Authentication → Sign In /
Providers**. Password reset still sends an email; opening its recovery link in
the app prompts the user to set a new password before signing in again. Accounts
created before profile setup was completed are prompted to finish their profile
after a successful sign-in.