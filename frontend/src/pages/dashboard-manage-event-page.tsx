import { Link, useNavigate, useParams } from "react-router";
import { useState, type FormEvent } from "react";
import { useRoles } from "@/hooks/use-roles";
import { request, useData } from "@/lib/api";
import { date, money, type Show, type Tier } from "@/domain/domain";
import State from "@/components/state";
function local(value?: string | null) {
  if (!value) return "";
  const d = date(value);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function Stats({ id }: { id: string }) {
  const { token } = useRoles();
  const stats = useData<{ sold: number; gross: number }>(
    "events/" + id + "/stats",
    token,
  );
  if (!stats.data) return <State {...stats} />;
  return (
    <div className="between line">
      <strong>{stats.data.sold} sold</strong>
      <strong>Gross · {money(stats.data.gross)}</strong>
      <button className="light" onClick={stats.reload}>
        Refresh
      </button>
    </div>
  );
}
function Editor({ event: e, reload }: { event?: Show; reload?: () => void }) {
  const { token } = useRoles();
  const navigate = useNavigate();
  const [busy, set] = useState(false);
  const [message, notify] = useState("");
  const [error, fail] = useState("");
  const disabled = busy || e?.status === "CANCELLED";
  async function save(path: string, method: string, body?: unknown) {
    set(true);
    fail("");
    notify("");
    try {
      const result = await request<Show | Tier>(path, token, method, body);
      if (!e)
        navigate("/dashboard/events/update/" + result.id, { replace: true });
      else {
        notify("Changes saved");
        reload?.();
      }
    } catch (err) {
      fail((err as Error).message);
    } finally {
      set(false);
    }
  }
  function details(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fields = new FormData(ev.currentTarget);
    const utc = (name: string) =>
      fields.get(name)
        ? new Date(String(fields.get(name))).toISOString().slice(0, 19)
        : null;
    save(e ? "events/" + e.id : "events", e ? "PUT" : "POST", {
      name: fields.get("name"),
      venue: fields.get("venue"),
      start: utc("start"),
      endDate: utc("endDate"),
      salesStart: utc("salesStart"),
      salesEnd: utc("salesEnd"),
    });
  }
  function tier(t?: Tier) {
    return (
      <form
        key={t?.id || "new"}
        className="line"
        onSubmit={(ev) => {
          ev.preventDefault();
          const data = new FormData(ev.currentTarget);
          save(
            "events/" + e?.id + "/ticket-types" + (t ? "/" + t.id : ""),
            t ? "PUT" : "POST",
            {
              name: data.get("name"),
              price: Number(data.get("price")),
              capacity: Number(data.get("capacity")),
            },
          );
        }}
      >
        <label>
          Ticket name
          <input
            required
            name="name"
            maxLength={255}
            defaultValue={t?.name}
            placeholder="General admission"
          />
        </label>
        <div className="pair">
          <label>
            Price
            <input
              required
              type="number"
              name="price"
              min={0}
              step=".01"
              defaultValue={t?.price}
            />
          </label>
          <label>
            Capacity
            <input
              required
              type="number"
              name="capacity"
              min={t ? t.capacity - t.remaining : 0}
              defaultValue={t?.capacity}
            />
          </label>
        </div>
        {t && <p>{t.remaining} remaining</p>}
        <button disabled={disabled} className="light">
          {t ? "Update type" : "Add ticket type"}
        </button>
      </form>
    );
  }
  return (
    <>
      <Link to="/dashboard/events">← My events</Link>
      <div className="between">
        <h1>{e?.name || "New event"}</h1>
        <small>{e?.status || "DRAFT"}</small>
      </div>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <div className="split">
        <section className="panel">
          <h2>Event details</h2>
          <p>
            Enter dates in your local time zone. Sales must end by the event
            start.
          </p>
          <form onSubmit={details}>
            <fieldset disabled={disabled}>
              <label>
                Event name
                <input
                  name="name"
                  maxLength={255}
                  required
                  defaultValue={e?.name}
                />
              </label>
              <label>
                Venue
                <input
                  name="venue"
                  maxLength={255}
                  required
                  defaultValue={e?.venue}
                />
              </label>
              <div className="pair">
                <label>
                  Starts
                  <input
                    type="datetime-local"
                    name="start"
                    required
                    defaultValue={local(e?.start)}
                  />
                </label>
                <label>
                  Ends
                  <input
                    type="datetime-local"
                    name="endDate"
                    required
                    defaultValue={local(e?.endDate)}
                  />
                </label>
              </div>
              <div className="pair">
                <label>
                  Sales open (optional)
                  <input
                    type="datetime-local"
                    name="salesStart"
                    defaultValue={local(e?.salesStart)}
                  />
                </label>
                <label>
                  Sales close (optional)
                  <input
                    type="datetime-local"
                    name="salesEnd"
                    defaultValue={local(e?.salesEnd)}
                  />
                </label>
              </div>
              <button>{e ? "Save details" : "Create draft"}</button>
            </fieldset>
          </form>
          {e && e.status !== "CANCELLED" && (
            <div className="row line">
              {e.status === "DRAFT" && (
                <button
                  disabled={busy || !e.ticketTypes.length}
                  onClick={() => save("events/" + e.id + "/publish", "POST")}
                >
                  Publish event
                </button>
              )}
              <button
                className="light danger"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Permanently cancel this event and invalidate its tickets?",
                    )
                  )
                    save("events/" + e.id + "/cancel", "POST");
                }}
              >
                Cancel event
              </button>
            </div>
          )}
        </section>
        <section className="panel">
          <h2>Tickets & sales</h2>
          {e ? (
            <>
              <Stats id={e.id} />
              {e.ticketTypes.map(tier)}
              {e.status !== "CANCELLED" && (
                <>
                  <h3>Add a ticket type</h3>
                  {tier()}
                </>
              )}
            </>
          ) : (
            <p>Save your draft first, then add ticket types and publish.</p>
          )}
        </section>
      </div>
    </>
  );
}
function Existing({ id }: { id: string }) {
  const { token } = useRoles();
  const state = useData<Show>("events/" + id, token);
  return state.data ? (
    <Editor event={state.data} reload={state.reload} />
  ) : (
    <State {...state} />
  );
}
export default function Manage() {
  const { id } = useParams();
  return id ? <Existing id={id} /> : <Editor />;
}
