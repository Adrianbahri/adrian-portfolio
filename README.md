This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

<!-- trigger deployment: stable revert to 86 score -->

## Security configuration

Portoku production uses the Bun and SQLite API at `https://api.dri4n.com`. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the API. The API issues the `portfolio_admin` claim, enforces inbox and file access, and coordinates contact quotas. The existing contact route on this exact API remains compatible when no server-side contact key is configured. To use its private contact RPC instead, set `SUPABASE_SERVICE_ROLE_KEY` on the frontend server to the dedicated backend contact key.

For deployments backed by PostgreSQL, apply `supabase/migrations/202612090001_portfolio_security.sql` to the existing Supabase project. The migration expects the base `projects` and `articles` tables. Assign the intended operator the boolean `portfolio_admin: true` in **app_metadata** via the Supabase Admin API, then sign in again. Set the server-only `SUPABASE_SERVICE_ROLE_KEY` to enable contact submissions. If email recovery is enabled, allow the exact `/reset-password?type=recovery` redirect in Supabase Auth and open the link in the browser that requested it.

The contact endpoint saves each message before attempting an optional email notification. To enable notifications, set `RESEND_API_KEY`, `CONTACT_EMAIL_FROM` to a verified sender, and `CONTACT_EMAIL_TO`. The build toolchain and bundled PDF reader require Node.js 22.13 or newer.
