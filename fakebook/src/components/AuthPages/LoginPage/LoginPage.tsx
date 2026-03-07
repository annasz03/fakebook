import { useState } from "react";
import LoginForm from "./LoginForm";
import SubmitButton from "./SubmitButton";
import { useNavigate } from "react-router-dom";

function LoginPage(){

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const navigate = useNavigate();

    const handleSubmit = async () => {
        const response = await fetch("http://localhost:8080/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        if (response.ok) {
                navigate("/feed");
            } else {
                alert("Hibás email vagy jelszó");
            }
    }

    setEmail("");
    setPassword("");


    return (
        <div>
            <LoginForm 
                email = {email}
                password = {password}
                setEmail={setEmail}
                setPassword={setPassword}
            />
            <SubmitButton onClick={handleSubmit}></SubmitButton>
        </div>
        
    )
}

export default LoginPage;