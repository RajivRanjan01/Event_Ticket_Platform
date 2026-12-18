import { Link } from "react-router";
export default function Organizers() {
  return (
    <section className="hero">
      <div className="art pulse" />
      <div className="heroText">
        <small>FOR ORGANIZERS</small>
        <h1>Host your event</h1>
        <p>Set ticket prices, publish your event and track sales.</p>
        <Link className="btn white" to="/dashboard/events">
          Organizer dashboard →
        </Link>
      </div>
    </section>
  );
}
