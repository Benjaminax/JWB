# JWB3 — Architecture Overview

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 6, Tailwind CSS v4, shadcn/ui (Radix primitives) |
| Backend | Express 5, TypeScript, SQLite (via `better-sqlite3`) + Mongoose/MongoDB |
| Auth | JWT (access 15m + refresh 30d in HttpOnly cookie), Google OAuth, GitHub OAuth |
| Email | Nodemailer / Resend |
| Cache | Redis (optional — falls back gracefully) |
| Push | Web Push API |
| Real-time | WebSocket (`ws`) |
| Monitoring | Sentry |

---

## Repository Layout

```
JWB3/
├── backend/                   # Express API server
│   ├── middleware/
│   │   └── auth.ts            # authenticateToken, requireAdmin
│   ├── models/                # Mongoose models
│   │   ├── BlogPost.ts
│   │   ├── Content.ts
│   │   ├── Newsletter.ts
│   │   └── User.ts
│   ├── routes/                # One file per domain
│   │   ├── admin.ts           # /api/admin/* (content, blog admin, backups)
│   │   ├── auth.ts            # /api/auth/* (register, login, OAuth, tokens)
│   │   ├── blog.ts            # /api/blog/* (public posts)
│   │   ├── newsletter.ts      # /api/newsletter/* (subscribe, export, send)
│   │   └── notifications.ts   # /api/notifications/* + /api/push/*
│   ├── scripts/               # One-off utility scripts
│   │   ├── create-admin-users.ts
│   │   └── seed-content.ts
│   ├── types/
│   │   └── index.ts           # Shared TypeScript interfaces (AuthRequest)
│   ├── utils/                 # Singleton service utilities
│   │   ├── backup.ts
│   │   ├── cache.ts           # Redis wrapper
│   │   ├── logger.ts
│   │   ├── mailer.ts          # Nodemailer / Resend
│   │   ├── notifications.ts   # In-app notification store
│   │   ├── push.ts            # Web Push service
│   │   ├── security.ts        # IPSecurity, rate limiters, CSRF
│   │   └── websocket.ts
│   ├── .env                   # Environment variables (not committed)
│   ├── database.sqlite        # SQLite database file
│   ├── db.ts                  # SQLite initialisation
│   └── index.ts               # Entry point — middleware + route mounting (~130 lines)
│
├── frontend/                  # Vite + React SPA
│   ├── public/
│   │   ├── logo.jpg
│   │   └── logo.svg
│   ├── src/
│   │   ├── assets/
│   │   │   └── docs/          # Design reference documents
│   │   ├── components/
│   │   │   ├── layout/        # Full-page layout components
│   │   │   │   ├── Footer.tsx
│   │   │   │   ├── GlassSurface.tsx / .css
│   │   │   │   └── Sidebar.tsx
│   │   │   ├── shared/        # Generic reusable components
│   │   │   │   ├── CountUp.tsx
│   │   │   │   ├── Ecosystem.tsx
│   │   │   │   └── ImageWithFallback.tsx
│   │   │   └── ui/            # shadcn/ui primitives (52 files)
│   │   ├── lib/
│   │   │   └── api.ts         # Typed API client
│   │   ├── pages/
│   │   │   ├── admin/         # Admin content-editor sub-pages
│   │   │   └── docs/          # Documentation sub-pages
│   │   ├── styles/
│   │   │   ├── fonts.css
│   │   │   ├── globals.css
│   │   │   ├── index.css      # Entry stylesheet
│   │   │   ├── tailwind.css
│   │   │   └── theme.css      # Design tokens
│   │   ├── App.tsx            # Hash-based router
│   │   └── main.tsx           # React root mount
│   ├── docs/                  # Frontend documentation
│   │   └── ARCHITECTURE.md    # This file
│   ├── index.html
│   ├── postcss.config.mjs
│   └── vite.config.ts
│
├── devops/                    # DevOps and infrastructure
│   ├── .github/               # GitHub Actions workflows
│   ├── docs/                  # Documentation files
│   │   ├── AGENTS.md
│   │   ├── OAUTH_SETUP.md
│   │   ├── REORGANIZATION_SUMMARY.md
│   │   └── af-hit-score-framework.md
│   ├── guidelines/            # Project guidelines
│   ├── logs/                  # Application logs
│   ├── backups/               # Auto-generated database backups
│   ├── tests/                 # Test files
│   ├── tsconfig.json          # TypeScript configuration
│   └── pnpm-workspace.yaml    # PNPM workspace configuration
├── .gitignore
├── package.json               # Root — runs both dev servers via concurrently
├── package-lock.json
└── README.md
```

