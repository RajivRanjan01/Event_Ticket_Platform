# Event Ticket Platform

A Java 24 and Spring Boot 3.5.5 REST API for publishing events, selling limited inventory and admitting ticket holders.

```mermaid
flowchart LR
    Client -->|Login| Keycloak
    Client -->|Bearer JWT| API[Spring Boot]
    API -->|Signing keys| Keycloak
    API -->|JPA and Flyway| PostgreSQL
```

## Start locally

Install Docker with Compose v2. Run from the directory containing pom.xml.

```sh
docker compose up --build -d
docker compose ps
docker compose logs -f app keycloak
```

Wait for realm import and application startup. Open [Swagger UI](http://localhost:18080/swagger-ui/index.html), [OpenAPI JSON](http://localhost:18080/v3/api-docs) or [health](http://localhost:18080/actuator/health). Health includes database connectivity. Keycloak must also be ready for login.

Copy .env.example to .env to override host ports or the database password before initial startup. Defaults are API 18080, Keycloak 9090 and PostgreSQL 5433. Use localhost for login so the issuer matches. The API fetches signing keys over the Compose network. Run `docker compose down` to stop services. The named database volume persists.

| Username | Password | Realm role |
| --- | --- | --- |
| organizer | Demo-local-123 | ORGANIZER |
| attendee | Demo-local-123 | ATTENDEE |
| staff | Demo-local-123 | STAFF |

Get a local demo token in PowerShell. Paste the access token alone into **Authorize** in Swagger UI. Change username to switch roles.

```powershell
$token = Invoke-RestMethod -Method Post -Uri http://localhost:9090/realms/event-ticket-platform/protocol/openid-connect/token -Body @{
    grant_type='password'
    client_id='ticket-api'
    username='organizer'
    password='Demo-local-123'
}
$token.access_token
```

## API

All paths below start with `/api/v1`. Lists use zero-based page and size parameters. Send JSON. Dates are UTC local date-times without offsets.

| Access | Method and path | Result |
| --- | --- | --- |
| Public | GET /published-events?q=concert | Published names containing the query, including prices and remaining seats |
| Public | GET /published-events/{id} | Published details with ticket types |
| Organizer | GET or POST /events | Own events or create a draft |
| Organizer | PUT /events/{id} | Replace event details |
| Organizer | POST /events/{id}/publish or /events/{id}/cancel | Publish draft or permanently cancel |
| Organizer | POST /events/{id}/ticket-types | Add a price and capacity |
| Organizer | PUT /events/{id}/ticket-types/{typeId} | Edit type, reducing capacity to sold count closes sales |
| Organizer | GET /events/{id}/stats | Units sold and gross at purchase prices |
| Attendee | POST /tickets | Book one ticket with Idempotency-Key |
| Attendee | GET /tickets or /tickets/{id} | Own tickets with validation codes |
| Staff | POST /check-ins | Admit once by ticketId or code, returns 204 |

Example draft and ticket type, sent as separate requests

```json
{"name":"Summer concert","venue":"Main Hall","start":"2030-07-01T18:00:00","endDate":"2030-07-01T21:00:00"}
```
```json
{"name":"General","price":25.00,"capacity":100}
```

After publishing, send `{"ticketTypeId":"<type UUID>"}` with a fresh printable ASCII Idempotency-Key of 1–128 characters without spaces. Encode the returned code as the raw QR payload in the client. Staff sends `{"code":"<scanned UUID>"}` or `{"ticketId":"<ticket UUID>"}`. Treat both as private. Staff authorization is platform-wide.

## Consistency and failure handling

- Spring Security validates issuer, audience ticket-api and signature. Realm and ticket-api client roles grant access. UUID subjects identify owners without duplicating user profiles.
- A PostgreSQL row lock on the event serializes booking, price changes, cancellation and check-in within one event. Independent events can proceed concurrently. This favors consistency over throughput for hot events. A database check enforces the inventory bound.
- Retries by the same buyer for the same type return the existing ticket even after sellout. A unique buyer/key constraint protects concurrent cross-event reuse. Conflicting requests roll back and return 409. Use a new key for another purchase.
- Optional salesStart and salesEnd restrict sales until event start. Prices are decimals in a single deployment currency. Gross counts issued tickets, including cancelled events. No payment processing or refunds are connected.
- Cancellation invalidates tickets through event state. Successful check-in records the staff subject and UTC time. Repeated or inactive admissions return 409. Unknown codes return 404.
- Responses carry Correlation-ID. API errors include timestamp, status, error, message, path, fieldErrors and correlationId. Use that ID to find the request in logs.

## Verify

With JDK 24, run `./mvnw test` on Unix (or `sh mvnw test` if the executable bit is absent). On Windows use the commands below. The suite uses H2 in PostgreSQL mode with Flyway, MockMvc and isolated JWT principals. The smoke script uses the running Compose stack and real demo credentials. Each successful run leaves one cancelled event and its ticket for inspection.

```powershell
.\mvnw.cmd clean test
.\scripts\smoke.ps1
```

For local Java development run `docker compose up -d postgres keycloak` then `./mvnw spring-boot:run "-Dspring-boot.run.arguments=--server.port=18080"`. Export any custom DB_PORT, AUTH_PORT and POSTGRES_PASSWORD into the shell as Maven does not load .env.

## Deployment boundaries

Use a fresh database. V1 replaces the tutorial schema and stores ownership, validation and check-in data directly on the relevant rows. Back up and explicitly migrate existing records before switching an old database. Keycloak uses development mode and imports demo identities on a fresh container. For production use a maintained JDK and patched dependencies, persistent Keycloak with HTTPS, private secrets, authorization code with PKCE instead of demo password grants, and environment-specific issuer, signing key URL and CORS origins.
