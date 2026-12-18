import { LoaderCircle } from "lucide-react";
export default function State({
  error,
  reload,
}: {
  error?: string;
  reload: () => void;
}) {
  return (
    <div className="empty" role="status">
      {error ? (
        <>
          <p>{error}</p>
          <button onClick={reload}>Try again</button>
        </>
      ) : (
        <LoaderCircle className="spin" aria-label="Loading" />
      )}
    </div>
  );
}