---

## API Surface

### Auth (`/api/auth`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | — | Create account |
| POST | `/login` | — | Password login |
| POST | `/link-password` | — | Add password to OAuth account |
| GET | `/google` | — | Initiate Google OAuth |
| GET | `/google/callback` | — | Google OAuth callback |
| GET | `/github` | — | Initiate GitHub OAuth |
| GET | `/github/callback` | — | GitHub OAuth callback |
| GET | `/me` | JWT | Current user profile |
| POST | `/refresh-token` | Cookie | Refresh access token |
| POST | `/logout` | Cookie | Invalidate refresh token |
| POST | `/forgot-password` | — | Send reset email |
| POST | `/reset-password` | — | Set new password by token |
| GET | `/verify-email` | — | Verify email token |
| POST | `/resend-verification` | JWT | Resend verification email |
| PUT | `/profile` | JWT | Update display name |
| DELETE | `/account` | JWT | Delete account |

### Blog (`/api/blog`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | — | List published posts (paginated) |
| GET | `/:slug` | — | Single published post |

### Admin (`/api/admin`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/content/:section` | Admin | Get content section |
| GET | `/content/:section/:key` | Admin | Get content item |
| PUT | `/content/:section/:key` | Admin | Upsert content item |
| DELETE | `/content/:section/:key` | Admin | Delete content item |
| POST | `/content/:section/bulk` | Admin | Bulk upsert content |
| GET | `/blog` | Admin | List all blog posts |
| GET | `/blog/:id` | Admin | Get blog post |
| POST | `/blog` | Admin | Create blog post |
| PUT | `/blog/:id` | Admin | Update blog post |
| DELETE | `/blog/:id` | Admin | Delete blog post |
| POST | `/backup/create` | Admin | Create backup |
| GET | `/backup/list` | Admin | List backups |
| POST | `/backup/restore` | Admin | Restore from backup |

### Newsletter (`/api/newsletter`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/subscribe` | — | Public subscribe |
| POST | `/unsubscribe` | — | Public unsubscribe |
| PUT | `/subscription` | JWT | Toggle subscription |
| GET | `/subscribers-count` | — | Subscriber count |
| GET | `/export/csv` | JWT | Export as CSV |
| GET | `/export/json` | JWT | Export as JSON |
| POST | `/import/csv` | JWT | Import from CSV |
| POST | `/send` | — | Send to all subscribers |

### Notifications (`/api/notifications`, `/api/push`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/notifications` | JWT | List notifications |
| PUT | `/api/notifications/read-all` | JWT | Mark all read |
| PUT | `/api/notifications/:id/read` | JWT | Mark one read |
| DELETE | `/api/notifications/:id` | JWT | Delete notification |
| POST | `/api/push/subscribe` | JWT | Register push subscription |
| POST | `/api/push/unsubscribe` | JWT | Remove push subscription |
| GET | `/api/push/subscriptions` | JWT | List push subscriptions |
| POST | `/api/push/test` | JWT | Send test push |

---

## Development

```bash
# Start frontend dev server (Vite, port 5173)
npm run dev:frontend

# Start backend dev server (tsx watch, port 3001)
npm run dev:server

# Start both concurrently
npm run dev:all
```
