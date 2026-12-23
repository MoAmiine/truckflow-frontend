import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { tripDetailQueryOptions } from '../features/trips/api';
import MissionOrderButton from '../features/trips/MissionOrderButton';

export default function TrajetDetail() {
  const { id } = useParams();
  const { session, scope } = useAuth();

  const {
    data: trajet,
    isLoading,
    error,
  } = useQuery(tripDetailQueryOptions({ scope, id, token: session?.accessToken }));

  return (
    <div className="panel-card">
      <div className="breadcrumb-row">
        <Link to="/admin/trajets" className="back-link">
          &larr; Retour a la liste des trajets
        </Link>
      </div>

      {isLoading && <p className="loading-state">Chargement des details du trajet...</p>}

      {error && (
        <p className="error-text" role="alert">
          {error.message || 'Trajet introuvable'}
        </p>
      )}

      {!isLoading && !error && trajet && (
        <div>
          <div className="panel-header">
            <div>
              <h3>
                {trajet.siteDepart} &rarr; {trajet.siteArrivee}
              </h3>
              <p className="panel-subtitle">
                Mission ID : <code>{trajet._id || id}</code>
              </p>
            </div>
            <span className={`status-badge ${trajet.statut || 'a_faire'}`}>
              {trajet.statut || 'a_faire'}
            </span>
          </div>

          <div className="details-grid">
            <div>
              <span className="detail-label">Marchandise</span>
              <p className="detail-value">{trajet.marchandise || 'Non specifiee'}</p>
            </div>
            <div>
              <span className="detail-label">Depart prevu</span>
              <p className="detail-value">
                {trajet.dateDepartPrevue
                  ? new Date(trajet.dateDepartPrevue).toLocaleString()
                  : 'Non definie'}
              </p>
            </div>
            <div>
              <span className="detail-label">Arrivee prevue</span>
              <p className="detail-value">
                {trajet.dateArriveePrevue
                  ? new Date(trajet.dateArriveePrevue).toLocaleString()
                  : 'Non definie'}
              </p>
            </div>
            <div>
              <span className="detail-label">Releve chauffeur</span>
              <p className="detail-value">
                {trajet.statut === 'termine'
                  ? `${trajet.kilometrageDepart} km -> ${trajet.kilometrageArrivee} km (${trajet.volumeGasoil} L)`
                  : 'En attente de cloture'}
              </p>
            </div>
          </div>

          <div className="section-block">
            <MissionOrderButton tripId={trajet._id || id} />
          </div>

          <div className="section-block">
            <h4>Ressources Assignees</h4>
            <div className="resources-grid-3">
              <div className="sub-card">
                <span className="detail-label">Chauffeur</span>
                <p className="detail-value">
                  {trajet.chauffeurId
                    ? `${trajet.chauffeurId.prenom} ${trajet.chauffeurId.nom}`
                    : 'Non assigne'}
                </p>
                <p className="panel-subtitle">{trajet.chauffeurId?.email || '-'}</p>
              </div>
              <div className="sub-card">
                <span className="detail-label">Camion</span>
                <p className="detail-value">
                  {trajet.camionId ? trajet.camionId.immatriculation : 'Non assigne'}
                </p>
                <p className="panel-subtitle">
                  {trajet.camionId
                    ? `${trajet.camionId.marque} ${trajet.camionId.modele || ''}`
                    : '-'}
                </p>
              </div>
              <div className="sub-card">
                <span className="detail-label">Remorque</span>
                <p className="detail-value">
                  {trajet.remorqueId ? trajet.remorqueId.immatriculation : 'Non assignee'}
                </p>
                <p className="panel-subtitle">
                  {trajet.remorqueId ? `Type : ${trajet.remorqueId.type}` : '-'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
