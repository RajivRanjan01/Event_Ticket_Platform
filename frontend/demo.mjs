// Only targets the local development realm and local API.
const api = "http://localhost:18080/api/v1/";
const auth = await fetch(
  "http://localhost:9090/realms/event-ticket-platform/protocol/openid-connect/token",
  {
    method: "POST",
    body: new URLSearchParams({
      client_id: "ticket-api",
      grant_type: "password",
      username: "organizer",
      password: "Demo-local-123",
    }),
  },
);
if (!auth.ok) throw Error("Demo sign-in unavailable");
const { access_token } = await auth.json();
async function call(path, body) {
  const response = await fetch(api + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw Error(await response.text());
  return response.json();
}
const shows = [
  ["Pulse Festival", "Palace Grounds, Bengaluru", 1499],
  ["Indie Nights Live", "The Piano Man, Delhi", 799],
  ["Future Tech Summit", "BIEC, Bengaluru", 1199],
  ["The Comedy Room", "The Habitat, Mumbai", 499],
  ["Twilight Food Market", "Eco Park, Kolkata", 250],
  ["Acoustic Sessions", "Hard Rock Cafe, Pune", 699],
  ["Design Conference", "HITEX, Hyderabad", 0],
  ["Laugh Out Loud", "Canvas Club, Mumbai", 599],
  ["Street Food Carnival", "Cubbon Park, Bengaluru", 199],
];
const existing = await call("events?size=100");
if (existing.totalElements) {
  console.log("Skipped seeding because this organizer has events.");
  process.exit(0);
}
for (const [i, [name, venue, price]] of shows.entries()) {
  const start = new Date();
  start.setUTCDate(start.getUTCDate() + 7 + i * 3);
  start.setUTCHours(13, 30, 0, 0);
  const event = await call("events", {
    name,
    venue,
    start: start.toISOString().slice(0, 19),
    endDate: new Date(+start + 10800000).toISOString().slice(0, 19),
  });
  const path = "events/" + event.id;
  await call(path + "/ticket-types", {
    name: "General admission",
    price,
    capacity: 150,
  });
  if (price)
    await call(path + "/ticket-types", {
      name: "Premium",
      price: price + 500,
      capacity: 40,
    });
  await call(path + "/publish", {});
  console.log(name);
}
