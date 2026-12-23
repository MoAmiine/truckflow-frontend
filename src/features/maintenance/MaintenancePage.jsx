import { useState, useMemo, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { useAuth } from '../../context/AuthContext';
import { queryKeys } from '../../app/queryClient';
import { selectTableDensity } from '../ui/uiSlice';
import { fetchAllPneus } from './api';
import AlertList from './AlertList';

export default function MaintenancePage() {
  const { session, scope } = useAuth();
  const density = useSelector(selectTableDensity);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAlertId, setSelectedAlertId] = useState(null);
  const [showHelpPanel, setShowHelpPanel] = useState(false);

  const severityFilter = searchParams.get('severity') || '';

  const {
    data: pneus = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.maintenance(scope, { severity: severityFilter || 'all' }),
    queryFn: ({ signal }) => fetchAllPneus({ token: session?.accessToken, signal }),
    enabled: Boolean(scope && session?.accessToken),
  });

  const normalizedAlerts = useMemo(() => {
    return pneus.map((p) => {
      const seuil = p.seuilUsureKm || 40000;
      const km = p.kilometrageActuel || 0;
      const tauxUsure = Math.min(100, Math.round((km / seuil) * 100));
      const isBlocking = p.etat === 'a_remplacer' || tauxUsure >= 85;
      const isWarning = !isBlocking && (tauxUsure >= 60 || p.etat === 'bon');
      const severity = isBlocking ? 'bloquant' : isWarning ? 'informatif' : 'informatif';
      const camionObj = typeof p.camionId === 'object' ? p.camionId : null;

      return {
        id: p._id,
        numeroSerie: p.numeroSerie,
        etat: p.etat,
        position: p.position || 'Stock',
        kilometrageActuel: km,
        seuilUsureKm: seuil,
        tauxUsure,
        severity,
        camionId: camionObj?._id || (typeof p.camionId === 'string' ? p.camionId : null),
        camionLabel: camionObj?.immatriculation || 'En stock (non monte)',
      };
    });
  }, [pneus]);

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedAlerts.filter((a) => {
      if (severityFilter && a.severity !== severityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        a.numeroSerie.toLowerCase().includes(q) ||
        a.camionLabel.toLowerCase().includes(q) ||
        a.position.toLowerCase().includes(q)
      );
    });
  }, [normalizedAlerts, searchQuery, severityFilter]);

  const handleSelectAlert = useCallback((alertId) => {
    setSelectedAlertId(alertId);
  }, []);

  const handleSeverityChange = (e) => {
    const val = e.target.value;
    if (val) {
      setSearchParams({ severity: val });
    } else {
      setSearchParams({});
    }
  };

  const selectedAlert = useMemo(
    () => normalizedAlerts.find((a) => a.id === selectedAlertId) || null,
    [normalizedAlerts, selectedAlertId]
  );

  const blockingCount = useMemo(
    () => normalizedAlerts.filter((a) => a.severity === 'bloquant').length,
    [normalizedAlerts]
  );

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h3>Maintenance & Alertes Pneumatiques ({filteredAlerts.length})</h3>
          <p className="panel-subtitle">
            {blockingCount} alerte(s) bloquante(s) detectee(s) — Densite : {density}
          </p>
        </div>
        <div className="header-actions-group">
          <button
            type="button"
            className="btn-outline"
            onClick={() => setShowHelpPanel((prev) => !prev)}
          >
            {showHelpPanel ? 'Masquer regles' : 'Regles de maintenance'}
          </button>
          <button type="button" className="btn-outline" onClick={() => refetch()}>
            Actualiser
          </button>
        </div>
      </div>

      {showHelpPanel && (
        <div className="info-banner">
          <strong>Regles de criticite :</strong> Une alerte est{' '}
          <strong>Bloquante</strong> lorsque le pneu atteint ou depasse 85% de son seuil
          d'usure ou porte le statut <code>a_remplacer</code>. Les autres pneus sont suivis
          a titre <strong>Informatif</strong>.
        </div>
      )}

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="maint-search">Rechercher :</label>
          <input
            id="maint-search"
            type="search"
            placeholder="Numero de serie, camion, position..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label htmlFor="maint-severity">Criticite :</label>
          <select
            id="maint-severity"
            value={severityFilter}
            onChange={handleSeverityChange}
          >
            <option value="">Toutes les criticites</option>
            <option value="bloquant">Bloquantes uniquement</option>
            <option value="informatif">Informatives uniquement</option>
          </select>
        </div>
      </div>

      {isLoading && <p className="loading-state">Chargement des alertes de maintenance...</p>}
      {error && (
        <p className="error-text" role="alert">
          {error.message}
        </p>
      )}

      {!isLoading && !error && (
        <AlertList
          alerts={filteredAlerts}
          selectedAlertId={selectedAlertId}
          onSelectAlert={handleSelectAlert}
          density={density}
        />
      )}

      {selectedAlert && (
        <div className="sub-card" style={{ marginTop: '20px' }}>
          <div className="card-top-row">
            <h4>Detail Alerte : {selectedAlert.numeroSerie}</h4>
            <span
              className={`status-badge ${
                selectedAlert.severity === 'bloquant' ? 'en_panne' : 'maintenance'
              }`}
            >
              {selectedAlert.severity === 'bloquant' ? 'Bloquante' : 'Informative'}
            </span>
          </div>
          <p className="meta-line">
            Vehicule : <strong>{selectedAlert.camionLabel}</strong> | Position :{' '}
            <strong>{selectedAlert.position}</strong>
          </p>
          <p className="meta-line">
            Kilometrage : <strong>{selectedAlert.kilometrageActuel} km</strong> / Seuil :{' '}
            <strong>{selectedAlert.seuilUsureKm} km</strong> ({selectedAlert.tauxUsure}%)
          </p>
          {selectedAlert.camionId && (
            <div style={{ marginTop: '10px' }}>
              <Link
                to={`/admin/camions/${selectedAlert.camionId}/pneus`}
                className="btn-outline-link"
              >
                Ouvrir les pneus du camion &rarr;
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
