import { apiClient } from '../../shared/api/client';
import { queryKeys } from '../../app/queryClient';

export function fetchTruckById({ id, token, signal }) {
  return apiClient(`/camions/${id}`, { token, signal }).then((res) => res.data);
}

export function fetchAllPneus({ token, signal }) {
  return apiClient('/pneus', { token, signal }).then((res) => res.data || []);
}

export function createPneu({ token, payload }) {
  return apiClient('/pneus', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  }).then((res) => res.data);
}

export function associerPneu({ pneuId, camionId, position, token }) {
  return apiClient(`/pneus/${pneuId}/associer`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ camionId, position }),
  });
}

export function desassocierPneu({ pneuId, token }) {
  return apiClient(`/pneus/${pneuId}/desassocier`, {
    method: 'PATCH',
    token,
  });
}

export function fetchTiresHealthAlerts({ token, signal }) {
  return apiClient('/api/v2/analytics/tires/health-matrix', { token, signal }).then(
    (res) => res.data
  );
}

export function truckTiresQueryOptions({ scope, truckId, token }) {
  return {
    queryKey: queryKeys.truckTires(scope, truckId),
    queryFn: async ({ signal }) => {
      const [truck, allPneus] = await Promise.all([
        fetchTruckById({ id: truckId, token, signal }),
        fetchAllPneus({ token, signal }),
      ]);
      const assigned = allPneus.filter(
        (p) => (p.camionId?._id || p.camionId) === truckId
      );
      const unassigned = allPneus.filter((p) => !p.camionId);
      return { truck, assigned, unassigned };
    },
    enabled: Boolean(scope && truckId && token),
  };
}
