import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "./auth";

export default function App() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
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
