![Rusty Krabs Burger Bar, with Finn at the counter and the submarine diner on the reef](docs/assets/rusty-krabs.svg)

<h1 align="center">Rusty Krabs</h1>

<p align="center">
  An underwater burger bar with a menu for guests and a cash register for staff.<br>
  Can’t decide? Spin the wheel. The cashier will be thrilled.
</p>

<p align="center">
  <a href="https://rusty-krabs.onrender.com/">Demo Site  </a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#rest-api">REST API</a> ·
  <a href="#request-examples">Examples</a>
</p>

## A look inside

<table>
  <tr>
    <td width="50%"><a href="docs/assets/dive.jpg"><img src="docs/assets/dive.jpg" alt="Diving past jellyfish and a school of fish on the way to the diner"></a><br><strong>The dive</strong></td>
    <td width="50%"><a href="docs/assets/menu.jpg"><img src="docs/assets/menu.jpg" alt="Menu board with six burgers, availability and prices in tenge"></a><br><strong>Guest menu</strong></td>
  </tr>
  <tr>
    <td><a href="docs/assets/manage.jpg"><img src="docs/assets/manage.jpg" alt="Staff register with stock counts and controls to add, edit and delete burgers"></a><br><strong>Staff register</strong></td>
    <td><a href="docs/assets/wheel.jpg"><img src="docs/assets/wheel.jpg" alt="Finn’s Lucky Wheel after a spin lands on Volcano Chick"></a><br><strong>Finn’s Lucky Wheel</strong></td>
  </tr>
</table>

## Features

<img align="right" src="client/assets/classic.webp" width="118" alt="Rusty Classic">

- **Dive in.** Replay or skip the descent. The intro respects reduced motion preferences.
- **Browse the menu.** Check prices in Kazakhstani tenge (₸), ingredients and availability.
- **Narrow the choice.** Search names and descriptions, filter by category or hide sold-out items.
- **Spin the wheel.** Choose **Surprise me!** for an available burger that matches your filters.
- **Run the counter.** Use **Manage menu** to add, edit or delete burgers and track availability.
- **Find the Easter eggs.** Try the night shift, pop bubbles or knock on a porthole.
- **Use the REST API.** Read and update the same menu the browser uses.

## Technology

| Layer | Tools |
| --- | --- |
| Browser | HTML, CSS, JavaScript ES modules and the Fetch API |
| Illustration and motion | SVG, WebP, CSS animations, Web Animations API and WebGL water lighting |
| Server | Node.js and Express 5 with ES modules |
| Storage | An in-memory JavaScript array with six initial burgers |

## Architecture

The browser renders the view in this MVC application. Express serves the static files and handles API requests in the same process.

```mermaid
flowchart LR
    view["Browser (fetch)"] --> app["Express"]
    app --> router["Burger router"]
    router --> controller["Controller"]
    controller <--> model["In-memory model"]
    controller --> view
    classDef sea fill:#075664,color:#ffffff,stroke:#25acaf
    classDef sand fill:#fff2c8,color:#382412,stroke:#d69228
    class view,model sand
    class app,router,controller sea
```

1. [`app.js`](server/src/app.js) starts the request logger, parses JSON and serves files from [`client/`](client/). It mounts the burger router at `/api/burgers`.
2. The [router](server/src/routes/burgerRoutes.js) maps methods and paths to controller functions. On `/:id` routes, [`validateID`](server/src/middleware/validateID.js) converts the ID with `Number()` and checks for a positive safe integer.
3. The [controller](server/src/controllers/burgerController.js) validates input, calls the [model](server/src/models/burgerModel.js) and sends the HTTP response back to the browser. The model owns the array and performs searches and writes.
4. Unmatched requests reach the JSON [404 handler](server/src/middleware/notFound.js). The [error handler](server/src/middleware/errorHandler.js) is registered last and keeps stack traces out of responses. On completion, the [logger](server/src/middleware/logger.js) prints the method, URL, status and elapsed milliseconds.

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

## Testing

After `npm ci`, run the suite from `server/`.

```bash
npm test
```

All **33 tests passed** on Node.js 26.13.0. The suite uses only Node's built-in `node:test`, `node:assert/strict` and `fetch`.

- [Model](server/tests/model.test.js) (10) covers search, ID allocation and menu changes.
- [REST API](server/tests/api.test.js) (16) checks all five routes, validation, response bodies and static serving.
- [Middleware](server/tests/middleware.test.js) (7) checks logging, ID validation and error handling.

The HTTP tests start their own server on a free loopback port and close it when done. Each test runs against an isolated menu, so the menu in a running app stays unchanged.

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

### Add a burger

```bash
curl -X POST http://localhost:3000/api/burgers \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Harbor Burger",
    "description": "Beef with cheddar and house sauce",
    "price": 2590,
    "category": "Beef",
    "available": true,
    "image": "assets/classic.webp"
  }'
```

The first addition to a fresh menu returns `201 Created` with the new ID.

```json
{
  "name": "Harbor Burger",
  "description": "Beef with cheddar and house sauce",
  "price": 2590,
  "category": "Beef",
  "available": true,
  "image": "assets/classic.webp",
  "id": 7
}
```

### Update and remove the new burger

Use the ID from the POST response in both commands. This example marks burger 7 as sold out, then removes it.

```bash
curl -X PUT http://localhost:3000/api/burgers/7 \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Harbor Burger",
    "description": "Beef with cheddar and house sauce",
    "price": 2590,
    "category": "Beef",
    "available": false,
    "image": "assets/classic.webp"
  }'
```

PUT returns `200 OK` with the updated burger. DELETE returns `204 No Content` with an empty body.

```bash
curl -i -X DELETE http://localhost:3000/api/burgers/7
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

## Contributors

| Contributor | GitHub | Contributions |
| --- | --- | --- |
| Oleksandr Kolpakov | [@TOOleksandr-0101](https://github.com/TOOleksandr-0101) | Guest menu, staff register, animations, Express setup, logging, ID checks and error handling |
| Marx Verstappen | [@Masterok556](https://github.com/Masterok556) | Burger model, search, CRUD controllers, input validation, routing and REST documentation |
