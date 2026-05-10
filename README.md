# ResumeAI Angular Frontend

Angular frontend for the ResumeAI microservices backend. The app now follows a more complete `core + shared + lazy feature modules` structure and is organized around resume building, AI generation, job matching, templates, admin tools, and account settings.

## Features

- Root `AppModule` with router, interceptors, Material, and shared UI
- Lazy-loaded feature modules for auth, dashboard, builder, resumes, jobs, AI, templates, admin, settings, and public pages
- Stateful `AuthService`, `ResumeService`, and `AiService`
- HTTP auth and error interceptors
- Route guard for protected sections
- 3-column builder layout with section list, editor, and preview
- Dashboard, user management, analytics, and template preview flows

## Quick Start

```bash
npm install
npm start
```

The frontend expects the backend gateway on `http://localhost:8090`.

## Structure

```text
src/app
  app.module.ts
  app-routing.module.ts
  core/
    guards/
    interceptors/
    services/
  shared/
    components/
    pipes/
  modules/
    public/
    auth/
    dashboard/
    builder/
    resumes/
    job-matches/
    ai-assistant/
    templates/
    admin/
    settings/
```

## Build

```bash
npm run build:prod
```

## Notes

- The backend gateway still needs a `/api/v1/web/**` route if you want to use the older web-aggregation endpoints.
- This frontend rewrite prefers direct service endpoints so the app is less dependent on that missing gateway route.
- After pulling these code changes, run `npm install` so the new Angular Material and CDK dependencies are available locally.
