import { CurlParser } from '@/lib/services/curl-parser';
import { RequestExecutor } from '@/lib/services/request-executor';
import { PatternAnalyzer } from '@/lib/services/pattern-analyzer';
import { VisualizationGenerator } from '@/lib/services/visualization-generator';

global.fetch = jest.fn();

describe('Integration: API Workflow', () => {
  let parser: CurlParser;
  let executor: RequestExecutor;
  let analyzer: PatternAnalyzer;
  let generator: VisualizationGenerator;

  beforeEach(() => {
    parser = new CurlParser();
    executor = new RequestExecutor();
    analyzer = new PatternAnalyzer();
    generator = new VisualizationGenerator();
    jest.clearAllMocks();
  });

  it('should handle list pattern workflow', async () => {
    const curl = 'curl https://api.example.com/users';

    const mockResponse = {
      ok: true,
      status: 200,
      headers: new Map([['content-type', 'application/json']]),
      json: async () => [
        { id: 1, name: 'John', email: 'john@example.com' },
        { id: 2, name: 'Jane', email: 'jane@example.com' }
      ]
    };

    (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

    const parsedRequest = parser.parse(curl);
    expect(parsedRequest.url).toBe('https://api.example.com/users');
    expect(parsedRequest.method).toBe('GET');

    const result = await executor.execute(parsedRequest);
    expect(result.response.status).toBe(200);
    expect(Array.isArray(result.response.body)).toBe(true);

    const pattern = analyzer.analyze(result);
    expect(pattern.type).toBe('list');
    expect(pattern.metadata.totalItems).toBe(2);

    const visualization = await generator.generate(parsedRequest, result, pattern);
    expect(visualization.type).toBe('list');
    expect(visualization.layout.type).toBe('table');
  });

  it('should handle paginated pattern workflow', async () => {
    const curl = 'curl https://api.example.com/products';

    const mockResponse = {
      ok: true,
      status: 200,
      headers: new Map([['content-type', 'application/json']]),
      json: async () => ({
        page: 1,
        pageSize: 10,
        total: 100,
        items: [
          { id: 1, name: 'Product 1', price: 99.99 },
          { id: 2, name: 'Product 2', price: 149.99 }
        ]
      })
    };

    (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

    const parsedRequest = parser.parse(curl);
    const result = await executor.execute(parsedRequest);
    const pattern = analyzer.analyze(result);

    expect(pattern.type).toBe('paginated');
    expect(pattern.metadata.totalItems).toBe(100);

    const visualization = await generator.generate(parsedRequest, result, pattern);
    expect(visualization.type).toBe('paginated');
    expect(visualization.layout.type).toBe('table-with-pagination');
  });

  it('should handle statistics pattern workflow', async () => {
    const curl = 'curl https://api.example.com/stats';

    const mockResponse = {
      ok: true,
      status: 200,
      headers: new Map([['content-type', 'application/json']]),
      json: async () => ({
        totalUsers: 1000,
        activeUsers: 750,
        averageSessionTime: 25.5,
        peakHour: 14,
        conversionRate: 0.035
      })
    };

    (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

    const parsedRequest = parser.parse(curl);
    const result = await executor.execute(parsedRequest);
    const pattern = analyzer.analyze(result);

    expect(pattern.type).toBe('statistics');

    const visualization = await generator.generate(parsedRequest, result, pattern);
    expect(visualization.type).toBe('statistics');
    expect(visualization.layout.type).toBe('dashboard');
  });

  it('should handle POST request with data', async () => {
    const curl = `curl -X POST https://api.example.com/users \\
      -H "Content-Type: application/json" \\
      -d '{"name":"Alice","email":"alice@example.com"}'`;

    const mockResponse = {
      ok: true,
      status: 201,
      headers: new Map([['content-type', 'application/json']]),
      json: async () => ({
        id: 3,
        name: 'Alice',
        email: 'alice@example.com',
        createdAt: '2024-01-01T10:00:00Z'
      })
    };

    (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

    const parsedRequest = parser.parse(curl);
    expect(parsedRequest.method).toBe('POST');
    expect(parsedRequest.body).toEqual({
      name: 'Alice',
      email: 'alice@example.com'
    });

    const result = await executor.execute(parsedRequest);
    expect(result.response.status).toBe(201);

    const pattern = analyzer.analyze(result);
    expect(pattern.type).toBe('object');
    expect(pattern.metadata.fieldTypes?.createdAt).toBe('date');

    const visualization = await generator.generate(parsedRequest, result, pattern);
    expect(visualization.type).toBe('object');
  });

  it('should handle error responses', async () => {
    const curl = 'curl https://api.example.com/error';

    (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    const parsedRequest = parser.parse(curl);

    await expect(executor.execute(parsedRequest)).rejects.toMatchObject({
      response: {
        status: 0,
        body: 'Network error'
      }
    });
  });
});