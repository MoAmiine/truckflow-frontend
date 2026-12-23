import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { useAuth } from '../../context/AuthContext';
import { selectTableDensity } from '../ui/uiSlice';
import {
  ecoPerformanceQueryOptions,
  tiresHealthQueryOptions,
  financialEsgQueryOptions,
  utilizationTrendsQueryOptions,
} from './api';

function CardErrorState({ error, onRetry }) {
  const isRateLimited = error?.status === 429;
  const retryAfter = error?.retryAfter;

  return (
    <div className="card-error-box" role="alert">
      <p className="error-text" style={{ margin: '0 0 10px' }}>
        {isRateLimited
          ? `Quota API atteint (429). Veuillez patienter${
              retryAfter ? ` ${retryAfter} secondes` : ''
            } avant de relancer.`
          : error?.message || 'Erreur lors du chargement de cet indicateur.'}
      </p>
      <button type="button" className="btn-outline-sm" onClick={onRetry}>
        Reessayer cette carte
      </button>
    </div>
  );
}

export default function AnalyticsDashboard() {
  const { session, scope } = useAuth();
  const density = useSelector(selectTableDensity);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const token = session?.accessToken;

  const ecoQuery = useQuery(ecoPerformanceQueryOptions({ scope, token }));
  const tiresQuery = useQuery(tiresHealthQueryOptions({ scope, token }));
  const esgQuery = useQuery(
    financialEsgQueryOptions({ scope, token, startDate, endDate })
  );
  const utilQuery = useQuery(utilizationTrendsQueryOptions({ scope, token }));

  return (
    <div className="analytics-page">
      <div className="panel-card" style={{ marginBottom: '20px' }}>
        <div className="panel-header">
          <div>
            <h3>Tableau de Bord Analytics (v2)</h3>
            <p className="panel-subtitle">
              Quatre indicateurs strategiques charges independamment — Densite : {density}
            </p>
          </div>
        </div>
      </div>

      <div className="analytics-grid">
        {/* Carte 1 : Eco-Conduite Chauffeurs */}
        <section className="panel-card analytics-card" aria-label="Eco-conduite chauffeurs">
          <div className="card-top-row">
            <h4>1. Eco-Conduite Chauffeurs</h4>
            <button
              type="button"
              className="btn-outline-sm"
              onClick={() => ecoQuery.refetch()}
            >
              Actualiser
            </button>
          </div>

          {ecoQuery.isLoading && <p className="loading-state">Chargement eco-conduite...</p>}
          {ecoQuery.error && (
            <CardErrorState error={ecoQuery.error} onRetry={() => ecoQuery.refetch()} />
          )}
          {!ecoQuery.isLoading && !ecoQuery.error && ecoQuery.data && (
            <div>
              <div className="kpi-mini-row">
                <span>
                  Conso. moyenne flotte :{' '}
                  <strong>{ecoQuery.data.fleetOverview?.consommationMoyenneFlotte ?? 0} L/100km</strong>
                </span>
                <span>
                  Trajets : <strong>{ecoQuery.data.fleetOverview?.totalTrajetsFlotte ?? 0}</strong>
                </span>
              </div>
              {(!ecoQuery.data.drivers || ecoQuery.data.drivers.length === 0) ? (
                <p className="empty-state">Aucune donnee chauffeur disponible.</p>
              ) : (
                <table className={`data-table density-${density}`} data-density={density}>
                  <thead>
                    <tr>
                      <th>Chauffeur</th>
                      <th>Conso.</th>
                      <th>Score Eco</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ecoQuery.data.drivers.map((d) => (
                      <tr key={d._id}>
                        <td>
                          {d.prenom} {d.nom}
                        </td>
                        <td>{d.consommationMoyenne} L/100</td>
                        <td>
                          <span className="status-badge actif">{d.ecoScore} / 100</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>

        {/* Carte 2 : Matrice Usure Pneus */}
        <section className="panel-card analytics-card" aria-label="Matrice usure pneus">
          <div className="card-top-row">
            <h4>2. Matrice Usure Pneumatiques</h4>
            <button
              type="button"
              className="btn-outline-sm"
              onClick={() => tiresQuery.refetch()}
            >
              Actualiser
            </button>
          </div>

          {tiresQuery.isLoading && <p className="loading-state">Chargement matrice pneus...</p>}
          {tiresQuery.error && (
            <CardErrorState error={tiresQuery.error} onRetry={() => tiresQuery.refetch()} />
          )}
          {!tiresQuery.isLoading && !tiresQuery.error && tiresQuery.data && (
            <div>
              <div className="kpi-mini-row">
                <span>
                  Total : <strong>{tiresQuery.data.resumeFlotte?.totalPneus ?? 0}</strong>
                </span>
                <span>
                  Critiques :{' '}
                  <strong style={{ color: '#dc2626' }}>
                    {tiresQuery.data.resumeFlotte?.pneusCritiques ?? 0}
                  </strong>
                </span>
                <span>
                  Budget prevu :{' '}
                  <strong>
                    {tiresQuery.data.projectionBudgetaire?.budgetPrevisionnelTotalDH ?? 0} DH
                  </strong>
                </span>
              </div>
              {(!tiresQuery.data.repartitionTranches ||
                tiresQuery.data.repartitionTranches.length === 0) ? (
                <p className="empty-state">Aucun pneu enregistre.</p>
              ) : (
                <table className={`data-table density-${density}`} data-density={density}>
                  <thead>
                    <tr>
                      <th>Tranche</th>
                      <th>Risque</th>
                      <th>Pneus</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tiresQuery.data.repartitionTranches.map((t, idx) => (
                      <tr key={idx}>
                        <td>{t.tranche}</td>
                        <td>
                          <span
                            className={`status-badge ${
                              t.niveauRisque === 'CRITIQUE'
                                ? 'en_panne'
                                : t.niveauRisque === 'MODERE'
                                ? 'maintenance'
                                : 'disponible'
                            }`}
                          >
                            {t.niveauRisque}
                          </span>
                        </td>
                        <td>{t.totalPneus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>

        {/* Carte 3 : Rentabilite Financiere & ESG */}
        <section className="panel-card analytics-card" aria-label="Rentabilite et ESG">
          <div className="card-top-row">
            <h4>3. Bilan Financier & ESG (CO2)</h4>
            <button
              type="button"
              className="btn-outline-sm"
              onClick={() => esgQuery.refetch()}
            >
              Actualiser
            </button>
          </div>

          <div className="filter-bar" style={{ marginTop: '10px' }}>
            <input
              type="date"
              aria-label="Date debut ESG"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <input
              type="date"
              aria-label="Date fin ESG"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {esgQuery.isLoading && <p className="loading-state">Chargement bilan ESG...</p>}
          {esgQuery.error && (
            <CardErrorState error={esgQuery.error} onRetry={() => esgQuery.refetch()} />
          )}
          {!esgQuery.isLoading && !esgQuery.error && esgQuery.data && (
            <div>
              <div className="kpi-mini-row">
                <span>
                  Cout gasoil :{' '}
                  <strong>{esgQuery.data.bilanGlobal?.totalCoutGasoilDH ?? 0} DH</strong>
                </span>
                <span>
                  Emissions CO2 :{' '}
                  <strong>{esgQuery.data.bilanGlobal?.emissionsCO2Tonnes ?? 0} t</strong>
                </span>
              </div>
              <div className="kpi-mini-row">
                <span>
                  Distance : <strong>{esgQuery.data.bilanGlobal?.totalDistanceKm ?? 0} km</strong>
                </span>
                <span>
                  Trajets : <strong>{esgQuery.data.bilanGlobal?.totalTrajets ?? 0}</strong>
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Carte 4 : Taux d'Utilisation Flotte */}
        <section className="panel-card analytics-card" aria-label="Utilisation flotte">
          <div className="card-top-row">
            <h4>4. Utilisation & Immobilisation Flotte</h4>
            <button
              type="button"
              className="btn-outline-sm"
              onClick={() => utilQuery.refetch()}
            >
              Actualiser
            </button>
          </div>

          {utilQuery.isLoading && <p className="loading-state">Chargement utilisation...</p>}
          {utilQuery.error && (
            <CardErrorState error={utilQuery.error} onRetry={() => utilQuery.refetch()} />
          )}
          {!utilQuery.isLoading && !utilQuery.error && utilQuery.data && (
            <div>
              <div className="kpi-highlight">
                <span className="kpi-label">Taux d'utilisation flotte</span>
                <strong className="kpi-big">
                  {utilQuery.data.tauxUtilisationFlottePourcentage ?? 0}%
                </strong>
              </div>
              <div className="progress-track" style={{ margin: '10px 0 14px' }}>
                <div
                  className="progress-fill ok"
                  style={{
                    width: `${Math.min(
                      100,
                      utilQuery.data.tauxUtilisationFlottePourcentage ?? 0
                    )}%`,
                  }}
                />
              </div>
              {utilQuery.data.repartitionParStatut && (
                <table className={`data-table density-${density}`} data-density={density}>
                  <thead>
                    <tr>
                      <th>Statut</th>
                      <th>Camions</th>
                      <th>Km total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {utilQuery.data.repartitionParStatut.map((r) => (
                      <tr key={r.statut}>
                        <td>
                          <span className={`status-badge ${r.statut}`}>{r.statut}</span>
                        </td>
                        <td>{r.nombreCamions}</td>
                        <td>{r.totalKmParcourus} km</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
