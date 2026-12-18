import { Navigate } from "react-router";
import { destinations } from "@/domain/domain";
import { useRoles } from "@/hooks/use-roles";
export default function Dashboard() {
  const { roles } = useRoles();
  return <Navigate replace to={destinations[roles[0]] || "/"} />;
}
