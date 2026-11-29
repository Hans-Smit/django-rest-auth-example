import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { useAuth } from "../useAuth";
import type { RegisterPayload } from "../types";
import { firstErrorMessage } from "../api";

const EMPTY_FORM: RegisterPayload = {
  username: "",
  email: "",
  password: "",
  password2: "",
};

/** Registration form; creates the account, logs in, and redirects to /notes.
 *
 * Field-level errors returned by the API are shown via
 * {@link firstErrorMessage}.
 */
export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<RegisterPayload>(EMPTY_FORM);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field: keyof RegisterPayload) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form);
      navigate("/notes");
    } catch (err) {
      const data = isAxiosError(err) ? err.response?.data : undefined;
      setError(firstErrorMessage(data, "Registration failed. Check your details."));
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
