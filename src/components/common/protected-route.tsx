import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth, UserRole, roleDefaultPath } from "./contextapi";

interface Props {
  allowedRoles: UserRole[];
  children: ReactNode;
}

const ProtectedRoute = ({ allowedRoles, children }: Props) => {
  const { user } = useAuth();
  const base = import.meta.env.BASE_URL;

  if (!user) {
    return <Navigate to={`${base}firebase/login`} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={roleDefaultPath(user.role, base)} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
