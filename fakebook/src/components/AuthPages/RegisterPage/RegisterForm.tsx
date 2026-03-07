interface RegisterFormProps {
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  username: string;
  birth: string;
  password: string;

  setFirstName: (value: string) => void;
  setLastName: (value: string) => void;
  setEmail: (value: string) => void;
  setGender: (value: string) => void;
  setUsername: (value: string) => void;
  setBirth: (value: string) => void;
  setPassword: (value: string) => void;
}

function RegisterForm({
  firstName,
  lastName,
  email,
  gender,
  username,
  birth,
  password,
  setFirstName,
  setLastName,
  setEmail,
  setGender,
  setUsername,
  setBirth,
  setPassword
}: RegisterFormProps) {

  return (
    <div>
      <input
        type="text"
        placeholder="firstname"
        value={firstName}
        onChange={(e) => setFirstName(e.target.value)}
      />
    <p />
      <input
        type="text"
        placeholder="lastname"
        value={lastName}
        onChange={(e) => setLastName(e.target.value)}
      />
    <p />
      <input
        type="text"
        placeholder="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    <p />
      <select
        value={gender}
        onChange={(e) => setGender(e.target.value)}
        >
        <option value="">Nem</option>
        <option value="male">Férfi</option>
        <option value="female">Nő</option>
        <option value="other">Egyéb</option>
        </select>
    <p />
      <input
        type="text"
        placeholder="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
    <p />
      <input
        type="date"
        value={birth}
        onChange={(e) => setBirth(e.target.value)}
      />
    <p />
      <input
        type="password"
        placeholder="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
    </div>
  );
}

export default RegisterForm;