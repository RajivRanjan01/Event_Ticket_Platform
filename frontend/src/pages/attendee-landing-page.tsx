import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  MapPin,
  ArrowRight,
  SlidersHorizontal,
  LayoutGrid,
  Music2,
  Mic,
  Utensils,
  Laptop,
  Star,
} from "lucide-react";
import { useData } from "@/lib/api";
import { type Show, when, category, date } from "@/domain/domain";
import Card from "@/components/published-event-card";
import Artwork from "@/components/random-event-image";
import State from "@/components/state";
import { SimplePagination } from "@/components/simple-pagination";
const filters = [
  ["All events", LayoutGrid],
  ["Music", Music2],
  ["Tech", Laptop],
  ["Comedy", Mic],
  ["Food", Utensils],
] as const;
function Featured({ shows }: { shows: Show[] }) {
  const [position, go] = useState(0);
  const index = position % shows.length;
  const e = shows[index];
  return (
    <section className="hero" aria-label="Featured events">
      <Artwork name={e.name} />
      <div className="heroText">
        <small>
          <Star fill="currentColor" /> Featured event
        </small>
        <h1>{e.name}</h1>
        <div className="facts">
          <span>
            <CalendarDays />
            {when(e.start)}
          </span>
          <span>
            <MapPin />
            {e.venue}
          </span>
        </div>
        <Link className="btn white" to={"/events/" + e.id}>
          Get tickets <ArrowRight />
        </Link>
      </div>
      {shows.length > 1 && (
        <>
          <div className="dots">
            {shows.map((s, i) => (
              <button
                key={s.id}
                aria-label={"Show " + s.name}
                aria-pressed={index === i}
                onClick={() => go(i)}
              />
            ))}
          </div>
          <div className="arrows">
            <button
              aria-label="Previous event"
              onClick={() => go((index + shows.length - 1) % shows.length)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next event"
              onClick={() => go((index + 1) % shows.length)}
            >
              <ChevronRight />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
export default function Home({ savedOnly = false }: { savedOnly?: boolean }) {
  const state = useData<Show[]>("published-events", undefined, true);
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const filter = params.get("type") || "All events";
  const sort = params.get("sort") || "Recommended";
  const page = Math.max(0, Number(params.get("page")) || 0);
  function change(k: string, v: string) {
    const p = new URLSearchParams(params);
    p.delete("page");
    p.set(k, v);
    setParams(p);
  }
  const [saved, save] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem("encore:saved") || "[]"),
  );
  function toggle(id: string) {
    const updated = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    localStorage.setItem("encore:saved", JSON.stringify(updated));
    save(updated);
  }
  if (!state.data) return <State {...state} />;
  const events = state.data
    .filter((e) => date(e.endDate).getTime() > Date.now())
    .sort((a, b) => a.start.localeCompare(b.start));
  const showHero = !savedOnly && !query && events.length > 0;
  const featured = events.slice(0, 4);
  const matches = events.filter(
    (e) =>
      (!savedOnly || saved.includes(e.id)) &&
      (filter === "All events" || filter === category(e.name)) &&
      (e.name + " " + e.venue).toLowerCase().includes(query.toLowerCase()),
  );
  if (sort === "Lowest price") {
    const price = (e: Show) =>
      Math.min(...e.ticketTypes.filter((t) => t.remaining).map((t) => t.price));
    matches.sort((a, b) => price(a) - price(b));
  }
  if (sort === "Latest") matches.reverse();
  if (
    sort === "Recommended" &&
    showHero &&
    matches.length > 4 &&
    matches[0] === featured[0]
  )
    matches.push(matches.shift()!);
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(matches.length / 8) - 1),
  );
  return (
    <>
      {showHero && <Featured shows={featured} />}
      <div className="between section">
        <h2>
          {savedOnly
            ? "Saved events"
            : query
              ? "Results for “" + query + "”"
              : "Explore events"}
        </h2>
        <label className="sort">
          <SlidersHorizontal />
          <select
            aria-label="Sort events"
            value={sort}
            onChange={(e) => change("sort", e.target.value)}
          >
            <option>Recommended</option>
            <option>Soonest</option>
            <option>Latest</option>
            <option>Lowest price</option>
          </select>
        </label>
      </div>
      <div className="chips">
        {filters.map(([name, Icon]) => (
          <button
            className="light"
            aria-pressed={filter === name}
            key={name}
            onClick={() => change("type", name)}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      <div className="grid">
        {matches.slice(current * 8, current * 8 + 8).map((e) => (
          <Card
            key={e.id}
            event={e}
            saved={saved.includes(e.id)}
            toggle={() => toggle(e.id)}
          />
        ))}
      </div>
      {!matches.length && (
        <div className="empty">
          <h2>
            {savedOnly
              ? "No saved events here"
              : events.length
                ? "No matching events"
                : "No upcoming events"}
          </h2>
          <p>
            {savedOnly
              ? "Tap the heart on an event to keep it on this device."
              : events.length
                ? "Try a different search or category."
                : "Published events will appear here."}
          </p>
          <Link to={events.length ? "/" : "/organizers"}>
            {events.length ? "Explore all events" : "Host an event"} →
          </Link>
        </div>
      )}
      <SimplePagination
        page={current}
        count={Math.ceil(matches.length / 8)}
        onChange={(n) => {
          change("page", String(n));
          window.scrollTo(0, 0);
        }}
      />
    </>
  );
}
