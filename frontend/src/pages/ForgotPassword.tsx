import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import api from "../api";

/** Password reset request form; posts the email to /api/password-reset/.
 *
 * Always shows a success state afterwards, mirroring the enumeration-safe API.
 */
export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/password-reset/", { email });
    } finally {
      setSent(true);
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>Reset password</h2>
      {sent ? (
        <>
          <p className="success">
            If that email belongs to an account, a reset link has been sent.
          </p>
          <p className="muted">
            <Link to="/login">Back to login</Link>
          </p>
        </>
      ) : (
        <>
          <p className="muted">Enter your email and we'll send you a reset link.</p>
          <form onSubmit={handleSubmit}>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          </form>
        </>
      )}
    </div>
  );
}
