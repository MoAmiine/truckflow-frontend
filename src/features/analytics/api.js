import { apiClient } from '../../shared/api/client';
import { queryKeys } from '../../app/queryClient';

export function fetchEcoPerformance({ token, signal }) {
  return apiClient('/api/v2/analytics/drivers/eco-performance', { token, signal }).then(
    (res) => res.data
  );
}

export function fetchTiresHealthMatrix({ token, signal }) {
  return apiClient('/api/v2/analytics/tires/health-matrix', { token, signal }).then(
    (res) => res.data
  );
}

export function fetchFinancialEsg({ token, signal, startDate, endDate }) {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  const qs = params.toString();
  const endpoint = qs
    ? `/api/v2/analytics/trips/financial-esg?${qs}`
    : '/api/v2/analytics/trips/financial-esg';
  return apiClient(endpoint, { token, signal }).then((res) => res.data);
}

export function fetchUtilizationTrends({ token, signal }) {
  return apiClient('/api/v2/analytics/fleet/utilization-trends', { token, signal }).then(
    (res) => res.data
  );
}

export function ecoPerformanceQueryOptions({ scope, token }) {
  return {
    queryKey: queryKeys.analytics.eco(scope),
    queryFn: ({ signal }) => fetchEcoPerformance({ token, signal }),
    enabled: Boolean(scope && token),
  };
}

export function tiresHealthQueryOptions({ scope, token }) {
  return {
    queryKey: queryKeys.analytics.tires(scope),
    queryFn: ({ signal }) => fetchTiresHealthMatrix({ token, signal }),
    enabled: Boolean(scope && token),
  };
}

export function financialEsgQueryOptions({ scope, token, startDate, endDate }) {
  const filters = {};
  if (startDate) filters.startDate = startDate;
  if (endDate) filters.endDate = endDate;
  return {
    queryKey: queryKeys.analytics.financialEsg(scope, filters),
    queryFn: ({ signal }) => fetchFinancialEsg({ token, signal, startDate, endDate }),
    enabled: Boolean(scope && token),
  };
}

export function utilizationTrendsQueryOptions({ scope, token }) {
  return {
    queryKey: queryKeys.analytics.utilization(scope),
    queryFn: ({ signal }) => fetchUtilizationTrends({ token, signal }),
    enabled: Boolean(scope && token),
  };
}
