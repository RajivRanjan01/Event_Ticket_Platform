import { Link, useParams } from "react-router";
import { useData } from "@/lib/api";
import { type Show, when, money, sales } from "@/domain/domain";
import State from "@/components/state";
import Artwork from "@/components/random-event-image";
import { useRoles } from "@/hooks/use-roles";
export default function Details() {
  const { id } = useParams();
  const { token, roles, auth } = useRoles();
  const state = useData<Show>("published-events/" + id);
  const e = state.data;
  if (!e) return <State {...state} />;
  const closed = sales(e);
  return (
    <>
      <Link to="/">← Discover</Link>
      <div className="split">
        <section>
          <div className="cover">
            <Artwork name={e.name} />
          </div>
          <h1>{e.name}</h1>
          <h3>{e.venue}</h3>
          <p>
            {when(e.start)} — {when(e.endDate)}
          </p>
        </section>
        <section className="panel">
          <small>ADMISSION</small>
          <h2>Choose a ticket</h2>
          {closed && <p>{closed}</p>}
          {!e.ticketTypes.length && <p>Tickets coming soon</p>}
          {e.ticketTypes.map((t) => {
            const path = "/events/" + id + "/purchase/" + t.id;
            return (
              <div className="between line" key={t.id}>
                <div>
                  <h3>{t.name}</h3>
                  <p>
                    {money(t.price)} · {t.remaining} left
                  </p>
                </div>
                {closed || !t.remaining ? (
                  <strong>{!t.remaining ? "Sold out" : "Unavailable"}</strong>
                ) : token ? (
                  <Link className="btn" to={path}>
                    Select
                  </Link>
                ) : (
                  <button onClick={() => auth.signinRedirect({ state: path })}>
                    Sign in to book
                  </button>
                )}
              </div>
            );
          })}
          {token && !roles.includes("ATTENDEE") && (
            <p>Sign in with an attendee account to book tickets.</p>
          )}
        </section>
      </div>
    </>
  );
}
