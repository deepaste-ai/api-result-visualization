import { PatternAnalyzer } from '@/lib/services/pattern-analyzer';
import { RequestResult } from '@/types';

describe('PatternAnalyzer', () => {
  let analyzer: PatternAnalyzer;

  beforeEach(() => {
    analyzer = new PatternAnalyzer();
  });

  const createMockResult = (body: any): RequestResult => ({
    request: {
      url: 'https://api.example.com',
      method: 'GET',
      headers: {},
      queryParams: {}
    },
    response: {
      status: 200,
      headers: {},
      body,
      responseTime: 100
    },
    timestamp: new Date()
  });

  describe('analyze', () => {
    it('should detect list pattern', () => {
      const body = [
        { id: 1, name: 'John' },
        { id: 2, name: 'Jane' }
      ];
      const result = analyzer.analyze(createMockResult(body));

      expect(result.type).toBe('list');
      expect(result.metadata.totalItems).toBe(2);
      expect(result.metadata.hasNested).toBe(true);
    });

    it('should detect paginated pattern', () => {
      const body = {
        page: 1,
        pageSize: 10,
        total: 100,
        items: [
          { id: 1, name: 'Item 1' },
          { id: 2, name: 'Item 2' }
        ]
      };
      const result = analyzer.analyze(createMockResult(body));

      expect(result.type).toBe('paginated');
      expect(result.metadata.totalItems).toBe(100);
    });

    it('should detect statistics pattern', () => {
      const body = {
        count: 100,
        average: 75.5,
        sum: 7550,
        min: 10,
        max: 150
      };
      const result = analyzer.analyze(createMockResult(body));

      expect(result.type).toBe('statistics');
    });

    it('should detect object pattern', () => {
      const body = {
        id: 1,
        name: 'User',
        email: 'user@example.com',
        createdAt: '2024-01-01'
      };
      const result = analyzer.analyze(createMockResult(body));

      expect(result.type).toBe('object');
      expect(result.metadata.hasNested).toBe(false);
    });

    it('should detect text pattern', () => {
      const body = 'Plain text response';
      const result = analyzer.analyze(createMockResult(body));

      expect(result.type).toBe('text');
    });

    it('should detect binary pattern', () => {
      const body = new Blob(['binary data']);
      const result = analyzer.analyze(createMockResult(body));

      expect(result.type).toBe('binary');
    });

    it('should handle null/undefined', () => {
      const result1 = analyzer.analyze(createMockResult(null));
      const result2 = analyzer.analyze(createMockResult(undefined));

      expect(result1.type).toBe('text');
      expect(result2.type).toBe('text');
    });
  });

  describe('detectFieldTypes', () => {
    it('should detect various field types', () => {
      const data = {
        id: 123,
        name: 'John',
        email: 'john@example.com',
        website: 'https://example.com',
        birthDate: '2000-01-01',
        active: true,
        tags: ['tag1', 'tag2'],
        profile: { bio: 'Developer' },
        nullable: null
      };

      const fieldTypes = analyzer.detectFieldTypes(data);

      expect(fieldTypes.id).toBe('number');
      expect(fieldTypes.name).toBe('string');
      expect(fieldTypes.email).toBe('email');
      expect(fieldTypes.website).toBe('url');
      expect(fieldTypes.birthDate).toBe('date');
      expect(fieldTypes.active).toBe('boolean');
      expect(fieldTypes.tags).toBe('array');
      expect(fieldTypes.profile).toBe('object');
      expect(fieldTypes.nullable).toBe('null');
    });

    it('should detect date formats', () => {
      const data = {
        date1: '2024-01-01',
        date2: '2024-01-01T10:30:00Z',
        date3: '01/15/2024',
        notDate: 'just text'
      };

      const fieldTypes = analyzer.detectFieldTypes(data);

      expect(fieldTypes.date1).toBe('date');
      expect(fieldTypes.date2).toBe('date');
      expect(fieldTypes.date3).toBe('date');
      expect(fieldTypes.notDate).toBe('string');
    });
  });

  describe('pattern detection edge cases', () => {
    it('should detect paginated pattern with alternative keys', () => {
      const body = {
        currentPage: 2,
        perPage: 20,
        totalPages: 5,
        data: [{ id: 1 }, { id: 2 }]
      };
      const result = analyzer.analyze(createMockResult(body));

      expect(result.type).toBe('paginated');
    });

    it('should prioritize paginated over statistics when both present', () => {
      const body = {
        page: 1,
        total: 100,
        count: 10,
        items: [{ id: 1 }, { id: 2 }]
      };
      const result = analyzer.analyze(createMockResult(body));

      expect(result.type).toBe('paginated');
    });

    it('should detect object with nested arrays', () => {
      const body = {
        user: 'John',
        posts: [{ id: 1 }, { id: 2 }],
        comments: [{ id: 3 }, { id: 4 }]
      };
      const result = analyzer.analyze(createMockResult(body));

      expect(result.type).toBe('object');
      expect(result.metadata.hasNested).toBe(true);
    });
  });
});