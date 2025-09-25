import { RequestExecutor } from '@/lib/services/request-executor';
import { ParsedRequest } from '@/types';

global.fetch = jest.fn();

describe('RequestExecutor', () => {
  let executor: RequestExecutor;

  beforeEach(() => {
    executor = new RequestExecutor();
    jest.clearAllMocks();
  });

  describe('execute', () => {
    it('should execute GET request successfully', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        headers: new Map([['content-type', 'application/json']]),
        json: async () => ({ data: 'test' })
      };

      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const request: ParsedRequest = {
        url: 'https://api.example.com/data',
        method: 'GET',
        headers: {},
        queryParams: {}
      };

      const result = await executor.execute(request);

      expect(result.response.status).toBe(200);
      expect(result.response.body).toEqual({ data: 'test' });
      expect(result.request).toBe(request);
      expect(result.timestamp).toBeInstanceOf(Date);
    });

    it('should execute POST request with JSON body', async () => {
      const mockResponse = {
        ok: true,
        status: 201,
        headers: new Map([['content-type', 'application/json']]),
        json: async () => ({ id: 1, name: 'Created' })
      };

      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const request: ParsedRequest = {
        url: 'https://api.example.com/users',
        method: 'POST',
        headers: {},
        body: { name: 'John' },
        queryParams: {}
      };

      const result = await executor.execute(request);

      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.example.com/users',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ name: 'John' }),
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          })
        })
      );
      expect(result.response.status).toBe(201);
    });

    it('should handle text response', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        headers: new Map([['content-type', 'text/plain']]),
        text: async () => 'Plain text response'
      };

      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const request: ParsedRequest = {
        url: 'https://api.example.com/text',
        method: 'GET',
        headers: {},
        queryParams: {}
      };

      const result = await executor.execute(request);

      expect(result.response.body).toBe('Plain text response');
    });

    it('should handle request with custom headers', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        headers: new Map([['content-type', 'application/json']]),
        json: async () => ({ success: true })
      };

      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const request: ParsedRequest = {
        url: 'https://api.example.com/auth',
        method: 'GET',
        headers: {
          'Authorization': 'Bearer token123',
          'X-Custom-Header': 'custom-value'
        },
        queryParams: {}
      };

      await executor.execute(request);

      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.example.com/auth',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer token123',
            'X-Custom-Header': 'custom-value'
          })
        })
      );
    });

    it('should handle fetch error', async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

      const request: ParsedRequest = {
        url: 'https://api.example.com/fail',
        method: 'GET',
        headers: {},
        queryParams: {}
      };

      await expect(executor.execute(request)).rejects.toMatchObject({
        response: {
          status: 0,
          body: 'Network error'
        }
      });
    });

    it('should include response time', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        headers: new Map([['content-type', 'application/json']]),
        json: async () => ({}),
        blob: async () => new Blob()
      };

      (global.fetch as jest.Mock).mockImplementation(() =>
        new Promise(resolve => setTimeout(() => resolve(mockResponse), 50))
      );

      const request: ParsedRequest = {
        url: 'https://api.example.com/slow',
        method: 'GET',
        headers: {},
        queryParams: {}
      };

      const result = await executor.execute(request);

      expect(result.response.responseTime).toBeGreaterThanOrEqual(50);
    });
  });
});