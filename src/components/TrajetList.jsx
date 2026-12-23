import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { tripsListQueryOptions } from '../features/trips/api';

export default function TrajetList() {
  const { session, scope } = useAuth();
  const [statusFilter, setStatusFilter] = useState('Tous');

  const {
    data: trajets = [],
    isLoading,
    error,
    refetch,
  } = useQuery(tripsListQueryOptions({ scope, token: session?.accessToken, isDriver: false }));

  const filteredTrajets = trajets.filter((t) => {
    if (statusFilter === 'Tous') return true;
    return t.statut === statusFilter;
  });

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h3>Planification des Trajets ({filteredTrajets.length})</h3>
          <p className="panel-subtitle">Suivi des missions, ressources et statuts en temps reel.</p>
        </div>
        <div className="header-actions-group">
          <button type="button" onClick={() => refetch()} className="btn-outline">
            Actualiser
          </button>
          <Link to="/admin/trajets/nouveau" className="btn-primary" style={{ width: 'auto', textDecoration: 'none' }}>
            Planifier un Trajet
          </Link>
        </div>
      </div>

      {error && (
        <p className="error-text" role="alert">
          {error.message}
        </p>
      )}

      <div className="filter-bar">
        <label htmlFor="trajet-status-filter">Statut :</label>
        <select
          id="trajet-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="Tous">Tous les statuts</option>
          <option value="a_faire">A faire</option>
          <option value="en_cours">En cours</option>
          <option value="termine">Termine</option>
        </select>
      </div>

      {isLoading && <p className="loading-state">Chargement des trajets en cours...</p>}

      {!isLoading && filteredTrajets.length === 0 && (
        <p className="empty-state">Aucun trajet trouve.</p>
      )}

      <div className="cards-grid">
        {filteredTrajets.map((trajet) => (
          <div key={trajet._id || trajet.id} className="truck-card">
            <div className="card-top-row">
              <h4>
                {trajet.siteDepart} &rarr; {trajet.siteArrivee}
              </h4>
              <span className={`status-badge ${trajet.statut}`}>{trajet.statut}</span>
            </div>

            <div className="card-meta">
              <p>
                <strong>Marchandise :</strong> {trajet.marchandise || 'Standard'}
              </p>
              <p>
                <strong>Depart prevu :</strong>{' '}
                {trajet.dateDepartPrevue
                  ? new Date(trajet.dateDepartPrevue).toLocaleDateString()
                  : 'Non definie'}
              </p>
              <p>
                <strong>Chauffeur :</strong>{' '}
                {trajet.chauffeurId
                  ? `${trajet.chauffeurId.prenom} ${trajet.chauffeurId.nom}`
                  : 'Non assigne'}
              </p>
              <p>
                <strong>Camion :</strong> {trajet.camionId?.immatriculation || 'Non assigne'}
              </p>
              <p>
                <strong>Remorque :</strong> {trajet.remorqueId?.immatriculation || 'Non assignee'}
              </p>
            </div>

            <div className="card-footer-link">
              <Link to={`/admin/trajets/${trajet._id || trajet.id}`} className="link-action">
                Details de la mission &rarr;
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
