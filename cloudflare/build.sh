#!/usr/bin/env bash
# Build za Cloudflare (OpenNext). Javna Supabase podešavanja su javna i u browseru (publishable ključ),
# pa smeju ovde; tajni ključevi (baza, SUPABASE_SECRET_KEY, CRON_SECRET) su samo u Cloudflare podešavanjima.
set -euo pipefail
export CP_CLOUDFLARE=1
export NEXT_PUBLIC_SUPABASE_URL="https://zsrrgoikrhgzpqhmwbmr.supabase.co"
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_gwNCMvbN6_V-xwqQNkiOcQ_uBqOXeSm"
export NEXT_PUBLIC_SITE_URL="https://cikpogodi.online"
npx opennextjs-cloudflare build
