# Dynamic Form Builder Engine

A full-stack dynamic form builder for creating, publishing, validating, and collecting responses from configuration-driven forms.

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- File-backed JSON persistence through a Next.js API route
- Browser localStorage fallback for local demo continuity

## Features

- Protected admin workspace
- Seeded administrator login
- User onboarding and account status management
- Role-based access control
- Admin users can manage all forms, users, and templates
- Standard users only see forms they own
- Google Forms-style dashboard
- Recent forms card view
- All forms table view
- Template gallery
- Admin template management
- Form creation from blank form or template
- Dynamic question builder
- Field types: text, textarea, email, number, select, radio, checkbox, date
- Configurable validation rules
- Draft and published form states
- Public responder links
- Public form response page
- Response dashboard
- CSV export for responses
- JSON schema/configuration viewer
- Responsive desktop, tablet, and mobile UI

## Project Structure

```text
dynamic-form-builder/
├── README.md
├── package.json
├── package-lock.json
├── next.config.ts
├── tsconfig.json
├── eslint.config.mjs
├── postcss.config.mjs
├── public/
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
└── src/
    └── app/
        ├── api/
        │   └── store/
        │       └── route.ts
        ├── forms/
        │   └── [id]/
        │       └── page.tsx
        ├── favicon.ico
        ├── globals.css
        ├── layout.tsx
        └── page.tsx
```

## Key Files

- `src/app/page.tsx` — protected dashboard, authentication flow, admin panel, form builder, response dashboard, CSV export.
- `src/app/forms/[id]/page.tsx` — public respondent form route.
- `src/app/api/store/route.ts` — JSON store API for forms, submissions, users, and templates.
- `src/app/globals.css` — global styling and form control fixes.
- `src/app/layout.tsx` — app metadata and root layout.

## Seeded Admin Account

Use this account for the first login:

```text
Email: admin@dynamicforms.local
Password: Admin@12345
```

After signing in, open the Admin panel to onboard additional users.

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Start the development server

```bash
npm run dev
```

### 3. Open the app

```text
http://localhost:3000
```

### 4. Sign in

```text
Email: admin@dynamicforms.local
Password: Admin@12345
```

## Local Production Test

### 1. Build the app

```bash
npm run build
```

### 2. Start the production server

```bash
npm run start
```

### 3. Open

```text
http://localhost:3000
```

## Demo Walkthrough

1. Sign in with the seeded admin account.
2. Review dashboard stats and recent forms.
3. Open Admin panel.
4. Add a new user from the Users module.
5. Review user stats, graphs, filters, and table actions.
6. Open Templates to review available form templates.
7. Return to the main dashboard.
8. Create a form from a template or start with a blank form.
9. Add questions and configure validation rules.
10. Publish the form.
11. Copy the responder link.
12. Open the responder link in a browser.
13. Submit a test response.
14. Return to the form Responses tab.
15. Export responses as CSV.

## Public Responder Links

Published forms are available at:

```text
/forms/{formId}
```

Example:

```text
http://localhost:3000/forms/customer-onboarding
```

Draft forms show a not-accepting-responses message until published.

## Deployment on Vercel

Vercel can host this project.

### Option A: Deploy from GitHub

1. Push the `dynamic-form-builder` project to a GitHub repository.
2. Go to Vercel.
3. Select Add New Project.
4. Import the GitHub repository.
5. Use these settings:

```text
Framework Preset: Next.js
Build Command: npm run build
Install Command: npm install
Output Directory: .next
Root Directory: dynamic-form-builder
```

If the repository root is already `dynamic-form-builder`, leave Root Directory empty.

6. Click Deploy.

### Option B: Deploy with Vercel CLI

Install Vercel CLI:

```bash
npm install -g vercel
```

From the project folder:

```bash
vercel
```

For production deployment:

```bash
vercel --prod
```

## Important Deployment Note

The current persistence layer writes to a local JSON file through the Next.js API route. This is suitable for local review and assignment demonstration. On serverless hosting, filesystem writes may not persist permanently across deployments or cold starts.

For a production deployment, replace the JSON file store with one of the following:

- Vercel Postgres
- Supabase Postgres
- Neon Postgres
- PlanetScale
- MongoDB Atlas

Recommended production path:

```text
Next.js + Prisma + Vercel Postgres or Supabase
```

## Available Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Submission Checklist

- App builds successfully with `npm run build`.
- App passes lint with `npm run lint`.
- Seeded admin credentials are documented.
- Public responder route works for published forms.
- Dashboard is protected behind login.
- CSV export is available from the Responses tab.
- README contains setup, demo, and deployment instructions.
