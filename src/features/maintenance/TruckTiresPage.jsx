import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { queryKeys } from '../../app/queryClient';
import {
  truckTiresQueryOptions,
  createPneu,
  associerPneu,
  desassocierPneu,
} from './api';

const POSITIONS = ['Avant Gauche', 'Avant Droit', 'Arriere Gauche', 'Arriere Droit', 'Secours'];

export default function TruckTiresPage() {
  const { id: truckId } = useParams();
  const { session, scope } = useAuth();
  const queryClient = useQueryClient();

  const [numeroSerie, setNumeroSerie] = useState('');
  const [seuilUsureKm, setSeuilUsureKm] = useState('40000');
  const [selectedPneuId, setSelectedPneuId] = useState('');
  const [position, setPosition] = useState('Avant Gauche');
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const { data, isLoading, error } = useQuery(
    truckTiresQueryOptions({ scope, truckId, token: session?.accessToken })
  );

  const invalidateTargeted = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.truckTires(scope, truckId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.analytics.tires(scope) });
  };

  const createMutation = useMutation({
    mutationFn: (payload) => createPneu({ token: session?.accessToken, payload }),
    onSuccess: async (newPneu) => {
      setActionError(null);
      setNumeroSerie('');
      if (newPneu?._id) {
        try {
          await associerPneu({
            pneuId: newPneu._id,
            camionId: truckId,
            position,
            token: session?.accessToken,
          });
          setActionSuccess(`Pneu ${newPneu.numeroSerie} cree et associe (${position}).`);
        } catch (err) {
          setActionSuccess(`Pneu ${newPneu.numeroSerie} cree en stock.`);
          setActionError(err.message);
        }
      }
      invalidateTargeted();
    },
    onError: (err) => setActionError(err.message),
  });

  const associerMutation = useMutation({
    mutationFn: ({ pneuId, pos }) =>
      associerPneu({ pneuId, camionId: truckId, position: pos, token: session?.accessToken }),
    onSuccess: () => {
      setActionError(null);
      setActionSuccess('Pneu associe au camion avec succes.');
      setSelectedPneuId('');
      invalidateTargeted();
    },
    onError: (err) => setActionError(err.message),
  });

  const desassocierMutation = useMutation({
    mutationFn: (pneuId) => desassocierPneu({ pneuId, token: session?.accessToken }),
    onSuccess: () => {
      setActionError(null);
      setActionSuccess('Pneu desassocie et remis en stock.');
      invalidateTargeted();
    },
    onError: (err) => setActionError(err.message),
  });

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    setActionError(null);
    setActionSuccess(null);
    createMutation.mutate({
      numeroSerie: numeroSerie.trim(),
      seuilUsureKm: Number(seuilUsureKm) || 40000,
    });
  };

  const handleAssignSubmit = (e) => {
    e.preventDefault();
    if (!selectedPneuId) return;
    setActionError(null);
    setActionSuccess(null);
    associerMutation.mutate({ pneuId: selectedPneuId, pos: position });
  };

  const truck = data?.truck;
  const assigned = data?.assigned || [];
  const unassigned = data?.unassigned || [];

  return (
    <div className="panel-card">
      <div className="breadcrumb-row">
        <Link to="/admin/camions" className="back-link">
          &larr; Retour au parc camions
        </Link>
      </div>

      {isLoading && <p className="loading-state">Chargement des pneumatiques du camion...</p>}
      {error && <p className="error-text">{error.message}</p>}

      {!isLoading && !error && truck && (
        <>
          <div className="panel-header">
            <div>
              <h3>Pneumatiques — {truck.immatriculation}</h3>
              <p className="panel-subtitle">
                {truck.marque} {truck.modele} | Kilometrage : {truck.kilometrageActuel || 0} km
              </p>
            </div>
            <span className={`status-badge ${truck.statut}`}>{truck.statut}</span>
          </div>

          {actionError && <p className="error-text">{actionError}</p>}
          {actionSuccess && <p className="success-text">{actionSuccess}</p>}

          <div className="tires-forms-grid">
            <form onSubmit={handleCreateSubmit} className="sub-card">
              <h4>Nouveau pneu & Montage</h4>
              <div className="form-group">
                <label htmlFor="pneu-serie">Numero de serie</label>
                <input
                  id="pneu-serie"
                  type="text"
                  placeholder="ex: PN-2026-009"
                  value={numeroSerie}
                  onChange={(e) => setNumeroSerie(e.target.value)}
                  required
                />
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="pneu-seuil">Seuil usure (km)</label>
                  <input
                    id="pneu-seuil"
                    type="number"
                    min="1000"
                    value={seuilUsureKm}
                    onChange={(e) => setSeuilUsureKm(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="pneu-pos-new">Position</label>
                  <select
                    id="pneu-pos-new"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                  >
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? 'Enregistrement...' : 'Creer et Monter'}
              </button>
            </form>

            <form onSubmit={handleAssignSubmit} className="sub-card">
              <h4>Monter un pneu depuis le stock ({unassigned.length})</h4>
              <div className="form-group">
                <label htmlFor="pneu-stock">Pneu disponible</label>
                <select
                  id="pneu-stock"
                  value={selectedPneuId}
                  onChange={(e) => setSelectedPneuId(e.target.value)}
                  required
                >
                  <option value="">-- Selectionner un pneu --</option>
                  {unassigned.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.numeroSerie} ({p.etat} - {p.kilometrageActuel || 0} km)
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="pneu-pos-assign">Position cible</label>
                <select
                  id="pneu-pos-assign"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                >
                  {POSITIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={associerMutation.isPending || unassigned.length === 0}
              >
                {associerMutation.isPending ? 'Montage...' : 'Associer au camion'}
              </button>
            </form>
          </div>

          <div className="section-block">
            <h4>Pneus actuellement montes ({assigned.length})</h4>
            {assigned.length === 0 ? (
              <p className="empty-state">Aucun pneu associe a ce camion.</p>
            ) : (
              <div className="cards-grid">
                {assigned.map((pneu) => {
                  const seuil = pneu.seuilUsureKm || 40000;
                  const km = pneu.kilometrageActuel || 0;
                  const usurePct = Math.min(100, Math.round((km / seuil) * 100));
                  return (
                    <div key={pneu._id} className="truck-card">
                      <div className="card-top-row">
                        <strong>{pneu.numeroSerie}</strong>
                        <span className={`status-badge ${pneu.etat}`}>
                          {pneu.etat}
                        </span>
                      </div>
                      <p className="meta-line">
                        Position : <strong>{pneu.position || 'Non definie'}</strong>
                      </p>
                      <p className="meta-line">
                        Usure : <strong>{km} / {seuil} km ({usurePct}%)</strong>
                      </p>
                      <div className="progress-track">
                        <div
                          className={`progress-fill ${usurePct >= 85 ? 'danger' : usurePct >= 65 ? 'warning' : 'ok'}`}
                          style={{ width: `${usurePct}%` }}
                        />
                      </div>
                      <div className="card-actions">
                        <button
                          type="button"
                          className="btn-secondary-danger"
                          disabled={desassocierMutation.isPending}
                          onClick={() => desassocierMutation.mutate(pneu._id)}
                        >
                          Demonter
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
