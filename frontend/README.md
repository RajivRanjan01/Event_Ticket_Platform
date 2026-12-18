# Encore · Event Ticket Platform

React 19, TypeScript and Vite storefront for the Spring Boot ticket service. Browse public events, book admission, display a QR ticket or run the door from a phone. The organizer workspace manages dates, ticket inventory, prices and gross sales.

![Encore storefront](docs/desktop.png)

[Mobile preview](docs/mobile.png)

## Run locally

Use Node 22, Docker Compose and the companion **updated** Ticket checkout beside Frontend. The browser requires the event-ticket-platform-app client in the local realm export and the enhanced event and ticket DTOs.

```powershell
cd D:\TIcket\Ticket
docker compose -p encore up --build -d
docker compose -p encore logs -f app keycloak
```

Wait for both services to start, then interrupt log following with Ctrl+C. For an existing development container that imported an older realm, recreate just the disposable Keycloak service with `docker compose -p encore up -d --force-recreate keycloak`. This discards any changes stored only inside that development container.

```powershell
cd D:\TIcket\Frontend
npm.cmd ci --legacy-peer-deps
npm.cmd run demo
npm.cmd run dev
```

Open [Encore](http://localhost:5173). Use localhost to match the registered redirect URI. The optional demo command creates nine sample events using the local organizer account and skips seeding if that account already has events. It requires the default ports. Stop Vite with Ctrl+C and the backend with `docker compose -p encore down` from Ticket.

## Sign in

All local demo accounts use `Demo-local-123`. Select **Sign in** and enter credentials on Keycloak. Use **Sign out** to change account.

| Username | Workspace | Example |
| --- | --- | --- |
| organizer | My events | Create a draft, add ticket types, publish, adjust capacity or cancel |
| attendee | My tickets | Select a ticket, confirm the booking and open its QR pass |
| staff | Guest check-in | Scan a QR code or paste a ticket ID or QR payload |

The browser uses OpenID Connect Authorization Code with PKCE S256. Keycloak issues tokens for the ticket-api audience. The UI reads realm and client roles for navigation. Spring Security enforces permissions and ownership. An interrupted checkout retains its idempotency key in session storage. QR payloads are rendered locally. Camera access requires permission and localhost or HTTPS.

## Configuration

Optional Vite settings go in .env.local. Restart Vite after changing them.

| Variable | Default |
| --- | --- |
| VITE_API_ORIGIN | http://127.0.0.1:18080 |
| VITE_AUTHORITY | http://localhost:9090/realms/event-ticket-platform |
| VITE_CURRENCY | INR |

Vite proxies /api to Spring Boot. A deployed SPA needs the equivalent reverse proxy, history fallback and its own approved origins, callback and logout URLs. Keep credentials out of Vite variables. Replace development identities and use HTTPS before public deployment.

Events use local display times and UTC API timestamps. Category and cover selection use event-name keywords because the API has no media or category field. Saved events stay on the current browser. The API issues reservations without collecting payments.

## Verify

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run test:e2e
```

The Playwright suite uses installed Google Chrome, the running local stack, demo credentials and available sample tickets. Run it only on disposable demo data. It creates bookings, checks guests in and creates and cancels a test event. Desktop and mobile screenshots appear under test-results.

The original frontend license is retained in [LICENSE](LICENSE).
