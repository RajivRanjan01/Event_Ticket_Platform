<div align="center">

# Encore · Event Ticket Platform

**Publish an event. Sell the last seat once. Admit each ticket once.**

![React 19](https://img.shields.io/badge/React-19-087EA4?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square)
![Java 24](https://img.shields.io/badge/Java-24-ED8B00?style=flat-square)
![Spring Boot 3.5.5](https://img.shields.io/badge/Spring_Boot-3.5.5-478623?style=flat-square)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-336791?style=flat-square)
![Keycloak 26](https://img.shields.io/badge/Keycloak-26-345168?style=flat-square)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-0969DA?style=flat-square)

[Quick start](#quick-start) · [Architecture](#architecture) · [Booking guarantees](#booking-guarantees) · [API reference](#api-reference) · [Tests](#tests)

</div>

Encore connects a [React storefront](frontend/) to a [Spring Boot API](src/main/java/com/devTiro/Ticket/). Organizers publish events and set capacity, attendees book tickets and receive QR passes, and venue staff check guests in once.

![Encore desktop storefront showing the featured event, search, filters and event cards](frontend/docs/desktop.png)

<details>
<summary><strong>View the mobile storefront, organizer workspace and staff check-in</strong></summary>

| Mobile discovery | Organizer workspace |
| --- | --- |
| <img src="frontend/docs/mobile.png" width="240" alt="Mobile event discovery"> | [![Ticket capacity, pricing and sales](frontend/docs/organizer.png)](frontend/docs/organizer.png) |

![Staff check-in with camera scanning and manual entry](frontend/docs/staff.png)

</details>

The most important behavior is visible in the [concurrency tests](src/test/java/com/devTiro/Ticket/TicketApplicationTests.java). Eight buyers compete for two seats. Two receive tickets, six receive `409 Conflict`, and remaining inventory is zero.

## Quick start

Install **Git**, **Docker with Compose v2**, and **Node.js 22 with npm**. Docker builds the Java service and runs PostgreSQL and Keycloak. Vite runs the React app on your machine. A local JDK is optional unless you run Maven yourself.

### 1. Start the API and its dependencies

```bash
git clone https://github.com/RajivRanjan01/Event_Ticket_Platform.git
cd Event_Ticket_Platform
docker compose -p encore up --build -d
docker compose -p encore ps
```

Follow the first startup with `docker compose -p encore logs -f app keycloak`. Wait for [API health](http://localhost:18080/actuator/health) to report `UP` and [Keycloak discovery](http://localhost:9090/realms/event-ticket-platform/.well-known/openid-configuration) to return JSON. Press Ctrl+C to stop following logs.

### 2. Start the storefront

From the repository root, run these commands. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

```bash
cd frontend
npm ci --legacy-peer-deps
npm run demo
npm run dev
```

The optional [demo script](frontend/demo.mjs) creates nine bookable events on the default local ports. It skips seeding if the demo organizer already has events. Run it before the API smoke test if you want the sample catalog.

### 3. Try all three roles

Open **[Encore at localhost:5173](http://localhost:5173)** and select **Sign in**. Use the hostname `localhost` to match the Keycloak redirect. All three demo accounts use **`Demo-local-123`**. Sign out between roles or use separate browser profiles.

1. **`organizer`** — Open **My events**, create a draft, add a ticket type and publish it.
2. **`attendee`** — Find the event, select a ticket and confirm. Open **My tickets** to view the QR pass and ticket ID.
3. **`staff`** — Scan the QR code or paste the ticket ID into manual entry. Try the same ticket again to see duplicate admission rejected.

The demo issues a ticket without collecting payment. Camera access requires permission and either localhost or HTTPS.

| Local service | What to open |
| --- | --- |
| React storefront | [Browse and book events](http://localhost:5173) |
| Swagger UI | [Explore the API](http://localhost:18080/swagger-ui/index.html) |
| Public catalog | [Browse published events](http://localhost:18080/api/v1/published-events) |
| Spring Boot Actuator | [Check application and database health](http://localhost:18080/actuator/health) |
| Keycloak | [Inspect issuer metadata](http://localhost:9090/realms/event-ticket-platform/.well-known/openid-configuration) |
| OpenAPI | [Download the API description](http://localhost:18080/v3/api-docs) |

### Optional API smoke test

In a second PowerShell terminal at the repository root, run the [smoke test](scripts/smoke.ps1) against the running stack.

```powershell
.\scripts\smoke.ps1
```

It signs in with all three roles, publishes a one-seat event, retries the purchase, scans the ticket, checks that a second scan fails, verifies the sales totals and cancels the event. Each run leaves a cancelled event and its ticket in the local database. The public catalog hides cancelled events.

### Sign in through Swagger

The [demo realm](keycloak/realm.json) includes these local accounts. All three use **`Demo-local-123`**.

| Username | Role | Access |
| --- | --- | --- |
| `organizer` | ORGANIZER | Own events, pricing and sales |
| `attendee` | ATTENDEE | Purchase and retrieve own tickets |
| `staff` | STAFF | Check in tickets across events |

Run this in PowerShell, changing the username to switch roles. Paste the resulting access token into **Swagger UI → Authorize** without the Bearer prefix.

```powershell
$auth = 'http://localhost:9090/realms/event-ticket-platform'
$token = Invoke-RestMethod -Method Post -Uri "$auth/protocol/openid-connect/token" -Body @{
    client_id = 'ticket-api'
    grant_type = 'password'
    username = 'organizer'
    password = 'Demo-local-123'
}
$token.access_token
```

> [!WARNING]
> These credentials, password grants and Keycloak development mode are for local use only. Keep tokens and ticket codes private.

## Architecture

```mermaid
flowchart LR
    C[React + TypeScript] -->|Authorization code with PKCE| K[Keycloak]
    K -->|Access token| C
    C -->|HTTP + Bearer JWT| S
    subgraph API[Spring Boot]
        S[Spring Security] --> R[REST controllers]
        R --> T[TicketService]
        T --> J[Spring Data JPA]
    end
    S -->|Signing keys| K
    J -->|Transactions| P[(PostgreSQL)]
    F[Flyway] -->|Schema migrations| P
```

[Spring Security](src/main/java/com/devTiro/Ticket/config/SecurityConfig.java) validates the JWT signature, issuer and `ticket-api` audience. Authorities come from realm roles and roles for this client. The JWT subject identifies the organizer or purchaser. The service checks ownership before returning private data or changing an event.

[Flyway](src/main/resources/db/migration/V1__tickets.sql) creates three tables. Each event has ticket types, and each ticket belongs to one type. The ticket stores its purchase price, so later price edits preserve historical gross sales.

## Booking guarantees

```mermaid
sequenceDiagram
    participant A as Attendee
    participant S as TicketService
    participant DB as PostgreSQL
    A->>S: POST /tickets + Idempotency-Key
    S->>DB: Lock event row for writing
    S->>DB: Find ticket by buyer and key
    alt Same type already booked
        S-->>A: Existing ticket
    else Key reused for another type
        S-->>A: 409 Conflict
    else Sales closed or capacity exhausted
        S-->>A: 409 Conflict
    else Seat available
        S->>DB: Increment sold and insert ticket
        DB-->>S: Commit and release lock
        S-->>A: 201 Created with private code
    end
```

| Risk | How the backend handles it |
| --- | --- |
| Two people buy the last seat | A [pessimistic write lock](src/main/java/com/devTiro/Ticket/repositories/EventRepository.java) serializes operations on that event. A database constraint bounds sold units between zero and capacity. |
| A response is lost | Retry with the same buyer, key and type to retrieve the existing ticket, even after sellout. A unique buyer/key constraint covers simultaneous requests across events. |
| An organizer edits a price during checkout | Booking and edits use the same event lock. The ticket records the price at purchase. |
| Two staff members scan the same code | [Admission](src/main/java/com/devTiro/Ticket/controller/TicketService.java) checks the ticket under the event lock, records the staff ID and UTC timestamp, and changes PURCHASED to USED. The second scan returns 409. |
| An organizer cancels an event | The catalog excludes it. Existing tickets display CANCELLED and admission fails. Gross remains the historical value of issued tickets. |

**Trade-off** — Different events can proceed independently. Within one event, bookings, edits and check-ins share a lock. This simplifies cancellation and inventory consistency but limits throughput for a very popular event.

## API reference

Base URL is `http://localhost:18080/api/v1`. Send JSON. Lists support zero-based `page` and `size` up to 100. Use UTC date-times without offsets.

| Access | Method | Path | Operation |
| --- | --- | --- | --- |
| Public | GET | `/published-events?q=concert` | Search published names and see available types |
| Public | GET | `/published-events/{id}` | Event details, prices and remaining inventory |
| Organizer | GET | `/events` | List own events |
| Organizer | POST | `/events` | Create a draft |
| Organizer | GET | `/events/{id}` | Load an owned event and its ticket types for editing |
| Organizer | PUT | `/events/{id}` | Replace event details |
| Organizer | POST | `/events/{id}/publish` | Publish a draft |
| Organizer | POST | `/events/{id}/cancel` | Cancel permanently |
| Organizer | POST | `/events/{id}/ticket-types` | Add a ticket type |
| Organizer | PUT | `/events/{id}/ticket-types/{typeId}` | Change price or capacity |
| Organizer | GET | `/events/{id}/stats` | View units sold and gross |
| Attendee | POST | `/tickets` | Book one ticket |
| Attendee | GET | `/tickets` | List own purchases |
| Attendee | GET | `/tickets/{id}` | Retrieve own ticket and code |
| Staff | POST | `/check-ins` | Admit by ID or code |

<details>
<summary><strong>Walk through a booking with example request bodies</strong></summary>

1. As the organizer, create a draft with `POST /events`. Choose a future start. Optional `salesStart` and `salesEnd` narrow the sales window.

```json
{
  "name": "Summer concert",
  "venue": "Main Hall",
  "start": "2030-07-01T18:00:00",
  "endDate": "2030-07-01T21:00:00"
}
```

2. Use the returned event ID in `POST /events/{id}/ticket-types`. Save the returned type ID, then call `POST /events/{id}/publish` with no body.

```json
{"name": "Balcony", "price": 25.00, "capacity": 100}
```

3. As the attendee, send `POST /tickets` with an `Idempotency-Key` header. Use a UUID per purchase and reuse it only for retries. The key accepts 1–128 printable ASCII characters without spaces. Replace the example UUID with the type ID.

```json
{"ticketTypeId": "2d90b04e-3b83-44aa-b5a2-d4d902e3437b"}
```

4. The response includes a private UUID in `code`. A client can encode this value directly as a QR image. As staff, send the returned code to `POST /check-ins`, or supply `ticketId` instead. Send exactly one field.

```json
{"code": "f305b584-d6ee-4557-bb3e-4cbc4759ef68"}
```

Successful admission returns `204 No Content`. Reusing the ticket returns `409 Conflict`.

</details>

### Troubleshooting requests

Send a `Correlation-ID` header or use the ID generated by the server. Find the matching log entry with `docker compose logs app`. Invalid input returns 400, missing or invalid credentials return 401, and insufficient permissions return 403. A missing ticket or another attendee’s private ticket returns 404.

Example sold-out response

```json
{
  "timestamp": "2030-06-12T10:45:00Z",
  "status": 409,
  "error": "Conflict",
  "message": "Sold out",
  "path": "/api/v1/tickets",
  "fieldErrors": {},
  "correlationId": "booking-42"
}
```

## Tests

### Frontend

With dependencies installed, run from `frontend/`. The [Playwright tests](frontend/encore.spec.ts) require Google Chrome, the running stack and available demo tickets. They create bookings, check in guests and publish and cancel a test event. Use a disposable local database.

```bash
npm run lint
npm run build
npm run test:e2e
```

### Backend

Use JDK 24. The Maven wrapper runs the tests without Docker. H2 runs in PostgreSQL compatibility mode with Flyway migrations.

```powershell
.\mvnw.cmd clean test
```

On macOS or Linux, run `sh mvnw clean test`.

| Suite | Coverage |
| --- | --- |
| [Service tests](src/test/java/com/devTiro/Ticket/controller/TicketServiceTest.java) | Ownership, last seat, repeat admission |
| [Spring Boot and MockMvc](src/test/java/com/devTiro/Ticket/TicketApplicationTests.java) | Authentication, roles, validation, OpenAPI, event visibility, cancellation, retries and concurrent requests |
| [Live smoke test](scripts/smoke.ps1) | Real Keycloak tokens, PostgreSQL transactions and the complete HTTP booking flow |

## Configuration

Copy [.env.example](.env.example) to `.env` before starting Compose to customize the defaults. Host ports bind to the loopback interface.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_PORT` | `18080` | API and Swagger |
| `AUTH_PORT` | `9090` | Keycloak and public token issuer |
| `DB_PORT` | `5433` | PostgreSQL host port |
| `POSTGRES_PASSWORD` | `local-demo` | Initial password for the tickets database user |

Use `localhost` for login. The API checks the public issuer URL while retrieving signing keys through the internal Docker network. If ports change, pass the corresponding URLs to the smoke script through `-Api` and `-Auth`.

For a local Java process, start only the dependencies and export custom database and authentication settings in your shell. Maven does not read Compose’s .env file.

```powershell
docker compose -p encore up -d postgres keycloak
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--server.port=18080"
```

To stop the stack, press Ctrl+C in the Vite terminal, then run `docker compose -p encore down` at the repository root. PostgreSQL data remains in a named volume. If you already run this project under a different Compose name, reuse that name consistently to keep your existing volume and avoid port conflicts.

For custom ports, set `VITE_API_ORIGIN` and `VITE_AUTHORITY` in `frontend/.env.local` to the matching API origin and full realm URL. Restart Vite. See [frontend configuration](frontend/README.md#configuration) for currency, proxy and deployment settings.

### Encore browser client

The realm includes a separate public client named `event-ticket-platform-app`. The React frontend uses authorization code with PKCE S256, the callback `http://localhost:5173/callback` and the API audience `ticket-api`. Browser login requires the updated realm import. The three demo users have stable subject IDs so fresh imports keep the same ownership references.

## Deployment boundaries

- Start with a fresh database. Back up and migrate any tutorial data before adopting the Flyway schema.
- The backend tracks gross in one currency. React renders the private QR code locally. Payment collection and refunds are outside the demo.
- Before public deployment, replace demo identities and secrets, use persistent Keycloak over HTTPS with authorization code and PKCE, restrict CORS, and select supported runtime and dependency versions.
