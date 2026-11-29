import { Link, Outlet, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "./useAuth";

/** Route guard rendering children only for authenticated users.
 *
 * @param props - The guarded subtree.
 * @param props.children - Elements to render once authenticated.
 * @returns The children, a loading placeholder, or a redirect to /login.
 */
export function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted">Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

/** App shell: top navigation plus the routed child page via an Outlet. */
export default function App() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout(): Promise<void> {
    await logout();
    navigate("/login");
  }

  return (
    <div className="shell">
      <nav className="nav">
        <Link to="/notes" className="brand">
          Django REST Auth
        </Link>
        {user ? (
          <span className="nav-right">
            <span className="muted">{user.username}</span>
            <button onClick={handleLogout}>Log out</button>
          </span>
        ) : (
          <span className="nav-right">
            <Link to="/login">Log in</Link>
            <Link to="/register">Register</Link>
          </span>
        )}
      </nav>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
