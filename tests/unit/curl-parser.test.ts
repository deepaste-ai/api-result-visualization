import { CurlParser } from '@/lib/services/curl-parser';

describe('CurlParser', () => {
  let parser: CurlParser;

  beforeEach(() => {
    parser = new CurlParser();
  });

  describe('parse', () => {
    it('should parse simple GET request', () => {
      const result = parser.parse('curl https://api.example.com/users');
      expect(result.url).toBe('https://api.example.com/users');
      expect(result.method).toBe('GET');
    });

    it('should parse POST request with data', () => {
      const result = parser.parse('curl -X POST https://api.example.com/users -d \'{"name":"John"}\'');
      expect(result.url).toBe('https://api.example.com/users');
      expect(result.method).toBe('POST');
      expect(result.body).toEqual({ name: 'John' });
    });

    it('should parse request with headers', () => {
      const result = parser.parse('curl -H "Content-Type: application/json" -H "Authorization: Bearer token123" https://api.example.com');
      expect(result.headers['Content-Type']).toBe('application/json');
      expect(result.headers['Authorization']).toBe('Bearer token123');
    });

    it('should parse request with query params', () => {
      const result = parser.parse('curl "https://api.example.com/search?q=test&limit=10"');
      expect(result.queryParams).toEqual({ q: 'test', limit: '10' });
    });

    it('should parse PUT request', () => {
      const result = parser.parse('curl -X PUT https://api.example.com/users/1 --data \'{"name":"Jane"}\'');
      expect(result.method).toBe('PUT');
      expect(result.body).toEqual({ name: 'Jane' });
    });

    it('should parse DELETE request', () => {
      const result = parser.parse('curl -X DELETE https://api.example.com/users/1');
      expect(result.method).toBe('DELETE');
    });

    it('should handle basic auth', () => {
      const result = parser.parse('curl -u username:password https://api.example.com');
      expect(result.headers['Authorization']).toMatch(/^Basic /);
    });

    it('should throw error for empty command', () => {
      expect(() => parser.parse('')).toThrow('Empty curl command');
    });

    it('should throw error for invalid command', () => {
      expect(() => parser.parse('not a curl command')).toThrow('Invalid curl command');
    });

    it('should throw error when URL is missing', () => {
      expect(() => parser.parse('curl -X POST')).toThrow('URL not found');
    });

    it('should handle complex command with multiple options', () => {
      const result = parser.parse(`
        curl -X POST
        -H "Content-Type: application/json"
        -H "Accept: application/json"
        --data '{"email":"test@example.com","password":"secret"}'
        https://api.example.com/auth/login
      `);
      expect(result.method).toBe('POST');
      expect(result.url).toBe('https://api.example.com/auth/login');
      expect(result.headers['Content-Type']).toBe('application/json');
      expect(result.headers['Accept']).toBe('application/json');
      expect(result.body).toEqual({ email: 'test@example.com', password: 'secret' });
    });
  });
});