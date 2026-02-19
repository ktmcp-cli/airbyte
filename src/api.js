import axios from 'axios';
import { getConfig } from './config.js';

const DEFAULT_BASE_URL = 'http://localhost:8006/api';

function getClient() {
  const apiKey = getConfig('apiKey');
  const token = getConfig('token');
  const baseURL = getConfig('baseUrl') || DEFAULT_BASE_URL;

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  } else if (token) {
    headers['Authorization'] = `Basic ${token}`;
  } else {
    throw new Error('API credentials not configured. Run: airbyte config set --api-key YOUR_API_KEY');
  }

  return axios.create({ baseURL, headers });
}

function handleApiError(error) {
  if (error.response) {
    const status = error.response.status;
    const data = error.response.data;
    if (status === 401) throw new Error('Authentication failed. Check your Airbyte API key.');
    if (status === 403) throw new Error('Access forbidden. Check your API permissions.');
    if (status === 404) throw new Error('Resource not found.');
    if (status === 422) throw new Error(`Validation error: ${JSON.stringify(data?.detail || data)}`);
    if (status === 429) throw new Error('Rate limit exceeded. Please wait before retrying.');
    const message = data?.message || data?.detail || JSON.stringify(data);
    throw new Error(`API Error (${status}): ${message}`);
  } else if (error.request) {
    const baseURL = getConfig('baseUrl') || DEFAULT_BASE_URL;
    throw new Error(`No response from Airbyte at ${baseURL}. Is your Airbyte instance running?`);
  } else {
    throw error;
  }
}

// ============================================================
// CONNECTIONS
// ============================================================

export async function listConnections(workspaceId) {
  try {
    const client = getClient();
    const body = workspaceId ? { workspaceId } : {};
    const response = await client.post('/v1/connections/list', body);
    return response.data.connections || [];
  } catch (error) {
    handleApiError(error);
  }
}

export async function getConnection(connectionId) {
  try {
    const client = getClient();
    const response = await client.post('/v1/connections/get', { connectionId });
    return response.data;
  } catch (error) {
    handleApiError(error);
  }
}

export async function createConnection({ sourceId, destinationId, name, syncCatalog, scheduleType = 'manual' }) {
  try {
    const client = getClient();
    const body = {
      sourceId,
      destinationId,
      name: name || `Connection from ${sourceId} to ${destinationId}`,
      status: 'active',
      scheduleType,
      ...(syncCatalog && { syncCatalog })
    };
    const response = await client.post('/v1/connections/create', body);
    return response.data;
  } catch (error) {
    handleApiError(error);
  }
}

// ============================================================
// SOURCES
// ============================================================

export async function listSources(workspaceId) {
  try {
    const client = getClient();
    const body = workspaceId ? { workspaceId } : {};
    const response = await client.post('/v1/sources/list', body);
    return response.data.sources || [];
  } catch (error) {
    handleApiError(error);
  }
}

export async function getSource(sourceId) {
  try {
    const client = getClient();
    const response = await client.post('/v1/sources/get', { sourceId });
    return response.data;
  } catch (error) {
    handleApiError(error);
  }
}

export async function createSource({ workspaceId, name, sourceDefinitionId, connectionConfiguration }) {
  try {
    const client = getClient();
    const response = await client.post('/v1/sources/create', {
      workspaceId,
      name,
      sourceDefinitionId,
      connectionConfiguration: connectionConfiguration || {}
    });
    return response.data;
  } catch (error) {
    handleApiError(error);
  }
}

// ============================================================
// DESTINATIONS
// ============================================================

export async function listDestinations(workspaceId) {
  try {
    const client = getClient();
    const body = workspaceId ? { workspaceId } : {};
    const response = await client.post('/v1/destinations/list', body);
    return response.data.destinations || [];
  } catch (error) {
    handleApiError(error);
  }
}

export async function getDestination(destinationId) {
  try {
    const client = getClient();
    const response = await client.post('/v1/destinations/get', { destinationId });
    return response.data;
  } catch (error) {
    handleApiError(error);
  }
}

export async function createDestination({ workspaceId, name, destinationDefinitionId, connectionConfiguration }) {
  try {
    const client = getClient();
    const response = await client.post('/v1/destinations/create', {
      workspaceId,
      name,
      destinationDefinitionId,
      connectionConfiguration: connectionConfiguration || {}
    });
    return response.data;
  } catch (error) {
    handleApiError(error);
  }
}

// ============================================================
// WORKSPACES
// ============================================================

export async function listWorkspaces() {
  try {
    const client = getClient();
    const response = await client.post('/v1/workspaces/list', {});
    return response.data.workspaces || [];
  } catch (error) {
    handleApiError(error);
  }
}
