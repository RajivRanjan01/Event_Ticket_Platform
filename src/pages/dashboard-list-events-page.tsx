import { Link } from "react-router";
import { useRoles } from "@/hooks/use-roles";
import { useData } from "@/lib/api";
import { type Show, when } from "@/domain/domain";
import State from "@/components/state";
import { Plus, ChevronRight } from "lucide-react";
export default function Events() {
  const { token } = useRoles();
  const state = useData<Show[]>("events", token, true);
  if (!state.data) return <State {...state} />;
  return (
    <>
      <small>ORGANIZER</small>
      <div className="between">
        <h1>My events</h1>
        <Link className="btn" to="/dashboard/events/create">
          <Plus />
          New event
        </Link>
      </div>
      {!state.data.length && <p>Create a draft to start selling tickets.</p>}
      {state.data
        .sort((a, b) => a.start.localeCompare(b.start))
        .map((e) => (
          <Link
            key={e.id}
            to={"/dashboard/events/update/" + e.id}
            className="panel between"
          >
            <div>
              <small>{e.status}</small>
              <h3>{e.name}</h3>
              <p>
                {when(e.start)} · {e.venue}
              </p>
            </div>
            <div className="row">
              {e.ticketTypes.reduce((n, t) => n + t.capacity - t.remaining, 0)}{" "}
              sold <ChevronRight />
            </div>
          </Link>
        ))}
    </>
  );
}
