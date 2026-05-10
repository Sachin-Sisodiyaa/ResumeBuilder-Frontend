# Architecture

## Overview

The frontend is organized around three layers:

- `core`: API communication, auth state, guards, interceptors
- `shared`: reusable UI components, pipe, and common module imports
- `modules`: route-scoped feature modules loaded lazily

## Design Patterns

- Service-based state with `BehaviorSubject`
- Smart route components that compose shared UI blocks
- Lazy-loaded feature boundaries
- Thin HTTP wrapper in `ApiService`
- Interceptor-based auth and centralized error feedback

## Feature Modules

- `public`: landing page and public gallery
- `auth`: login and registration
- `dashboard`: cross-service overview
- `builder`: 3-column resume builder
- `resumes`: list and detail workflows
- `job-matches`: fetch, inspect, bookmark, and recommend
- `ai-assistant`: prompt-driven AI utilities
- `templates`: gallery and preview
- `admin`: audit, analytics, and users
- `settings`: profile and account surface

## Authentication Flow

1. Login/register via `AuthService`
2. Session stored in `localStorage`
3. `AuthInterceptor` injects bearer token
4. `AuthGuard` protects private routes
5. `ErrorInterceptor` surfaces request failures with snack bars

## Performance Notes

- Feature modules are lazy-loaded
- Shared components are lightweight and reusable
- OnPush change detection is used on the larger route components

## Backend Integration

The frontend talks directly to the gateway and service routes:

- `/api/v1/auth/**`
- `/api/v1/resumes/**`
- `/api/v1/sections/**`
- `/api/v1/ai/**`
- `/api/v1/templates/**`
- `/api/v1/job-matches/**`
- `/api/v1/notifications/**`
- `/api/v1/exports/**`
