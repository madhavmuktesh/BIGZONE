import { startTransition } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export const useAuthSuccess = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  return (user) => {
    const target = sessionStorage.getItem("redirectAfterLogin") || "/";
    sessionStorage.removeItem("redirectAfterLogin");
    sessionStorage.removeItem("authNotice");
    startTransition(() => {
      login(user);
      navigate(target, { replace: true });
    });
  };
};
