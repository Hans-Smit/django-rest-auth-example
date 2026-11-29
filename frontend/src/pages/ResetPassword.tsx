import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { isAxiosError } from "axios";
import api, { firstErrorMessage } from "../api";

/** New-password form for the link emailed by the reset flow.
 *
 * Reads ``uid`` and ``token`` from the query string and posts them with the
 * chosen password to /api/password-reset/confirm/.
 */
export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const uid = searchParams.get("uid") ?? "";
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.post("/password-reset/confirm/", {
        uid,
        token,
        password,
        password2,
      });
      setDone(true);
    } catch (err) {
      const data = isAxiosError(err) ? err.response?.data : undefined;
      setError(firstErrorMessage(data, "This reset link is invalid or expired."));
    } finally {
      setBusy(false);
    }
  }

  if (!uid || !token) {
    return (
      <div className="card">
        <h2>Reset password</h2>
        <p className="error">Missing reset credentials in the link.</p>
        <p className="muted">
          <Link to="/forgot-password">Request a new reset link</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Choose a new password</h2>
      {done ? (
        <>
          <p className="success">Password updated. You can log in now.</p>
          <p className="muted">
            <Link to="/login">Go to login</Link>
          </p>
        </>
      ) : (
        <>
          {error && <p className="error">{error}</p>}
          <form onSubmit={handleSubmit}>
            <input
              type="password"
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              required
            />
            <button disabled={busy}>{busy ? "Saving…" : "Reset password"}</button>
          </form>
        </>
      )}
    </div>
  );
}
