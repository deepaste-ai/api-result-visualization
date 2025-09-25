import { ParsedRequest, RequestResult } from '@/types';

export class RequestExecutor {
  async execute(request: ParsedRequest): Promise<RequestResult> {
    const startTime = Date.now();

    try {
      const { url, method, headers, body } = request;

      const fetchOptions: RequestInit = {
        method,
        headers: {
          ...headers
        }
      };

      if (body && ['POST', 'PUT', 'PATCH'].includes(method)) {
        if (typeof body === 'object') {
          fetchOptions.body = JSON.stringify(body);
          if (!headers['Content-Type']) {
            fetchOptions.headers = {
              ...fetchOptions.headers,
              'Content-Type': 'application/json'
            };
          }
        } else {
          fetchOptions.body = body;
        }
      }

      const response = await fetch(url, fetchOptions);
      const responseTime = Date.now() - startTime;

      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      let responseBody: any;
      const contentType = response.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        responseBody = await response.json();
      } else if (contentType.includes('text')) {
        responseBody = await response.text();
      } else {
        responseBody = await response.blob();
      }

      return {
        request,
        response: {
          status: response.status,
          headers: responseHeaders,
          body: responseBody,
          responseTime
        },
        timestamp: new Date()
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      throw {
        request,
        response: {
          status: 0,
          headers: {},
          body: error instanceof Error ? error.message : 'Request failed',
          responseTime
        },
        timestamp: new Date(),
        error
      };
    }
  }
}