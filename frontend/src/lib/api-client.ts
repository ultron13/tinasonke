import type {
  AggregationBatchRequest,
  AggregationBatchResponse,
  ApiErrorBody,
  AuthResponse,
  DashboardSummary,
  HealthResponse,
  MatchingResponse,
  OrderSummary,
  RoutePlanRequest,
  RoutePlanResponse,
  SendWhatsAppMessageRequest,
  SendWhatsAppMessageResponse,
  WhatsAppSession
} from '@/types/api';

export class ApiError extends Error {
  public readonly status: number;
  public readonly correlationId?: string;
  public readonly details?: unknown;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message ?? body.error ?? `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.correlationId = body.correlationId;
    this.details = body.details;
  }
}

export interface ApiClientOptions {
  baseUrl?: string;
  getToken?: () => string | null;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15000;

function getDefaultBaseUrl(): string {
  return import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return undefined;
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return JSON.parse(text);
  }

  return text;
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly getToken: () => string | null;
  private readonly timeoutMs: number;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? getDefaultBaseUrl()).replace(/\/$/, '');
    this.getToken = options.getToken ?? (() => null);
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
      skipAuth: true
    });
  }

  async getHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/health', { skipAuth: true });
  }

  async getDashboardSummary(): Promise<DashboardSummary> {
    return this.request<DashboardSummary>('/dashboard/summary');
  }

  async getMatchingRecommendations(demandId: string): Promise<MatchingResponse> {
    return this.request<MatchingResponse>(
      `/matching/recommendations?demandId=${encodeURIComponent(demandId)}`
    );
  }

  async createAggregationBatch(
    request: AggregationBatchRequest
  ): Promise<AggregationBatchResponse> {
    return this.request<AggregationBatchResponse>('/aggregation/batches', {
      method: 'POST',
      body: request
    });
  }

  async planRoute(request: RoutePlanRequest): Promise<RoutePlanResponse> {
    return this.request<RoutePlanResponse>('/logistics/routes/plan', {
      method: 'POST',
      body: request
    });
  }

  async listOrders(): Promise<OrderSummary[]> {
    return this.request<OrderSummary[]>('/orders');
  }

  async confirmOrder(orderId: string): Promise<OrderSummary> {
    return this.request<OrderSummary>(`/orders/${encodeURIComponent(orderId)}/confirm`, {
      method: 'POST'
    });
  }

  async listWhatsAppSessions(): Promise<WhatsAppSession[]> {
    return this.request<WhatsAppSession[]>('/whatsapp/sessions');
  }

  async sendWhatsAppMessage(
    request: SendWhatsAppMessageRequest
  ): Promise<SendWhatsAppMessageResponse> {
    return this.request<SendWhatsAppMessageResponse>('/whatsapp/messages', {
      method: 'POST',
      body: request
    });
  }

  private async request<T>(
    path: string,
    options: {
      method?: string;
      body?: unknown;
      headers?: HeadersInit;
      skipAuth?: boolean;
    } = {}
  ): Promise<T> {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), this.timeoutMs);

    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');

    const init: RequestInit = {
      method: options.method ?? 'GET',
      headers,
      signal: controller.signal
    };

    if (options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
      init.body = JSON.stringify(options.body);
    }

    if (!options.skipAuth) {
      const token = this.getToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    try {
      const response = await fetch(`${this.baseUrl}${path}`, init);
      const body = await parseResponseBody(response);

      if (!response.ok) {
        const errorBody =
          body && typeof body === 'object'
            ? (body as ApiErrorBody)
            : { message: String(body ?? response.statusText) };
        throw new ApiError(response.status, errorBody);
      }

      return body as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiError(408, { message: 'Request timed out' });
      }

      throw new ApiError(0, {
        message: error instanceof Error ? error.message : 'Network request failed'
      });
    } finally {
      window.clearTimeout(timeout);
    }
  }
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  return new ApiClient(options);
}
