import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { register } from "../../../features/auth/authSlice";
import type { AppDispatch, RootState } from "../../../store";

import { Card } from "primereact/card";
import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { FileUpload } from "primereact/fileupload";

function RegisterPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState("");
  const [username, setUsername] = useState("");
  const [birth, setBirth] = useState<any>(null);
  const [password, setPassword] = useState("");
  const [profilePicture, setProfilePicture] = useState<File | null>(null);

  const [validationError, setValidationError] = useState<string | null>(null);

  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const { loading, error } = useSelector(
    (state: RootState) => state.auth
  );

  const genderOptions = [
    { label: "Férfi", value: "male" },
    { label: "Nő", value: "female" },
  ];

  const validate = () => {
    if (!firstName || !lastName || !email || !gender || !username || !birth || !password) {
      return "Minden mezőt ki kell tölteni!";
    }

    if (username.length < 3) {
      return "A felhasználónév legalább 3 karakter legyen!";
    }

    if (password.length < 8) {
      return "A jelszó legalább 8 karakter hosszú legyen!";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return "Érvénytelen email cím!";
    }

    return null;
  };

  const handleSubmit = async () => {
    const errorMsg = validate();
    if (errorMsg) {
      setValidationError(errorMsg);
      return;
    }

    setValidationError(null);

    const resultAction = await dispatch(
      register({
        firstName,
        lastName,
        email,
        gender,
        username,
        password,
        birth: birth.toISOString().split('T')[0],
        profilePicture,
      })
    )

    if (register.fulfilled.match(resultAction)) {
      navigate("/auth/login")
      return
    }

    setValidationError(
      (resultAction.payload as string | undefined) || "Regisztráció sikertelen"
    )
  };

  return (
    <div className="flex justify-content-center align-items-center min-h-screen">
      <Card title="Regisztráció" className="w-30rem shadow-4">

        <div className="grid formgrid p-fluid gap-2">

          <div className="field col-6">
            <InputText
              placeholder="Keresztnév"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>

          <div className="field col-6">
            <InputText
              placeholder="Vezetéknév"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>

          <div className="field col-12">
            <InputText
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field col-12">
            <InputText
              placeholder="Felhasználónév"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="field col-12">
            <Dropdown
              value={gender}
              options={genderOptions}
              onChange={(e) => setGender(e.value)}
              placeholder="Nem kiválasztása"
            />
          </div>

          <div className="field col-12">
            <Calendar
              value={birth}
              onChange={(e) => setBirth(e.value)}
              placeholder="Születési dátum"
              dateFormat="yy-mm-dd"
              showIcon
            />
          </div>

          <div className="field col-12">
            <Password
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Jelszó"
              toggleMask
            />
          </div>

          <div className="field col-12">
            <FileUpload
              mode="basic"
              accept="image/*"
              maxFileSize={1000000}
              chooseLabel="Profilkép kiválasztása"
              onSelect={(e) => setProfilePicture(e.files[0])}
            />
          </div>

          <Button
            label="Regisztráció"
            icon="pi pi-user-plus"
            onClick={handleSubmit}
            loading={loading}
            className="w-full mt-2"
          />

          {validationError && (
            <small className="text-red-500">{validationError}</small>
          )}

          {error && (
            <small className="text-red-500">{error}</small>
          )}

          <Button
            label="Van már fiókod? Bejelentkezés"
            className="p-button-text mt-2"
            onClick={() => navigate("/auth/login")}
          />

        </div>
      </Card>
    </div>
  );
}

export default RegisterPage;