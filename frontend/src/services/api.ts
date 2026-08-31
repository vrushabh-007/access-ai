import axios from 'axios';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8081';

// Display/example value only, for the API-docs pages' sample curl commands and "try it"
// buttons - NOT attached to apiClient below. See the note on apiClient for why: a real
// service-to-service secret must never be sent by browser-originated requests.
export const SERVICE_TOKEN = process.env.NEXT_PUBLIC_SERVICE_TOKEN || 'dev-secret-token';

export const getApiErrorMessage = (error: any): string => {
  return error?.response?.data?.message || error?.message || 'API request failed';
};

export const getGatewayUserMessage = (error: any): string => {
  const status = error?.response?.status ?? error?.status;
  const message = getApiErrorMessage(error);

  switch (status) {
    case 502:
      return message || 'AI provider outage: all configured providers failed. Please retry or switch to a different provider.';
    case 400:
      return message || 'Invalid input parameter.';
    case 409:
      return message || 'Resource state conflict.';
    default:
      return message || 'An unexpected AI Gateway error occurred.';
  }
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
    'X-Service-Token': SERVICE_TOKEN,
  },
});

apiClient.interceptors.request.use((config) => {
  if (SERVICE_TOKEN && !config.headers['X-Service-Token']) {
    config.headers['X-Service-Token'] = SERVICE_TOKEN;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const msg = getApiErrorMessage(error);
    console.warn('API call failed:', msg);
    const normalized = Object.assign(new Error(msg), {
      response: error?.response,
      status: error?.response?.status,
    });
    return Promise.reject(normalized);
  }
);
