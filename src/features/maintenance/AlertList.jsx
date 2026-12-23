import { memo } from 'react';
import { Link } from 'react-router-dom';

const AlertList = memo(function AlertList({
  alerts,
  selectedAlertId,
  onSelectAlert,
  density = 'comfortable',
}) {
  if (alerts.length === 0) {
    return <p className="empty-state">Aucune alerte ne correspond aux filtres.</p>;
  }

  return (
    <div className="table-responsive">
      <table className={`data-table density-${density}`} data-density={density}>
        <thead>
          <tr>
            <th>Criticite</th>
            <th>Pneu / Serie</th>
            <th>Camion</th>
            <th>Usure</th>
            <th>Seuil</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => {
            const isSelected = alert.id === selectedAlertId;
            return (
              <tr
                key={alert.id}
                className={isSelected ? 'row-selected' : ''}
                onClick={() => onSelectAlert(alert.id)}
              >
                <td>
                  <span
                    className={`status-badge ${
                      alert.severity === 'bloquant' ? 'en_panne' : 'maintenance'
                    }`}
                  >
                    {alert.severity === 'bloquant' ? 'Bloquante' : 'Informative'}
                  </span>
                </td>
                <td>
                  <strong>{alert.numeroSerie}</strong>
                </td>
                <td>
                  {alert.camionId ? (
                    <Link
                      to={`/admin/camions/${alert.camionId}/pneus`}
                      className="link-action"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {alert.camionLabel}
                    </Link>
                  ) : (
                    <span>{alert.camionLabel}</span>
                  )}
                </td>
                <td>{alert.tauxUsure}%</td>
                <td>
                  {alert.kilometrageActuel} / {alert.seuilUsureKm} km
                </td>
                <td>
                  <button
                    type="button"
                    className="btn-outline-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectAlert(alert.id);
                    }}
                  >
                    {isSelected ? 'Selectionnee' : 'Inspecter'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
});

export default AlertList;
