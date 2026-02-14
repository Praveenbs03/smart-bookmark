# Deployment Guide

## Prerequisites

1. A Supabase account and project
2. A Vercel account
3. A Google Cloud project with OAuth credentials

## Step-by-Step Deployment

### 1. Supabase Setup

#### a. Create the Database Schema

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the contents of `supabase-schema.sql`
4. Click **Run** to execute the SQL

#### b. Enable Google OAuth

1. Go to **Authentication** > **Providers** in your Supabase dashboard
2. Find **Google** in the list and click to enable it
3. You'll need Google OAuth credentials:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select an existing one
   - Enable the Google+ API
   - Go to **Credentials** > **Create Credentials** > **OAuth 2.0 Client ID**
   - Set application type to **Web application**
   - Add authorized redirect URIs:
     - `https://[your-project-ref].supabase.co/auth/v1/callback`
     - `http://localhost:3000/auth/callback` (for local development)
     - `https://[your-vercel-app].vercel.app/auth/callback` (for production)
   - Copy the **Client ID** and **Client Secret**
4. Paste these into Supabase Google provider settings
5. Save the configuration

#### c. Get Your Supabase Credentials

1. Go to **Project Settings** > **API**
2. Copy:
   - **Project URL** (this is your `NEXT_PUBLIC_SUPABASE_URL`)
   - **anon/public key** (this is your `NEXT_PUBLIC_SUPABASE_ANON_KEY`)

### 2. Local Testing

1. Create a `.env.local` file in the project root:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Test the application at `http://localhost:3000`

### 3. Deploy to Vercel

#### a. Push to GitHub

1. Initialize git (if not already done):
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```

2. Create a new repository on GitHub
3. Push your code:
   ```bash
   git remote add origin https://github.com/yourusername/smart-bookmark.git
   git push -u origin main
   ```

#### b. Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click **Add New Project**
3. Import your GitHub repository
4. Configure environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anon key
5. Click **Deploy**

#### c. Update Supabase Redirect URLs

1. After deployment, copy your Vercel app URL (e.g., `https://smart-bookmark.vercel.app`)
2. Go back to Supabase **Authentication** > **URL Configuration**
3. Add your Vercel URL to **Site URL**: `https://your-app.vercel.app`
4. Add to **Redirect URLs**: `https://your-app.vercel.app/auth/callback`
5. Also update Google OAuth redirect URI in Google Cloud Console to include your Vercel URL

### 4. Verify Deployment

1. Visit your Vercel app URL
2. Test Google sign-in
3. Add a bookmark
4. Open the app in two different tabs
5. Add a bookmark in one tab - it should appear in the other tab automatically (real-time sync)

## Troubleshooting

### Authentication Issues

- **"Redirect URI mismatch"**: Make sure all redirect URLs are added in both Supabase and Google Cloud Console
- **"Invalid credentials"**: Verify your Supabase URL and anon key are correct

### Real-time Not Working

- Check that Realtime is enabled in Supabase (should be enabled by default)
- Verify the SQL schema was run correctly, especially the `ALTER PUBLICATION` command
- Check browser console for any WebSocket connection errors

### Database Errors

- Ensure RLS policies are created correctly
- Verify the trigger function `set_user_id()` was created
- Check that the `bookmarks` table exists and has the correct structure

## Support

If you encounter issues:
1. Check the browser console for errors
2. Check Vercel deployment logs
3. Check Supabase logs in the dashboard
4. Verify all environment variables are set correctly
