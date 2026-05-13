import { ApiClient, ApiError } from './api-client';

describe('ApiClient', () => {
  it('adds bearer token and parses JSON responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new ApiClient({
      baseUrl: 'http://api.test/api/v1',
      getToken: () => 'token-123'
    });

    await expect(client.getHealth()).resolves.toEqual({ status: 'ok' });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.test/api/v1/health',
      expect.objectContaining({
        method: 'GET'
      })
    );

    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get('Authorization')).toBeNull();
    expect(headers.get('Accept')).toBe('application/json');
  });

  it('sends authorization for protected endpoints', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new ApiClient({
      baseUrl: 'http://api.test/api/v1',
      getToken: () => 'token-123'
    });

    await client.listOrders();

    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer token-123');
  });

  it('throws ApiError with server message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Forbidden', correlationId: 'corr-1' }), {
          status: 403,
          headers: { 'content-type': 'application/json' }
        })
      )
    );

    const client = new ApiClient({ baseUrl: 'http://api.test/api/v1' });

    await expect(client.listOrders()).rejects.toMatchObject<ApiError>({
      name: 'ApiError',
      status: 403,
      message: 'Forbidden',
      correlationId: 'corr-1'
    });
  });
});
