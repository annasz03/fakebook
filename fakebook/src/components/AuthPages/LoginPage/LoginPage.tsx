import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { login } from "../../../features/auth/authSlice";
import type { AppDispatch, RootState } from "../../../store";

import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
import { Card } from "primereact/card";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const { loading, error } = useSelector(
    (state: RootState) => state.auth
  );

  const handleSubmit = async () => {
    const resultAction = await dispatch(login({ email, password }));

    if (login.fulfilled.match(resultAction)) {
      navigate("/feed");
    } else {
      setEmail("");
      setPassword("");
    }
  };

  return (
    <div className="flex justify-content-center align-items-center min-h-screen">
      <Card title="Bejelentkezés" className="w-25rem shadow-4">
        
        <div className="flex flex-column gap-3">
          
          <span className="p-float-label">
            <InputText
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full"
            />
            <label htmlFor="email">Email vagy felhasználónév</label>
          </span>

          <span className="p-float-label">
            <Password
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              toggleMask
              feedback={false}
              className="w-full"
            />
            <label htmlFor="password">Jelszó</label>
          </span>

          <Button
            label="Bejelentkezés"
            icon="pi pi-sign-in"
            onClick={handleSubmit}
            loading={loading}
            className="w-full"
          />

          {error && <small className="text-red-500">{error}</small>}

          <Button
            label="Regisztráció"
            icon="pi pi-user-plus"
            className="p-button-outlined w-full"
            onClick={() => navigate("/auth/register")}
          />

          <p className="text-center cursor-pointer text-sm">
            Elfelejtett jelszó
          </p>

        </div>
      </Card>
    </div>
  );
}

export default LoginPage;