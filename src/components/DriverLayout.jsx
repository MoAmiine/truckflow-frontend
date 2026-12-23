import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DriverLayout() {
  const { session, logout } = useAuth();
  return (
    <div className="driver-layout-container">
      <header className="app-header">
        <div className="user-session-info">
          <div className="avatar-pill driver">
            {(session?.prenom?.[0] || 'C').toUpperCase()}
          </div>
          <div>
            <div className="session-name">
              <strong>
                {session?.prenom} {session?.nom}
              </strong>
              <span className={`badge-role ${session?.role}`}>{session?.role}</span>
            </div>
            <span className="session-email">{session?.email}</span>
          </div>
        </div>
        <button className="btn-logout" onClick={logout}>
          Se deconnecter
        </button>
      </header>

      <nav className="driver-nav" aria-label="Navigation chauffeur">
        <NavLink
          to="/chauffeur/trajets"
          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
        >
          Mes Trajets
        </NavLink>
      </nav>

      <main className="driver-main-content">
        <Outlet />
      </main>
    </div>
  );
}
