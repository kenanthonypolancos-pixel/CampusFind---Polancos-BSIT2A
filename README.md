# CampusFind

CampusFind is a student lost-and-found app built with Next.js 14, JavaScript,
Tailwind CSS, and Supabase.

## Setup

1. Create a project in [Supabase](https://supabase.com/).
2. Run [`schema.sql`](./schema.sql) in the Supabase SQL Editor.
3. In Supabase, turn off **Confirm email** under **Authentication → Settings**.
4. Copy `.env.local.example` to `.env.local` and add your project URL and anon
   key as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Install dependencies and start the development server:

   ```sh
   npm install
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).
