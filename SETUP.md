# Setup

## Prerequisites

- Node.js 18+
- npm
- Running ResumeAI backend gateway on `http://localhost:8090`

## Install

```bash
npm install
```

## Run

```bash
npm start
```

The Angular dev server runs on `http://localhost:3000`.

## Environment

Default API configuration lives in:

- `src/environments/environment.ts`
- `src/environments/environment.example.ts`

Current default:

```ts
apiBaseUrl: 'http://localhost:8090'
```

## Build

```bash
npm run build:prod
```

## Common Issues

- If Material imports fail, run `npm install` again after pulling the new package changes.
- If protected pages redirect to login, confirm you have a valid backend token and successful `/api/v1/auth/login` response.
- If any old `/api/v1/web/**` endpoint returns `404`, that is a backend gateway routing issue, not a frontend module issue.
