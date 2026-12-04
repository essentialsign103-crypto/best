# Supabase SSR adapter boundary

Future construction belongs here: a server-side SSR client for server operations and a browser client only where browser-side Supabase operations are needed. Use the publishable key with authenticated user context and RLS. Never expose or configure a service-role key in browser code or use it to bypass RLS. Actual clients are deferred until dependencies and Supabase project configuration are approved.
