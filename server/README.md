# Rusty Krabs

Guests browse the burger menu and staff can add, edit or remove burgers.

Team: [Oleksandr Kolpakov](https://github.com/TOOleksandr-0101) and [Tole](https://github.com/Masterok556).

[Live demo](https://rusty-krabs.onrender.com/) · [Menu API](https://rusty-krabs.onrender.com/api/burgers)

On Render, [sign in as staff](https://rusty-krabs.onrender.com/staff) before using **Manage menu**. Local development requires no password.

## Quick start


Install **Node.js 18 or newer** and **npm**. For development, use a Node.js release that supports `--watch`.

```bash
git clone https://github.com/TOOleksandr-0101/rusty-krabs.git
cd rusty-krabs/server
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). In development, Node restarts the server when a watched file changes. To run without file watching, use `npm start` from `server/` instead.

Set `PORT` to override the default port of `3000`. For example, run `PORT=4000 npm start` in a POSIX shell.

**Every restart restores the six original burgers.** This includes restarts triggered by `node --watch`.


Run `npm test` from the server directory to test the API, model and middleware.

## REST API

Base URL: `http://localhost:3000/api/burgers`

| Method | Path | Request body | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/api/burgers` | None | `200` array | `400` invalid search |
| GET | `/api/burgers/:id` | None | `200` burger | `400` invalid ID, `404` missing burger |
| POST | `/api/burgers` | Full burger | `201` created burger | `400` invalid body |
| PUT | `/api/burgers/:id` | Full burger | `200` updated burger | `400` invalid ID or body, `404` missing burger |
| DELETE | `/api/burgers/:id` | None | `204` empty body | `400` invalid ID, `404` missing burger |

### Search

Pass a single `search` string to the list endpoint, for example `GET /api/burgers?search=classic`. The model trims whitespace and searches both names and descriptions, ignoring case. A blank search returns the whole menu. No matches yield `[]`. Repeating `search` returns `400`.

Category and availability filters run in the browser.

### Burger fields

Send all six fields as `application/json` for both POST and PUT. PUT replaces the entire burger.

| Field | Accepted value |
| --- | --- |
| `name`, `description`, `category`, `image` | Non-empty strings. The server trims surrounding whitespace. |
| `price` | A finite number greater than or equal to zero, in tenge. |
| `available` | A JSON boolean, either `true` or `false`. |

The server assigns `id` on creation and uses the URL ID for updates. It ignores any ID in the request body. For images, the browser accepts a local path such as `assets/classic.webp` or an HTTPS URL.

### Errors

Errors use a JSON object with a `message` field. Malformed JSON returns `400`, an unknown route returns `404`, and unexpected server errors return `500`.

| Request | Status | Response |
| --- | --- | --- |
| `GET /api/burgers/0` | `400` | `{"message":"Invalid ID"}` |
| `POST /api/burgers` with `{}` | `400` | `{"message":"Missing required field: name"}` |
| `GET /api/burgers/99` on the initial menu | `404` | `{"message":"Burger not found"}` |
| `GET /missing` | `404` | `{"message":"Not Found"}` |

## Request examples

Run these commands in a second terminal while the server is running on port 3000.

### Read the menu

```bash
curl http://localhost:3000/api/burgers
curl http://localhost:3000/api/burgers/1
curl "http://localhost:3000/api/burgers?search=classic"
```

The last request returns one match on the initial menu (`200 OK`).

```json
[
  {
    "id": 1,
    "name": "Rusty Classic",
    "description": "Double beef, melted cheddar, pickles, tomato and our house sauce on a sesame bun.",
    "price": 2490,
    "category": "Beef",
    "available": true,
    "image": "assets/classic.webp"
  }
]
```


## Project structure

```text
rusty-krabs/
├── client/
│   ├── index.html         Guest menu and staff register
│   ├── app.js             Browser state, rendering and form actions
│   ├── api.js             Fetch requests to the burger API
│   └── assets/            Illustrations, fonts and audio
├── docs/assets/           README banner and screenshots
├── server/
│   ├── tests/             Model, HTTP and middleware tests
│   ├── package.json       Scripts and dependencies
│   ├── package-lock.json  Locked dependency versions for npm ci
│   └── src/
│       ├── app.js         Express app and middleware registration
│       ├── server.js      Port selection and HTTP listener
│       ├── routes/        HTTP methods, paths and ID checks
│       ├── controllers/   Request validation and HTTP responses
│       ├── models/        In-memory data and CRUD operations
│       └── middleware/    Logging, ID validation and error handling
└── README.md
```

