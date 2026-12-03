import { QueryClient } from '@tanstack/react-query';


export const queryKeys = {
    all: (scope) => ['private', scope],

    trips: (scope) => ['private', scope, 'trips'],
    tripDetail: (scope, id) => ['private', scope, 'trips', 'detail', id],

    trucks: (scope) => ['private', scope, 'trucks'],
    truckTires: (scope, truckId) => ['private', scope, 'camions', truckId, 'pneus'],

    maintenance: (scope, filters = {}) => ['private', scope, 'maintenance', filters],

    reports: (scope, filters = {}) => ['private', scope, 'reports', filters],

    analytics: {
        eco: (scope) => ['private', scope, 'analytics', 'eco-performance'],
        tires: (scope) => ['private', scope, 'analytics', 'tires-health'],
        financialEsg: (scope, filters = {}) => ['private', scope, 'analytics', 'financial-esg', filters],
        utilization: (scope) => ['private', scope, 'analytics', 'utilization-trends'],
    }
};

export function createAppQueryClient(customConfig = {}) {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => {
          const nonRetryStatuses = [400, 401, 403, 404, 409, 429];
          const status = error?.status || error?.statusCode;
          if (nonRetryStatuses.includes(status)) {
            return false;
          }
          return failureCount < 1;
        },
        refetchOnWindowFocus: false, 
        staleTime: 1000 * 60 * 2,   
      },
      ...customConfig,
    },
  });
}