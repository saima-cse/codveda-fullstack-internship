# Smart Inventory Management Platform

A full-stack inventory management web application with secure authentication, role-based access, a live dashboard and real-time features.

**Live demo:** https://codveda-fullstack-internship-xert.onrender.com

> The app runs on a free hosting plan. If nobody has used it for 15 minutes it goes to sleep, so the first load can take up to a minute.

**Demo login (user role):** `rahim@example.com` / `User1234`
You can also create your own account with **Get started**. New accounts are always regular users. Admin features (add, edit and delete data, manage users) need an admin account.

This project covers **Level 3, Task 1 (Full-Stack Application)** and **Level 3, Task 2 (WebSockets for Real-Time Communication)** of the Codveda Full-Stack Development internship.

---

## Task 1: Full-Stack Application (PERN)

### Features
- Landing page with a feature overview, pricing, FAQ and site search
- Sign up and log in, with passwords hashed using bcrypt
- JWT stored in an HTTP-only cookie
- Role-based access control: `admin` and `user`
- Dashboard with KPI cards, a 7-day trend chart, a stock-health donut, category bars and recent activity
- Products: search, filter, sort, pagination, add, edit, duplicate, delete and CSV export
- Categories with product counts, rename and delete
- Low stock page with restock action
- Reports: inventory value by category and top products, with CSV export
- Activity history (who changed what and when)
- Users page for admins: change roles and delete users
- Settings: profile, password change, light and dark theme

### Roles
| Action | Admin | User |
|---|---|---|
| View dashboard, products, categories, reports | Yes | Yes |
| Search, filter, export | Yes | Yes |
| Add, edit, delete products and categories | Yes | No |
| Manage users and roles | Yes | No |

The server checks the role on every request, so hiding a button is not the only protection.

---

## Task 2: Real-Time Communication (Socket.io)

- **Live notifications:** a bell with an unread counter. Notifications are saved per user, so they survive a page reload.
- **User-specific messages:** only the right person is notified. For example, when an admin changes your role, only you get a message and your menu updates immediately.
- **Team chat:** a bidirectional chat. The client sends a message and the server delivers it to everyone.
- **Presence:** shows who is online.
- **Live data refresh:** when an admin changes products, other users' dashboards and tables update without a reload.

### Events
| Event | Direction | Purpose |
|---|---|---|
| `chat:send` | client to server | Send a chat message (with an acknowledgement) |
| `chat:message` | server to everyone | New chat message |
| `notification` | server to one user | A notification for that user only |
| `inventory:changed` | server to everyone | Tells clients to refetch their data |
| `presence` | server to everyone | List of online users |
| `session:refresh` | server to one user | Reload the user's profile (for example after a role change) |

### How real-time updates are kept efficient
- Each user joins a private room (`user:<id>`), so notifications are not broadcast to everyone
- `inventory:changed` is a tiny signal. Clients wait 400 ms and refetch once, so many changes cause one request
- Notifications are sent only for new or deleted products and for low or out-of-stock items, not for every edit
- Chat is rate limited to 5 messages per 5 seconds and 500 characters per message
- Presence is broadcast only when a user first comes online or the last tab closes
- The socket connection is authenticated with the JWT cookie during the handshake

---

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express |
| Database | PostgreSQL with Sequelize ORM |
| Auth | bcryptjs, JSON Web Tokens, HTTP-only cookies |
| Real-time | Socket.io |
| Hosting | Render (app) and Neon (PostgreSQL) |

## Performance Optimization
- gzip compression of all responses
- Long-term caching for hashed static assets, `no-cache` for `index.html`
- Database indexes on product name and price, and a composite index on notifications
- Pagination, sorting and filtering in the product table
- `useMemo` for derived data and debounced real-time refetching
- One server serves both the API and the built React app

## Project Structure
```
task-1-fullstack-app/
  client/   React app (Vite)
  server/   Express API, Socket.io, Sequelize models
```

## API Overview
| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password` |
| Users (admin) | `GET /api/users`, `PUT /api/users/:id/role`, `DELETE /api/users/:id` |
| Categories | `GET /api/categories`, `POST`, `PUT /:id`, `DELETE /:id` (changes are admin only) |
| Products | `GET /api/products`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` (changes are admin only) |
| Activity | `GET /api/activity` |
| Notifications | `GET /api/notifications`, `PUT /api/notifications/read`, `DELETE /api/notifications` |
| Chat | `GET /api/chat` |

Status codes: `200`, `201`, `400` (validation), `401` (not logged in), `403` (not allowed), `404`, `500`.

## Run Locally
Requirements: Node.js and PostgreSQL.

1. Create a PostgreSQL database, for example `codveda_db`.
2. Server:
   ```
   cd server
   npm install
   ```
   Copy `.env.example` to `.env` and fill in your values, then:
   ```
   npm run dev
   ```
   Optional demo data: `node seed.js` (this replaces products, categories and activity).
3. Client (in a second terminal):
   ```
   cd client
   npm install
   npm run dev
   ```
4. Open http://localhost:5173

The Vite dev server proxies `/api` and `/socket.io` to the backend on port 5000.

### Environment variables (server)
See `server/.env.example`. Never commit your real `.env` file.

## Deployment
- **Database:** Neon (PostgreSQL)
- **App:** one Render web service. Root directory `level-3/task-1-fullstack-app`.
  - Build: `cd client && npm install --include=dev && npm run build && cd ../server && npm install`
  - Start: `cd server && npm start`
  - Environment variables: `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `NODE_ENV=production`, `NODE_VERSION`

## Screenshots
## Screenshots

### Public pages
![Landing page](screenshots/landing.jpeg)
![Login page](screenshots/login.jpeg)

### Admin
![Admin dashboard](screenshots/dashboard-admin.jpeg)
![Products with the three-dot menu](screenshots/products-admin.jpeg)
![Categories](screenshots/categories.jpeg)
![Low stock](screenshots/low-stock.jpeg)
![Reports](screenshots/reports.jpeg)

### Regular user (read-only)
![Products as a user](screenshots/products-user.jpeg)

### Real-time (Socket.io)
![Team chat](screenshots/team-chat.jpeg)