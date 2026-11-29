# Calculator Frontend

A calculator built with React and TypeScript. Use the on-screen controls or keyboard to add, subtract, multiply, and divide. Calculations are performed by the [Go calculator API](https://github.com/JohhanPC/calculator-backend).

## Run with Docker Compose

You need Git and Docker with Docker Compose. Clone both repositories into the same parent directory:

```sh
git clone https://github.com/JohhanPC/calculator-backend.git
git clone https://github.com/JohhanPC/calculator-frontend.git
```

```text
workspace/
├── calculator-backend/
└── calculator-frontend/
```

From the parent directory, enter `calculator-backend` and start both services:

```sh
cd calculator-backend
docker compose up --build --wait
```

- [Calculator](http://127.0.0.1:3000/)
- [Swagger UI](http://127.0.0.1:3000/docs/)

To stop both services, run `docker compose down` from `calculator-backend`. The [backend README](https://github.com/JohhanPC/calculator-backend#run-with-docker-compose) explains the Compose and API configuration.

## Local development

Use Node.js 24 and npm. Start the API on port 8080 using the [backend instructions](https://github.com/JohhanPC/calculator-backend#run-the-backend-locally). From `calculator-frontend`, run the following commands:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually [http://localhost:5173/](http://localhost:5173/). Vite proxies API requests to `http://127.0.0.1:8080` by default. Set `CALCULATOR_API_PROXY` to use a different target.

## API usage

For example, the frontend sends `POST /api/v1/operations/add` with `{"operands":[12,3,2]}` and displays `17` from the response. The [backend README](https://github.com/JohhanPC/calculator-backend#api-usage) includes successful and failed requests you can try.

## Frontend behavior

- React handles input, keyboard interaction, and display. The input model formats numbers, and the HTTP client manages requests, cancellation, and errors. The Go API performs the arithmetic.
- Mathematical errors preserve the expression. The display shows an error state, and a notice below the calculator explains the issue. Users can retry transient failures.
- The client uses relative API paths, so the same frontend works with the Vite development proxy and the Nginx proxy in Docker.

## Design decisions

- **Layered backend.** An application layer and an HTTP transport layer keep arithmetic rules separate from API request and response handling.
- **Component-based frontend.** React components handle the interface. Input handling and the HTTP client live in separate modules to make the code easier to maintain and test.
- **One endpoint per operation.** Each operation has its own route to make it easy to find and test. All four routes share validation and error handling.
- **2 to 100 operands per request.** Multiple operands let callers chain the same operation in one request. The upper limit bounds the work per request. Subtraction and division run from left to right. Calculations use `float64` and are subject to floating-point rounding.
- **OpenAPI and Swagger UI.** OpenAPI describes the API contract, and Swagger UI lets users explore and try the operations in a browser.
- **Separate repositories.** The frontend and backend have their own dependencies and commands. Docker Compose runs them together, with Nginx forwarding API requests over the internal Docker network so the frontend and API share one port.

## Build and test

From `calculator-frontend`, after running `npm ci`:

```sh
npm run build
npm test -- --run --coverage
```

**28 tests passed.** The coverage configuration requires 80% in each metric.

| Metric | Coverage |
| --- | ---: |
| Lines | 96.72% |
| Statements | 96.72% |
| Branches | 90.09% |
| Functions | 89.47% |

With Compose running, install Chromium and run the contract and browser tests:

```sh
npx playwright install chromium
npm run test:e2e
```

The tests target `http://127.0.0.1:3000` by default. Set `E2E_BASE_URL` if you use a different port.
