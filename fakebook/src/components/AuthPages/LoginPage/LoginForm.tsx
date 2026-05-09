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
                className="form-control"
                type="text"
                placeholder="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
            />
                <p></p>

             <input
                className="form-control"
                type="password"
                placeholder="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />   
        </div>
    )
}

export default LoginForm;