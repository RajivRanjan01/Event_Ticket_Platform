import { Navigate } from "react-router";
import { useRoles } from "@/hooks/use-roles";
import Login from "./login-page";
export default function Callback() {
  const { auth, token } = useRoles();
  if (auth.isLoading) return <p>Finishing sign-in…</p>;
  if (!token) return <Login />;
  const path = auth.user?.state;
  return (
    <Navigate
      replace
      to={
        typeof path === "string" && /^\/(events|dashboard)\//.test(path)
          ? path
          : "/dashboard"
      }
    />
  );
}
