import { useRef, useState } from "react";
import { Scanner } from "@yudiel/react-qr-scanner";
import { ScanLine, CheckCircle2 } from "lucide-react";
import { request } from "@/lib/api";
import { useRoles } from "@/hooks/use-roles";
export default function CheckIn() {
  const { token } = useRoles();
  const lock = useRef(false);
  const [camera, enable] = useState(false);
  const [message, notify] = useState("");
  const [busy, set] = useState(false);
  async function scan(value: string, type = "code") {
    if (lock.current) return;
    lock.current = true;
    enable(false);
    set(true);
    try {
      if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value.trim()))
        throw Error("Enter a valid UUID.");
      await request("check-ins", token, "POST", { [type]: value.trim() });
      notify("Admitted");
    } catch (err) {
      notify((err as Error).message);
    } finally {
      set(false);
    }
  }
  return (
    <section className="panel narrow">
      <small>STAFF</small>
      <h1>Guest check-in</h1>
      {message ? (
        <div role="status">
          {message === "Admitted" ? (
            <h2>
              <CheckCircle2 /> Guest admitted
            </h2>
          ) : (
            <p role="alert">{message}</p>
          )}
          <button
            onClick={() => {
              lock.current = false;
              notify("");
            }}
          >
            Check next ticket
          </button>
        </div>
      ) : busy ? (
        <p>Checking ticket…</p>
      ) : camera ? (
        <>
          <Scanner
            formats={["qr_code"]}
            onScan={(items) => {
              if (items[0]) scan(items[0].rawValue);
            }}
            onError={() => {
              enable(false);
              notify(
                "Camera unavailable. Check permissions or enter a ticket ID.",
              );
            }}
          />
          <button className="light" onClick={() => enable(false)}>
            Stop camera
          </button>
        </>
      ) : (
        <>
          <p>Scanning a valid QR code checks the guest in immediately.</p>
          <button onClick={() => enable(true)}>
            <ScanLine />
            Scan QR code
          </button>
          <form
            className="line"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              scan(String(data.get("value")), String(data.get("type")));
            }}
          >
            <label>
              Manual entry
              <select name="type">
                <option value="ticketId">Ticket ID</option>
                <option value="code">QR payload</option>
              </select>
            </label>
            <label>
              Ticket ID or code
              <input
                required
                autoComplete="off"
                name="value"
                placeholder="Paste UUID"
              />
            </label>
            <button>Check in guest</button>
          </form>
        </>
      )}
    </section>
  );
}
