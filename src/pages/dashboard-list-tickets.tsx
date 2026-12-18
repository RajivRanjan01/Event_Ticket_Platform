import { Link } from "react-router";
import { useRoles } from "@/hooks/use-roles";
import { type Pass, when } from "@/domain/domain";
import { useData } from "@/lib/api";
import State from "@/components/state";
import { ChevronRight } from "lucide-react";
export default function Tickets() {
  const { token } = useRoles();
  const state = useData<Pass[]>("tickets", token, true);
  if (!state.data) return <State {...state} />;
  return (
    <>
      <small>ATTENDEE</small>
      <h1>My tickets</h1>
      {!state.data.length && (
        <div className="empty">
          <p>Your booked tickets will appear here.</p>
          <Link className="btn" to="/">
            Find events
          </Link>
        </div>
      )}
      {state.data
        .sort((a, b) => a.start.localeCompare(b.start))
        .map((t) => (
          <Link
            key={t.id}
            className="between panel"
            to={"/dashboard/tickets/" + t.id}
          >
            <div>
              <small>{t.status}</small>
              <h3>{t.eventName}</h3>
              <p>
                {when(t.start)} · {t.typeName}
              </p>
            </div>
            <ChevronRight />
          </Link>
        ))}
    </>
  );
}
