import { createRoot } from "react-dom/client";
import { AuthProvider } from "react-oidc-context";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router";
import { lazy, Suspense, useEffect } from "react";
import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "./index.css";
import Home from "./pages/attendee-landing-page";
import Details from "./pages/published-events-page";
import Purchase from "./pages/purchase-ticket-page";
import Tickets from "./pages/dashboard-list-tickets";
import Ticket from "./pages/dashboard-view-ticket-page";
import Events from "./pages/dashboard-list-events-page";
import Editor from "./pages/dashboard-manage-event-page";
import Organizers from "./pages/organizers-landing-page";
import Dashboard from "./pages/dashboard-page";
import Login from "./pages/login-page";
import Callback from "./pages/callback-page";
import Guard from "./components/protected-route";
import Nav from "./components/nav-bar";
import { useRoles } from "./hooks/use-roles";
const Staff = lazy(() => import("./pages/dashboard-validate-qr-page"));
export function App() {
  const { pathname } = useLocation();
  const { auth } = useRoles();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <Nav />
      <main key={pathname + auth.user?.profile.sub}>
        <Suspense fallback={<p>Loading…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/saved" element={<Home savedOnly />} />
            <Route path="/login" element={<Login />} />
            <Route path="/callback" element={<Callback />} />
            <Route path="/organizers" element={<Organizers />} />
            <Route path="/events/:id" element={<Details />} />
            <Route
              path="/events/:eventId/purchase/:ticketTypeId"
              element={
                <Guard role="ATTENDEE">
                  <Purchase />
                </Guard>
              }
            />
            <Route
              path="/dashboard"
              element={
                <Guard>
                  <Dashboard />
                </Guard>
              }
            />
            <Route
              path="/dashboard/events"
              element={
                <Guard role="ORGANIZER">
                  <Events />
                </Guard>
              }
            />
            {["create", "update/:id"].map((p) => (
              <Route
                key={p}
                path={"/dashboard/events/" + p}
                element={
                  <Guard role="ORGANIZER">
                    <Editor />
                  </Guard>
                }
              />
            ))}
            <Route
              path="/dashboard/tickets"
              element={
                <Guard role="ATTENDEE">
                  <Tickets />
                </Guard>
              }
            />
            <Route
              path="/dashboard/tickets/:id"
              element={
                <Guard role="ATTENDEE">
                  <Ticket />
                </Guard>
              }
            />
            <Route
              path="/dashboard/validate-qr"
              element={
                <Guard role="STAFF">
                  <Staff />
                </Guard>
              }
            />
            <Route
              path="*"
              element={<Link to="/">Page not found. Explore events →</Link>}
            />
          </Routes>
        </Suspense>
      </main>
      <footer>
        Encore <span>Live events & tickets</span>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <AuthProvider
    authority={
      import.meta.env.VITE_AUTHORITY ||
      "http://localhost:9090/realms/event-ticket-platform"
    }
    client_id="event-ticket-platform-app"
    response_type="code"
    scope="openid profile email"
    redirect_uri={location.origin + "/callback"}
    post_logout_redirect_uri={location.origin + "/"}
    automaticSilentRenew={true}
    onSigninCallback={() => history.replaceState({}, "", "/callback")}
  >
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </AuthProvider>,
);
