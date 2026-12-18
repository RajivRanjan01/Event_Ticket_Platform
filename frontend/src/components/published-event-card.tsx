import { Link } from "react-router";
import { Heart, MapPin } from "lucide-react";
import { type Show, money, date, category } from "@/domain/domain";
import Artwork from "./random-event-image";
export default function Card({
  event: e,
  saved,
  toggle,
}: {
  event: Show;
  saved: boolean;
  toggle: () => void;
}) {
  const d = date(e.start);
  const available = e.ticketTypes.filter((t) => t.remaining);
  return (
    <article className="card">
      <Link to={"/events/" + e.id}>
        <div className="cover">
          <Artwork name={e.name} />
          <div className="stamp">
            {d.toLocaleString("en", { month: "short" })}
            <b>{d.getDate()}</b>
          </div>
        </div>
        <div className="cardbody">
          <small>
            {category(e.name)} ·{" "}
            {d.toLocaleTimeString("en-IN", {
              hour: "numeric",
              minute: "2-digit",
            })}
          </small>
          <h3>{e.name}</h3>
          <p className="meta">
            <MapPin />
            {e.venue}
          </p>
          <strong>
            {available.length
              ? (available.length > 1 ? "From " : "") +
                money(Math.min(...available.map((t) => t.price)))
              : e.ticketTypes.length
                ? "Sold out"
                : "Tickets coming soon"}
          </strong>
        </div>
      </Link>
      <button
        className="save"
        aria-label={"Save " + e.name}
        aria-pressed={saved}
        onClick={toggle}
      >
        <Heart fill={saved ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
