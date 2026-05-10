# Components Reference

## App Shell

- `app.component.ts`: toolbar, responsive sidenav, profile menu, router outlet

## Shared Components

- `header.component.ts`: section heading block with eyebrow/title/subtitle
- `sidebar.component.ts`: workspace navigation for desktop and drawer
- `loading-spinner.component.ts`: progress wrapper
- `pagination.component.ts`: simple paging actions
- `confirm-dialog.component.ts`: shared confirm modal
- `safe.pipe.ts`: sanitized HTML/resource URL rendering

## Feature Components

- `dashboard.component.ts`: user overview with stats, quick actions, recent resumes, notifications, and jobs
- `resume-builder.component.ts`: 3-column builder with sections, editor tabs, drag-drop ordering, AI actions, and preview
- `resume-list.component.ts`: manage resume library
- `resume-detail.component.ts`: metadata and export history
- `job-matches.component.ts`: fetch jobs and manage bookmarks
- `job-match-detail.component.ts`: inspect a match and its recommendations
- `ai-assistant.component.ts`: centralized AI prompt workspace
- `ai-dialog.component.ts`: modal output viewer
- `templates.component.ts`: template gallery with filters
- `template-preview.component.ts`: single template preview
- `admin-dashboard.component.ts`: admin entry screen
- `users.component.ts`: user table
- `analytics.component.ts`: export and audit summary view
- `settings.component.ts`: account overview
- `profile-settings.component.ts`: profile edit form
- `login.component.ts`, `register.component.ts`: auth forms

## Service Integration Pattern

- Route component requests data from a `core/service`
- Service talks to `ApiService`
- Local component renders snapshots and triggers mutations
- Shared UI components keep repetitive layout out of feature components
