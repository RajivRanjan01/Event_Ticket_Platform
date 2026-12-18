import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { type Show, type Pass, money, when } from "@/domain/domain";
import { useRoles } from "@/hooks/use-roles";
import { request, useData } from "@/lib/api";
import State from "@/components/state";
export default function Purchase() {
  const { eventId, ticketTypeId } = useParams();
  const { token, auth } = useRoles();
  const navigate = useNavigate();
  const [busy, set] = useState(false);
  const [error, show] = useState("");
  const state = useData<Show>("published-events/" + eventId);
  const e = state.data;
  if (!e) return <State {...state} />;
  const tier = e.ticketTypes.find((t) => t.id === ticketTypeId);
  if (!tier) return <p>Unknown ticket type.</p>;
  async function book() {
    set(true);
    try {
      const storage = "booking:" + auth.user?.profile.sub + ":" + ticketTypeId;
      const key = sessionStorage.getItem(storage) || crypto.randomUUID();
      sessionStorage.setItem(storage, key);
      const ticket = await request<Pass>(
        "tickets",
        token,
        "POST",
        { ticketTypeId },
        key,
      );
      sessionStorage.removeItem(storage);
      navigate("/dashboard/tickets/" + ticket.id, { replace: true });
    } catch (err) {
      show((err as Error).message);
      set(false);
    }
  }
  return (
    <section className="panel narrow">
      <small>CHECKOUT</small>
      <h1>Confirm booking</h1>
      <h3>{e.name}</h3>
      <p>
        {when(e.start)} · {e.venue}
      </p>
      <div className="between line">
        <span>1 × {tier.name}</span>
        <strong>{money(tier.price)}</strong>
      </div>
      <p>
        This reservation issues a ticket immediately. No payment will be taken.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button disabled={busy} onClick={book}>
          {busy ? "Booking…" : "Confirm ticket"}
        </button>
        <Link to={"/events/" + eventId}>Go back</Link>
      </div>
    </section>
  );
}
