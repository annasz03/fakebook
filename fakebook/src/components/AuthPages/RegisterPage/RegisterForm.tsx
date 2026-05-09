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
  setProfilePicture: (file: File | null) => void;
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
  setPassword,
  setProfilePicture
}: RegisterFormProps) {

  return (
    <div>
      <input
        className="form-control"
        type="text"
        placeholder="firstname"
        value={firstName}
        onChange={(e) => setFirstName(e.target.value)}
      />
    <p />
      <input
        className="form-control"
        type="text"
        placeholder="lastname"
        value={lastName}
        onChange={(e) => setLastName(e.target.value)}
      />
    <p />
      <input
        className="form-control"
        type="text"
        placeholder="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    <p />
      <select
        className="form-control"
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
        className="form-control"
        type="text"
        placeholder="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
    <p />
      <input
        className="form-control"
        type="date"
        value={birth}
        onChange={(e) => setBirth(e.target.value)}
      />
    <p />
      <input
        className="form-control"
        type="password"
        placeholder="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
    <p />
      <input
        className="form-control"
        type="file"
        accept="image/*"
        onChange={(e) => setProfilePicture(e.target.files ? e.target.files[0] : null)}
      />
    </div>
  );
}

export default RegisterForm;