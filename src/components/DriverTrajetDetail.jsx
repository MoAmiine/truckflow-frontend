import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../app/queryClient';
import { tripDetailQueryOptions, startTrip, closeTrip } from '../features/trips/api';
import MissionReportForm from '../features/trips/MissionReportForm';
import MissionOrderButton from '../features/trips/MissionOrderButton';

export default function DriverTrajetDetail() {
  const { id } = useParams();
  const { session, scope, sessionSeq, isSessionActive } = useAuth();
  const queryClient = useQueryClient();
  const [startError, setStartError] = useState(null);
  const [closeError, setCloseError] = useState(null);

  const {
    data: trajet,
    isLoading,
    error,
  } = useQuery(tripDetailQueryOptions({ scope, id, token: session?.accessToken }));

  const invalidateTripScopes = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.tripDetail(scope, id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.trips(scope) });
    queryClient.invalidateQueries({ queryKey: ['private', scope, 'reports'] });
  };

  const startMutation = useMutation({
    mutationFn: () => startTrip({ id, token: session?.accessToken }),
    onMutate: () => {
      setStartError(null);
      return { capturedSeq: sessionSeq };
    },
    onSuccess: (_data, _vars, ctx) => {
      if (!isSessionActive(ctx?.capturedSeq)) return;
      invalidateTripScopes();
    },
    onError: (err, _vars, ctx) => {
      if (!isSessionActive(ctx?.capturedSeq)) return;
      setStartError(err.message);
    },
  });

  const closeMutation = useMutation({
    mutationFn: (payload) => closeTrip({ id, token: session?.accessToken, payload }),
    onMutate: () => {
      setCloseError(null);
      return { capturedSeq: sessionSeq };
    },
    onSuccess: (_data, _vars, ctx) => {
      if (!isSessionActive(ctx?.capturedSeq)) return;
      invalidateTripScopes();
    },
    onError: (err, _vars, ctx) => {
      if (!isSessionActive(ctx?.capturedSeq)) return;
      setCloseError(err);
    },
  });

  return (
    <div className="panel-card">
      <div className="breadcrumb-row">
        <Link to="/chauffeur/trajets" className="back-link">
          &larr; Retour a mes missions
        </Link>
      </div>

      {isLoading && <p className="loading-state">Chargement des details de la mission...</p>}

      {error && (
        <p className="error-text" role="alert">
          {error.message || 'Impossible de charger ce trajet.'}
        </p>
      )}

      {!isLoading && !error && trajet && (
        <div>
          <div className="panel-header">
            <div>
              <h3>
                {trajet.siteDepart || trajet.lieuDepart} &rarr;{' '}
                {trajet.siteArrivee || trajet.destination}
              </h3>
              <p className="panel-subtitle">
                Mission ID : <code>{trajet._id || id}</code>
              </p>
            </div>
            <span className={`status-badge ${trajet.statut}`}>{trajet.statut}</span>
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
              <span className="detail-label">Camion</span>
              <p className="detail-value">
                {trajet.camionId?.immatriculation || 'Non assigne'}{' '}
                {trajet.camionId?.marque ? `(${trajet.camionId.marque})` : ''}
              </p>
            </div>
            <div>
              <span className="detail-label">Remorque</span>
              <p className="detail-value">
                {trajet.remorqueId?.immatriculation || 'Non assignee'}{' '}
                {trajet.remorqueId?.type ? `(${trajet.remorqueId.type})` : ''}
              </p>
            </div>
          </div>

          <div className="section-block">
            <MissionOrderButton tripId={trajet._id || id} />
          </div>

          <div className="section-block">
            {trajet.statut === 'a_faire' && (
              <div className="sub-card">
                <h4>Demarrage de la mission</h4>
                <p className="meta-line">
                  Confirmez votre depart pour passer la mission en cours.
                </p>
                {startError && (
                  <p className="error-text" role="alert">
                    {startError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => startMutation.mutate()}
                  disabled={startMutation.isPending}
                  className="btn-primary"
                  style={{ width: 'auto' }}
                >
                  {startMutation.isPending ? 'Demarrage en cours...' : 'Demarrer la mission'}
                </button>
              </div>
            )}

            {trajet.statut === 'en_cours' && (
              <MissionReportForm
                key={trajet._id || id}
                initialTrip={trajet}
                onSubmitReport={(payload) => closeMutation.mutateAsync(payload)}
                isPending={closeMutation.isPending}
                serverError={closeError}
              />
            )}

            {trajet.statut === 'termine' && (
              <div className="success-banner">
                <h4>Mission cloturee et confirmee</h4>
                <div className="kpi-inline-row">
                  <span>
                    Km Depart : <strong>{trajet.kilometrageDepart ?? '-'} km</strong>
                  </span>
                  <span>
                    Km Arrivee : <strong>{trajet.kilometrageArrivee ?? '-'} km</strong>
                  </span>
                  <span>
                    Gasoil :{' '}
                    <strong>
                      {trajet.volumeGasoil !== null && trajet.volumeGasoil !== undefined
                        ? `${trajet.volumeGasoil} L`
                        : '-'}
                    </strong>
                  </span>
                  <span>
                    Distance :{' '}
                    <strong>
                      {trajet.kilometrageArrivee != null && trajet.kilometrageDepart != null
                        ? `${trajet.kilometrageArrivee - trajet.kilometrageDepart} km`
                        : '-'}
                    </strong>
                  </span>
                </div>
                {trajet.remarques && (
                  <p className="meta-line" style={{ marginTop: '8px' }}>
                    Remarques : {trajet.remarques}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
