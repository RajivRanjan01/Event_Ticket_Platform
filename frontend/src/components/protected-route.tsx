import { useRoles } from "@/hooks/use-roles";
import { Link, useLocation } from "react-router";
import type { Role } from "@/domain/domain";
import type { ReactNode } from "react";
export default function ProtectedRoute({
  role,
  children,
}: {
  role?: Role;
  children: ReactNode;
}) {
  const { auth, roles, token } = useRoles();
  const { pathname } = useLocation();
  if (auth.isLoading) return <p>Checking your session…</p>;
  if (!token)
    return (
      <section className="panel narrow">
        <h1>Sign in to continue</h1>
        <p>Use your {role?.toLowerCase()} account to access this page.</p>
        <button onClick={() => auth.signinRedirect({ state: pathname })}>
          Sign in with Keycloak
        </button>
      </section>
    );
  if (!roles.length || (role && !roles.includes(role)))
    return (
      <section className="panel narrow">
        <h1>Access restricted</h1>
        <p>
          This page requires {role?.toLowerCase() || "a platform"} access. Sign
          out to switch accounts.
        </p>
        <Link to="/">Explore events</Link>
      </section>
    );
  return children;
}
