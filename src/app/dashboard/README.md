# Dashboard route

The `/dashboard` route and all nested dashboard routes are protected by the server-side Supabase Auth check in `layout.tsx`.

The dashboard shell provides desktop and mobile navigation, page titles, and active-route indication. The Overview links to the
All Items, Password Generator, and Security Center destinations.

All Items and Favorites show honest empty states. Trusted Devices is pending. Settings exposes only supported account-authentication
options. The Password Generator runs locally in the browser and does not persist or transmit its output.

The dashboard does not load vault records, perform vault encryption, store credentials, calculate security scores, or track
device activity. FIND-H2 and FIND-H3 remain open and no cryptographic implementation is authorized.
