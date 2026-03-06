import { Navigate } from "react-router-dom";

interface AuthGuardProps {
  children: React.ReactNode;
}

function AuthGuard({ children }: AuthGuardProps) {
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/register" />;
  }

  return <>{children}</>;
}

export default AuthGuard;