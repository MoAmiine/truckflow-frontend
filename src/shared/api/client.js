export class ApiError extends Error {
    constructor({ message, status, data, fieldErrors = {}, retryAfter = null, requestId = null }) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.data = data
        this.fieldErrors = fieldErrors
        this.retryAfter = retryAfter
        this.requestId = requestId
    }
}

export async function apiClient(endpoint, options = {}) {
    const BASE_ORIGIN = import.meta.env.VITE_API_URL || import.meta.env.VITE_APP_URL || 'http://localhost:5001';
    let url;
    if (endpoint.includes('/api/v1') || endpoint.includes('/api/v2')) {
        url = BASE_ORIGIN + endpoint
    } else {
        url = BASE_ORIGIN + '/api/v1' + (endpoint.startsWith('/') ? endpoint : '/' + endpoint)
    }

    const { token, signal, headers: customHeaders = {}, ...restOptions } = options
    const headers = {
        'content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...customHeaders
    }

    let response
    try {
        response = await fetch(url, { ...restOptions, headers, signal })
    } catch (err) {
        if (err.name === 'AbortError') {
            throw err
        } else {
            throw new ApiError({ message: err.message, status: 0 })
        }
    }

    const retryAfterHeader = response.headers.get('Retry-After');
    const retryAfter = retryAfterHeader ? parseInt(retryAfterHeader, 10) : null;
    const requestId = response.headers.get('X-Request-Id');
    const data = await response.json().catch(() => null);

    const fieldErrors = {};
    if (Array.isArray(data?.errors)) {
        data.errors.forEach(e => {
            const key = e.field || e.path?.[0] || e.key;
            if (key) fieldErrors[key] = e.message;
        });
    } else if (data?.fieldErrors) {
        Object.assign(fieldErrors, data.fieldErrors);
    }

    if (!response.ok) {
        throw new ApiError({ message: data?.message || 'Erreur requete', status: response.status, data, fieldErrors, retryAfter, requestId });
    } else {
        return data;
    }
}


export const apiRequest = apiClient;