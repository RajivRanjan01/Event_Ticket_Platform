import { useRoles } from "@/hooks/use-roles";
import { Navigate } from "react-router";
import { ArrowUpRight } from "lucide-react";
export default function Login() {
  const { auth, token } = useRoles();
  if (token) return <Navigate to="/dashboard" replace />;
  return (
    <section className="panel narrow">
      <small>ENCORE ACCOUNT</small>
      <h1>Welcome back</h1>
      <p>Sign in to access your tickets, manage events or check in guests.</p>
      {auth.error && (
        <p role="alert">
          Sign-in failed. Check that Keycloak is running and try again.
        </p>
      )}
      <button disabled={auth.isLoading} onClick={() => auth.signinRedirect()}>
        Continue with Keycloak <ArrowUpRight />
      </button>
    </section>
  );
}
