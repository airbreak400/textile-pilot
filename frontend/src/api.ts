import type {
  AdvisorResponse,
  CashResponse,
  Client,
  DigestResponse,
  ExchangeMatchesResponse,
  Factory,
  Listing,
  Material,
  Order,
  OrderStage,
  Payment,
  Product,
  SkillGapResponse,
  Worker,
} from './types';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  getCurrentFactory: () => request<Factory>('/factories/current/'),
  resetDemo: () =>
    request<{ status: string; factory_name: string }>('/demo/reset/', { method: 'POST' }),

  // Insights
  getDigest: (refresh = false) =>
    request<DigestResponse>(`/insights/digest/${refresh ? '?refresh=1' : ''}`),
  getSkillGaps: (weeks = 4) => request<SkillGapResponse>(`/insights/skill-gaps/?weeks=${weeks}`),
  getCash: (refresh = false) =>
    request<CashResponse>(`/insights/cash/${refresh ? '?refresh=1' : ''}`),

  // Orders & Stages
  getOrders: (params?: Record<string, string>) => {
    const qs = params
      ? '?' +
        Object.entries(params)
          .filter(([, v]) => v !== '')
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
          .join('&')
      : '';
    return request<Order[]>(`/orders/${qs}`);
  },
  getOrder: (id: number) => request<Order>(`/orders/${id}/`),
  createOrder: (data: Partial<Order>) =>
    request<Order>('/orders/', { method: 'POST', body: JSON.stringify(data) }),
  updateOrder: (id: number, data: Partial<Order>) =>
    request<Order>(`/orders/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteOrder: (id: number) => request<void>(`/orders/${id}/`, { method: 'DELETE' }),
  updateOrderStage: (
    stageId: number,
    data: Partial<
      Pick<OrderStage, 'status' | 'progress_pct' | 'blocked_reason' | 'actual_start' | 'actual_end'>
    >
  ) =>
    request<{ stage: OrderStage; order_status: string }>(`/order-stages/${stageId}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Core Entities
  getClients: () => request<Client[]>('/clients/'),
  createClient: (data: Partial<Client>) =>
    request<Client>('/clients/', { method: 'POST', body: JSON.stringify(data) }),
  getProducts: () => request<Product[]>('/products/'),
  getMaterials: () => request<Material[]>('/materials/'),
  createMaterial: (data: Partial<Material>) =>
    request<Material>('/materials/', { method: 'POST', body: JSON.stringify(data) }),
  updateMaterial: (id: number, data: Partial<Material>) =>
    request<Material>(`/materials/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
  getWorkers: () => request<Worker[]>('/workers/'),
  createWorker: (data: Partial<Worker>) =>
    request<Worker>('/workers/', { method: 'POST', body: JSON.stringify(data) }),
  deleteWorker: (id: number) => request<void>(`/workers/${id}/`, { method: 'DELETE' }),
  getPayments: () => request<Payment[]>('/payments/'),
  createPayment: (data: Partial<Payment>) =>
    request<Payment>('/payments/', { method: 'POST', body: JSON.stringify(data) }),
  updatePayment: (id: number, data: Partial<Payment>) =>
    request<Payment>(`/payments/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Market Advisor
  getDefaultAdvisor: () => request<AdvisorResponse>('/advisor/recommend/'),
  runAdvisor: (profile: Record<string, unknown>) =>
    request<AdvisorResponse>('/advisor/recommend/', {
      method: 'POST',
      body: JSON.stringify(profile),
    }),

  // Exchange
  getListings: (params?: Record<string, string>) => {
    const qs = params
      ? '?' +
        Object.entries(params)
          .filter(([, v]) => v !== '')
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
          .join('&')
      : '';
    return request<Listing[]>(`/listings/${qs}`);
  },
  createListing: (data: Partial<Listing>) =>
    request<Listing>('/listings/', { method: 'POST', body: JSON.stringify(data) }),
  updateListing: (id: number, data: Partial<Listing>) =>
    request<Listing>(`/listings/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
  requestListing: (
    id: number,
    data: { qty: number; message: string; apply_to_order?: number }
  ) =>
    request(`/listings/${id}/request/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getExchangeMatches: (orderId?: number) =>
    request<ExchangeMatchesResponse>(`/listings/matches/${orderId ? `?order=${orderId}` : ''}`),
};
