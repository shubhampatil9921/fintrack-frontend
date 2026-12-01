import { useState } from 'react';
import {
  getAccessToken,
  clearAccessToken,
} from '../utils/authToken';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export const useApi = (
  details,
  params = {},
  suffixes = []
) => {
  const {
    method = 'GET',
    url: initialUrl,
    auth = true,
  } = details;

  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(null);

  // Build URL with suffixes and query parameters.
  let url = initialUrl.replace(/\/$/, '');

  if (suffixes.length > 0) {
    const validSuffixes = suffixes
      .map((suffix) => String(suffix).replace(/^\/|\/$/g, ''))
      .filter(Boolean);

    if (validSuffixes.length > 0) {
      url += `/${validSuffixes.join('/')}`;
    }
  }

  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      queryParams.append(key, String(value));
    }
  });

  const queryString = queryParams.toString();

  if (queryString) {
    url += `?${queryString}`;
  }

  const makeCall = async (payload, options = {}) => {
    setIsLoading(true);
    setError(null);
    setStatus(null);

    try {
      const isFormData = payload instanceof FormData;

      const headers = {
        ...options.headers,
      };

      if (!isFormData && payload !== undefined && method !== 'GET') {
        headers['Content-Type'] = 'application/json';
      }

      // Attach FinTrack JWT access token when authentication is required.
      if (auth) {
        const token = getAccessToken();

        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }

      const response = await fetch(`${API_BASE_URL}${url}`, {
        method,
        headers,
        credentials: 'include',
        signal: options.signal,
        body:
          method === 'GET' || payload === undefined
            ? undefined
            : isFormData
              ? payload
              : JSON.stringify(payload),
      });

      // Parse response.
      const contentType = response.headers.get('content-type');

      let responseData = null;

      if (response.status !== 204) {
        if (contentType?.includes('application/json')) {
          responseData = await response.json();
        } else {
          responseData = await response.text();
        }
      }

      if (!response.ok) {
        const errorData = responseData;

        const errorObject = {
          status: response.status,
          data: responseData,
          msg:
            (typeof errorData === 'object' && errorData
              ? errorData.detail ||
                errorData.msg ||
                errorData.message ||
                errorData.error?.msg ||
                errorData.error
              : errorData) || 'An error occurred',
        };

        throw errorObject;
      }

      setData(responseData);
      setStatus(response.status);

      return responseData;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw err;
      }

      const apiError = err;

      if (apiError?.status) {
        setStatus(apiError.status);
        setError(apiError);

        // Clear an invalid access token.
        if (apiError.status === 401) {
          clearAccessToken();
        }

        return undefined;
      }

      const fallbackError = {
        status: 500,
        data: null,
        msg:
          err instanceof Error
            ? err.message
            : 'An unknown error occurred',
      };

      setError(fallbackError);
      throw fallbackError;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    data,
    isLoading,
    error,
    status,
    makeCall,
  };
};