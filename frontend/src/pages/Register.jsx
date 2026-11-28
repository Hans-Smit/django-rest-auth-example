import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    password2: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form);
      navigate("/notes");
    } catch (err) {
      const data = err.response?.data;
      const first = data && Object.values(data)[0];
      setError(Array.isArray(first) ? first[0] : "Registration failed. Check your details.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>Create account</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit}>
        <input
          placeholder="Username"
          value={form.username}
          onChange={update("username")}
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={update("email")}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={update("password")}
          required
        />
        <input
          type="password"
          placeholder="Confirm password"
          value={form.password2}
          onChange={update("password2")}
          required
        />
        <button disabled={busy}>{busy ? "Creating…" : "Register"}</button>
      </form>
      <p className="muted">
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
