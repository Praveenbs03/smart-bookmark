# Smart Bookmark Manager

A modern bookmark manager built with Next.js, Supabase, and Tailwind CSS. Features real-time synchronization across multiple tabs and devices.

## Features

- 🔐 **Google OAuth Authentication** - Sign in securely with your Google account
- 📚 **Bookmark Management** - Add, view, and delete your bookmarks
- 🔒 **Private & Secure** - Each user's bookmarks are completely private
- ⚡ **Real-time Updates** - Changes sync instantly across all open tabs
- 🎨 **Modern UI** - Clean, responsive design with dark mode support

## Tech Stack

- **Next.js 16** (App Router)
- **Supabase** (Authentication, Database, Realtime)
- **Tailwind CSS** (Styling)
- **TypeScript** (Type Safety)

## Setup Instructions

### 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to SQL Editor and run the SQL from `supabase-schema.sql`
3. Enable Google OAuth:
   - Go to Authentication > Providers
   - Enable Google provider
   - Add your Google OAuth credentials (Client ID and Secret)
   - Add redirect URL: `https://your-vercel-app.vercel.app/auth/callback` (and `http://localhost:3000/auth/callback` for local dev)

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

You can find these values in your Supabase project settings under API.

### 3. Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Deploy to Vercel

1. Push your code to GitHub
2. Import your repository in Vercel
3. Add environment variables in Vercel project settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Update Supabase redirect URLs to include your Vercel domain
5. Deploy!

## Database Schema

The `bookmarks` table has the following structure:

- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key to auth.users)
- `url` (TEXT)
- `title` (TEXT)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

Row Level Security (RLS) policies ensure users can only access their own bookmarks.

## Real-time Features

The app uses Supabase Realtime to sync bookmark changes across all open tabs. When you add or delete a bookmark in one tab, it automatically appears or disappears in all other tabs without requiring a page refresh.

## License

MIT
