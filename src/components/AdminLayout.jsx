import { NavLink, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../context/AuthContext';
import { selectTableDensity, setTableDensity } from '../features/ui/uiSlice';

export default function AdminLayout() {
  const { session, logout } = useAuth();
  const dispatch = useDispatch();
  const density = useSelector(selectTableDensity);

  const handleDensityChange = (e) => {
    dispatch(setTableDensity(e.target.value));
  };

  return (
    <div className="admin-layout-container">
      <header className="app-header">
        <div className="user-session-info">
          <div className="avatar-pill">
            {(session?.prenom?.[0] || 'A').toUpperCase()}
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

        <div className="header-controls">
          <div className="density-control">
            <label htmlFor="table-density-select">Densite tableaux</label>
            <select
              id="table-density-select"
              aria-label="Densite des tableaux"
              value={density}
              onChange={handleDensityChange}
            >
              <option value="comfortable">Confortable</option>
              <option value="compact">Compacte</option>
            </select>
          </div>

          <button className="btn-logout" onClick={logout}>
            Se deconnecter
          </button>
        </div>
      </header>

      <nav className="admin-nav" aria-label="Navigation principale">
        <NavLink
          to="/admin/camions"
          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
        >
          Camions
        </NavLink>
        <NavLink
          to="/admin/remorques"
          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
        >
          Remorques
        </NavLink>
        <NavLink
          to="/admin/trajets"
          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
        >
          Trajets
        </NavLink>
        <NavLink
          to="/admin/utilisateurs"
          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
        >
          Utilisateurs
        </NavLink>
        <NavLink
          to="/admin/maintenance"
          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
        >
          Maintenance
        </NavLink>
        <NavLink
          to="/admin/rapports"
          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
        >
          Rapports
        </NavLink>
        <NavLink
          to="/admin/analytics"
          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
        >
          Analytics
        </NavLink>
      </nav>

      <main className="admin-main-content">
        <Outlet />
      </main>
    </div>
  );
}
