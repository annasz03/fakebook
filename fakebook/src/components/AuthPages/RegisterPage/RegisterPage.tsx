import { useState } from "react";
import RegisterForm from "./RegisterForm";
import SubmitButton from "./SubmitButton";
import { useNavigate } from "react-router-dom";

function RegisterPage() {

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState("");
  const [username, setUsername] = useState("");
  const [birth, setBirth] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async () => {
    const response = await fetch("http://localhost:8080/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                firstName: firstName,
                lastName: lastName,
                email: email,
                gender: gender,
                username: username,
                birth: birth,
                password: password
            })
        });

        if (response.ok) {
                navigate("/feed");
            } else {
                alert("Hibás regisztráció");
            }

        setFirstName("");
        setLastName("");
        setEmail("");
        setGender("");
        setUsername("");
        setBirth("");
        setPassword("");
  }

  return (
    <div>
      <RegisterForm
        firstName={firstName}
        lastName={lastName}
        email={email}
        gender={gender}
        username={username}
        birth={birth}
        password={password}
        setFirstName={setFirstName}
        setLastName={setLastName}
        setEmail={setEmail}
        setGender={setGender}
        setUsername={setUsername}
        setBirth={setBirth}
        setPassword={setPassword}
      />

      <SubmitButton onClick={handleSubmit}></SubmitButton>
    </div>
  );
}

export default RegisterPage;