# NeedIt Frontend

Responsive React UI for the NeedIt neighbourhood borrowing marketplace. The interface currently uses sample listings and browser `localStorage`; it does not call the backend yet.

## Run locally

From the existing `frontend` directory:

```sh
npm install
npm run dev
```

Vite prints the local URL after startup (normally `http://localhost:5173`).

## Useful commands

```sh
npm run lint
npm run build
npm run preview
```

## Demo routes

- `/` Home
- `/explore` Search and filters
- `/items/:id` Item details and borrow request form
- `/dashboard`, `/my-items`, `/requests`, `/borrowed`
- `/profile`, `/reviews`, `/settings`
- `/login`, `/register`

Listings, favourites, and demo borrow requests are stored locally in the browser so interactions remain visible after refresh. Authentication, API calls, and persistent image uploads are not connected; uploaded photos are previewed for the current browser session.
