interface LoginFormProps {
  email: string;
  password: string;

  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
}

function LoginForm({email, password,setEmail, setPassword}: LoginFormProps){
    return (
        <div>
            <input
                type="text"
                placeholder="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
            />
                <p></p>

             <input
                type="text"
                placeholder="password"
                value={password}
                onChange={(e) => setEmail(e.target.value)}
            />   
        </div>
    )
}

export default LoginForm;