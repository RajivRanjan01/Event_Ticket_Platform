import { jwtDecode } from "jwt-decode";
import { useAuth } from "react-oidc-context";
import { destinations, type Role } from "@/domain/domain";
type Claims = {
  realm_access?: { roles: string[] };
  resource_access?: Record<string, { roles: string[] }>;
};
export function useRoles() {
  const auth = useAuth();
  const token = auth.isAuthenticated ? auth.user?.access_token : undefined;
  const roles: Role[] = [];
  if (token) {
    try {
      const data = jwtDecode<Claims>(token);
      const names = [
        ...(data.realm_access?.roles || []),
        ...(data.resource_access?.["ticket-api"]?.roles || []),
      ];
      for (const role of Object.keys(destinations) as Role[])
        if (names.includes(role)) roles.push(role);
    } catch {
      return { auth, roles, token: undefined };
    }
  }
  return { auth, roles, token };
}
