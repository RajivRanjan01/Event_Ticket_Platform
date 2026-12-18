import { QRCodeSVG } from "qrcode.react";
import { Link, useParams } from "react-router";
import { useRoles } from "@/hooks/use-roles";
import { type Pass, when, money } from "@/domain/domain";
import { useData } from "@/lib/api";
import State from "@/components/state";
export default function Ticket() {
  const { id } = useParams();
  const { token } = useRoles();
  const state = useData<Pass>("tickets/" + id, token);
  const t = state.data;
  if (!t) return <State {...state} />;
  return (
    <section className="panel narrow pass">
      <Link to="/dashboard/tickets">← My tickets</Link>
      <h1>{t.eventName}</h1>
      <small>{t.status}</small>
      <p>
        {when(t.start)}
        <br />
        {t.venue}
      </p>
      <strong>
        {t.typeName} · {money(t.price)}
      </strong>
      <div className="line">
        {t.status === "PURCHASED" ? (
          <>
            <QRCodeSVG
              value={t.code}
              size={210}
              marginSize={4}
              title="Admission QR code"
            />
            <p>Show this code at the entrance. Keep it private.</p>
          </>
        ) : (
          <p>This ticket is no longer valid for entry.</p>
        )}
        <p>
          Ticket ID
          <br />
          <code>{t.id}</code>
        </p>
        <button className="light" onClick={state.reload}>
          Refresh status
        </button>
      </div>
    </section>
  );
}
