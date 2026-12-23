import { apiClient } from '../../shared/api/client';
import { queryKeys } from '../../app/queryClient';

export function fetchTrips({ token, signal }) {
  return apiClient('/trajets', { token, signal }).then((res) => res.data || []);
}

export function fetchDriverTrips({ token, signal }) {
  return apiClient('/trajets/mes-trajets', { token, signal }).then((res) => res.data || []);
}

export function fetchTripById({ id, token, signal }) {
  return apiClient(`/trajets/${id}`, { token, signal }).then((res) => res.data);
}

export function startTrip({ id, token, kilometrageDepart }) {
  return apiClient(`/trajets/${id}/demarrer`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(kilometrageDepart !== undefined ? { kilometrageDepart } : {}),
  }).then((res) => res.data);
}

export function closeTrip({ id, token, payload }) {
  return apiClient(`/trajets/${id}/cloturer`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  }).then((res) => res.data);
}

export function fetchMissionOrderUrl({ id, token }) {
  return apiClient(`/api/v2/trips/${id}/mission-order-url`, { token }).then((res) => res.data);
}

export function tripsListQueryOptions({ scope, token, isDriver = false }) {
  return {
    queryKey: queryKeys.trips(scope),
    queryFn: ({ signal }) =>
      isDriver ? fetchDriverTrips({ token, signal }) : fetchTrips({ token, signal }),
    enabled: Boolean(scope && token),
  };
}

export function tripDetailQueryOptions({ scope, id, token }) {
  return {
    queryKey: queryKeys.tripDetail(scope, id),
    queryFn: ({ signal }) => fetchTripById({ id, token, signal }),
    enabled: Boolean(scope && id && token),
  };
}
