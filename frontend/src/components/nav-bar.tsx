import { Link, NavLink, useNavigate, useSearchParams } from "react-router";
import {
  Heart,
  Search,
  LogOut,
  AudioLines,
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { useRoles } from "@/hooks/use-roles";
import { destinations } from "@/domain/domain";
export default function Nav() {
  const { auth, token, roles } = useRoles();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [open, toggle] = useState(false);
  const [error, setError] = useState(false);
  return (
    <header>
      <div className="top">
        <Link className="brand" to="/" onClick={() => toggle(false)}>
          <AudioLines />
          Encore
        </Link>
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            toggle(false);
            const q = String(new FormData(e.currentTarget).get("q")).trim();
            navigate(q ? "/?q=" + encodeURIComponent(q) : "/");
          }}
        >
          <Search />
          <input
            type="search"
            key={params.get("q")}
            defaultValue={params.get("q") || ""}
            name="q"
            placeholder="Search events or venues"
            aria-label="Search events or venues"
          />
        </form>
        <nav className={open ? "open" : ""} onClick={() => toggle(false)}>
          <NavLink to="/">Discover</NavLink>
          <NavLink to="/saved">
            <Heart /> Saved
          </NavLink>
          {!token && <NavLink to="/organizers">For organizers</NavLink>}
          {roles.map((r) => (
            <NavLink key={r} to={destinations[r]}>
              {r === "ATTENDEE"
                ? "My tickets"
                : r === "STAFF"
                  ? "Check-in"
                  : "My events"}
            </NavLink>
          ))}
        </nav>
        {token ? (
          <button
            className="light"
            title={"Sign out · " + auth.user?.profile.preferred_username}
            onClick={() =>
              auth.signoutRedirect().catch(() => auth.removeUser())
            }
          >
            <LogOut />
            Sign out
          </button>
        ) : (
          <button
            disabled={auth.isLoading}
            onClick={() => {
              setError(false);
              auth.signinRedirect().catch(() => setError(true));
            }}
          >
            Sign in <ArrowUpRight />
          </button>
        )}
        <button
          className="mobile light"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {error && <p role="alert">Could not reach Keycloak. Please try again.</p>}
    </header>
  );
}
