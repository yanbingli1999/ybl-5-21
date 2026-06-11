import type {
  Material,
  ExperimentConfig,
  TemperatureSnapshot,
  ExperimentResult,
} from '@shared/types';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

const API_BASE = '/api';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  const result = (await response.json()) as ApiResponse<T>;

  if (!result.success) {
    throw new Error(result.error || 'Request failed');
  }

  return result.data as T;
}

export const materialsApi = {
  getAll: () => request<Material[]>('/materials'),
  get: (id: string) => request<Material>(`/materials/${id}`),
  create: (material: Material) =>
    request<Material>('/materials', {
      method: 'POST',
      body: JSON.stringify(material),
    }),
  update: (id: string, material: Partial<Material>) =>
    request<Material>(`/materials/${id}`, {
      method: 'PUT',
      body: JSON.stringify(material),
    }),
  delete: (id: string) =>
    request<void>(`/materials/${id}`, {
      method: 'DELETE',
    }),
};

export const experimentsApi = {
  getAll: () => request<ExperimentConfig[]>('/experiments'),
  get: (id: string) => request<ExperimentConfig>(`/experiments/${id}`),
  create: (config: ExperimentConfig) =>
    request<ExperimentConfig>('/experiments', {
      method: 'POST',
      body: JSON.stringify(config),
    }),
  update: (id: string, config: Partial<ExperimentConfig>) =>
    request<ExperimentConfig>(`/experiments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(config),
    }),
  delete: (id: string) =>
    request<void>(`/experiments/${id}`, {
      method: 'DELETE',
    }),
};

export const snapshotsApi = {
  getByExperiment: (experimentId: string) =>
    request<TemperatureSnapshot[]>(`/snapshots/${experimentId}`),
  create: (snapshot: TemperatureSnapshot) =>
    request<TemperatureSnapshot>('/snapshots', {
      method: 'POST',
      body: JSON.stringify(snapshot),
    }),
  delete: (id: string) =>
    request<void>(`/snapshots/${id}`, {
      method: 'DELETE',
    }),
};

export const favoritesApi = {
  getAll: () => request<ExperimentResult[]>('/favorites'),
  create: (result: ExperimentResult) =>
    request<ExperimentResult>('/favorites', {
      method: 'POST',
      body: JSON.stringify(result),
    }),
  delete: (id: string) =>
    request<void>(`/favorites/${id}`, {
      method: 'DELETE',
    }),
};

export const api = {
  materials: materialsApi,
  experiments: experimentsApi,
  snapshots: snapshotsApi,
  favorites: favoritesApi,
};

export interface HealthCheckResult {
  name: string;
  ok: boolean;
  error?: string;
}

async function ping(url: string, endpointName: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${url}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    throw new Error('网络连接失败');
  }

  if (!response.ok) {
    let detail = '';
    try {
      const data = (await response.json()) as { error?: string; success?: boolean };
      if (data && data.success === false && data.error) {
        detail = data.error;
      }
    } catch {
      // ignore JSON parse error
    }
    throw new Error(detail || `服务返回 ${response.status}`);
  }

  try {
    const data = (await response.json()) as { success?: boolean; error?: string };
    if (data && data.success === false) {
      throw new Error(data.error || `${endpointName}返回业务错误`);
    }
  } catch (e) {
    if (e instanceof Error && e.message.includes('业务错误')) {
      throw e;
    }
  }
}

export const healthCheck = {
  materials: () =>
    ping('/materials', '材料接口')
      .then(() => ({ name: '材料接口', ok: true }) as HealthCheckResult)
      .catch((e: Error) => ({ name: '材料接口', ok: false, error: e.message } as HealthCheckResult)),
  experiments: () =>
    ping('/experiments', '实验接口')
      .then(() => ({ name: '实验接口', ok: true }) as HealthCheckResult)
      .catch((e: Error) => ({ name: '实验接口', ok: false, error: e.message } as HealthCheckResult)),
  snapshots: () =>
    ping('/snapshots/health-check', '快照接口')
      .then(() => ({ name: '快照接口', ok: true }) as HealthCheckResult)
      .catch((e: Error) => ({ name: '快照接口', ok: false, error: e.message } as HealthCheckResult)),
  favorites: () =>
    ping('/favorites', '收藏接口')
      .then(() => ({ name: '收藏接口', ok: true }) as HealthCheckResult)
      .catch((e: Error) => ({ name: '收藏接口', ok: false, error: e.message } as HealthCheckResult)),
  runAll: async (): Promise<HealthCheckResult[]> => {
    return Promise.all([
      healthCheck.materials(),
      healthCheck.experiments(),
      healthCheck.snapshots(),
      healthCheck.favorites(),
    ]);
  },
};

export default api;
