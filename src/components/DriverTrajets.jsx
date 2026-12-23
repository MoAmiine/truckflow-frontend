import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { tripsListQueryOptions } from '../features/trips/api';

function DriverTrajets() {
  const { session, scope } = useAuth();
  const {
    data: trajets = [],
    isLoading,
    error,
  } = useQuery(tripsListQueryOptions({ scope, token: session?.accessToken, isDriver: true }));

  return (
    <div className="driver-layout">
      <div className="panel-header">
        <div>
          <h3>Espace Chauffeur — Mes Missions ({trajets.length})</h3>
          <p className="panel-subtitle">Consultez vos missions assignees et declarez vos releves.</p>
        </div>
      </div>

      {isLoading && <p className="loading-state">Chargement de vos missions...</p>}
      {error && (
        <p className="error-text" role="alert">
          {error.message}
        </p>
      )}

      {!isLoading && !error && trajets.length === 0 && (
        <p className="empty-state">Aucun trajet ne vous a ete assigne pour le moment.</p>
      )}

      {!isLoading && trajets.length > 0 && (
        <ul className="trajet-list">
          {trajets.map((t) => (
            <li key={t._id} className="trajet-card">
              <div className="card-top-row">
                <h4>
                  {t.siteDepart || t.lieuDepart} &rarr; {t.siteArrivee || t.destination}
                </h4>
                <span className={`status-badge ${t.statut}`}>{t.statut}</span>
              </div>

              <div className="card-meta">
                <p>
                  <strong>Camion :</strong> {t.camionId?.immatriculation || 'Non assigne'}{' '}
                  {t.camionId?.marque ? `(${t.camionId.marque})` : ''}
                </p>
                <p>
                  <strong>Depart prevu :</strong>{' '}
                  {t.dateDepartPrevue
                    ? new Date(t.dateDepartPrevue).toLocaleDateString()
                    : 'Non definie'}
                </p>
              </div>

              <div className="card-footer-link">
                <Link to={`/chauffeur/trajets/${t._id}`} className="link-action">
                  Details de la mission &rarr;
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default DriverTrajets;
