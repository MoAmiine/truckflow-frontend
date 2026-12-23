import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { useAuth } from '../../context/AuthContext';
import { queryKeys } from '../../app/queryClient';
import { selectTableDensity } from '../ui/uiSlice';
import { fetchTrips } from '../trips/api';
import { fetchAllPneus } from '../maintenance/api';

function formatMetric(value, unit) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Donnee absente';
  }
  return `${value} ${unit}`.trim();
}

export default function ReportsPage() {
  const { session, scope } = useAuth();
  const density = useSelector(selectTableDensity);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const {
    data: trips = [],
    isLoading: loadingTrips,
    error: tripsError,
  } = useQuery({
    queryKey: queryKeys.reports(scope, { type: 'trips' }),
    queryFn: ({ signal }) => fetchTrips({ token: session?.accessToken, signal }),
    enabled: Boolean(scope && session?.accessToken),
  });

  const {
    data: pneus = [],
    isLoading: loadingPneus,
    error: pneusError,
  } = useQuery({
    queryKey: queryKeys.reports(scope, { type: 'pneus' }),
    queryFn: ({ signal }) => fetchAllPneus({ token: session?.accessToken, signal }),
    enabled: Boolean(scope && session?.accessToken),
  });

  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      if (!startDate && !endDate) return true;
      const d = t.dateDepartPrevue ? new Date(t.dateDepartPrevue) : null;
      if (!d) return false;
      if (startDate && d < new Date(startDate)) return false;
      if (endDate && d > new Date(`${endDate}T23:59:59`)) return false;
      return true;
    });
  }, [trips, startDate, endDate]);

  const summary = useMemo(() => {
    const completed = filteredTrips.filter((t) => t.statut === 'termine');
    let totalKm = 0;
    let hasKmData = false;
    let totalFuel = 0;
    let hasFuelData = false;
    let totalCost = 0;
    let hasCostData = false;

    completed.forEach((t) => {
      if (t.kilometrageArrivee != null && t.kilometrageDepart != null) {
        totalKm += Math.max(0, t.kilometrageArrivee - t.kilometrageDepart);
        hasKmData = true;
      }
      if (t.volumeGasoil != null) {
        totalFuel += t.volumeGasoil;
        hasFuelData = true;
      }
      if (t.coutGasoil != null) {
        totalCost += t.coutGasoil;
        hasCostData = true;
      }
    });

    const blockingTires = pneus.filter((p) => p.etat === 'a_remplacer').length;

    return {
      totalTrips: filteredTrips.length,
      completedTrips: completed.length,
      totalKm: hasKmData ? totalKm : null,
      totalFuel: hasFuelData ? Number(totalFuel.toFixed(1)) : null,
      totalCost: hasCostData ? Number(totalCost.toFixed(2)) : null,
      blockingTires,
    };
  }, [filteredTrips, pneus]);

  const periodLabel =
    startDate || endDate
      ? `Du ${startDate || '...'} au ${endDate || '...'}`
      : 'Toutes les periodes';

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h3>Rapports d'Exploitation (v1)</h3>
          <p className="panel-subtitle">Periode active : {periodLabel}</p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="rep-start">Date debut :</label>
          <input
            id="rep-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label htmlFor="rep-end">Date fin :</label>
          <input
            id="rep-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      {(loadingTrips || loadingPneus) && (
        <p className="loading-state">Calcul des indicateurs d'exploitation...</p>
      )}
      {(tripsError || pneusError) && (
        <p className="error-text" role="alert">
          {tripsError?.message || pneusError?.message}
        </p>
      )}

      {!loadingTrips && !loadingPneus && (
        <>
          <div className="kpi-grid-4">
            <div className="kpi-tile">
              <span className="kpi-label">Trajets clotures / total</span>
              <strong className="kpi-value">
                {summary.completedTrips} / {summary.totalTrips}
              </strong>
            </div>
            <div className="kpi-tile">
              <span className="kpi-label">Distance cumulee</span>
              <strong className="kpi-value">{formatMetric(summary.totalKm, 'km')}</strong>
            </div>
            <div className="kpi-tile">
              <span className="kpi-label">Carburant consomme</span>
              <strong className="kpi-value">{formatMetric(summary.totalFuel, 'L')}</strong>
            </div>
            <div className="kpi-tile">
              <span className="kpi-label">Alertes pneus bloquantes</span>
              <strong className="kpi-value">{summary.blockingTires}</strong>
            </div>
          </div>

          <div className="table-responsive" style={{ marginTop: '20px' }}>
            <table className={`data-table density-${density}`} data-density={density}>
              <thead>
                <tr>
                  <th>Trajet</th>
                  <th>Statut</th>
                  <th>Distance (km)</th>
                  <th>Gasoil (L)</th>
                  <th>Cout (DH)</th>
                </tr>
              </thead>
              <tbody>
                {filteredTrips.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty-cell">
                      Aucun trajet sur cette periode.
                    </td>
                  </tr>
                ) : (
                  filteredTrips.map((t) => {
                    const dist =
                      t.kilometrageArrivee != null && t.kilometrageDepart != null
                        ? t.kilometrageArrivee - t.kilometrageDepart
                        : null;
                    return (
                      <tr key={t._id}>
                        <td>
                          <strong>
                            {t.siteDepart} &rarr; {t.siteArrivee}
                          </strong>
                        </td>
                        <td>
                          <span className={`status-badge ${t.statut}`}>{t.statut}</span>
                        </td>
                        <td>{formatMetric(dist, 'km')}</td>
                        <td>{formatMetric(t.volumeGasoil, 'L')}</td>
                        <td>{formatMetric(t.coutGasoil, 'DH')}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
