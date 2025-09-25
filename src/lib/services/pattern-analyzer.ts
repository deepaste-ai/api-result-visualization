import { DataPattern, DataPatternType, RequestResult } from '@/types';

export class PatternAnalyzer {
  analyze(result: RequestResult): DataPattern {
    const { body } = result.response;

    if (body === null || body === undefined) {
      return this.createPattern('text', body, {});
    }

    if (typeof body === 'string') {
      return this.createPattern('text', body, {});
    }

    if (body instanceof Blob) {
      return this.createPattern('binary', body, {});
    }

    if (Array.isArray(body)) {
      return this.analyzeArrayPattern(body);
    }

    if (typeof body === 'object') {
      return this.analyzeObjectPattern(body);
    }

    return this.createPattern('text', body, {});
  }

  private analyzeArrayPattern(data: any[]): DataPattern {
    const fieldTypes = data.length > 0 ? this.detectFieldTypes(data[0]) : {};

    return this.createPattern('list', data, {
      totalItems: data.length,
      hasNested: data.some(item => typeof item === 'object' && item !== null),
      fieldTypes
    });
  }

  private analyzeObjectPattern(data: any): DataPattern {
    if (this.isPaginatedPattern(data)) {
      return this.createPattern('paginated', data, {
        totalItems: data.total || data.totalItems || data.count || 0,
        hasNested: true,
        fieldTypes: this.detectFieldTypes(data)
      });
    }

    if (this.isStatisticsPattern(data)) {
      return this.createPattern('statistics', data, {
        fieldTypes: this.detectFieldTypes(data)
      });
    }

    const hasListField = Object.values(data).some(value => Array.isArray(value));

    return this.createPattern('object', data, {
      hasNested: hasListField,
      fieldTypes: this.detectFieldTypes(data)
    });
  }

  private isPaginatedPattern(data: any): boolean {
    const paginationKeys = ['page', 'pageSize', 'total', 'totalPages', 'currentPage', 'perPage', 'next', 'previous', 'hasNext', 'hasPrevious'];
    const dataKeys = ['items', 'data', 'results', 'records'];

    const hasPaginationKey = paginationKeys.some(key => key in data);
    const hasDataKey = dataKeys.some(key => key in data && Array.isArray(data[key]));

    return hasPaginationKey && hasDataKey;
  }

  private isStatisticsPattern(data: any): boolean {
    const statsKeys = ['count', 'sum', 'average', 'mean', 'median', 'min', 'max', 'total', 'percentage'];
    const keys = Object.keys(data);

    const statsKeyCount = keys.filter(key =>
      statsKeys.some(statKey => key.toLowerCase().includes(statKey))
    ).length;

    const numberFieldCount = keys.filter(key => typeof data[key] === 'number').length;

    return statsKeyCount >= 2 || (numberFieldCount / keys.length) > 0.6;
  }

  detectFieldTypes(data: any): Record<string, string> {
    if (!data || typeof data !== 'object') {
      return {};
    }

    const types: Record<string, string> = {};

    Object.entries(data).forEach(([key, value]) => {
      types[key] = this.getFieldType(value);
    });

    return types;
  }

  private getFieldType(value: any): string {
    if (value === null || value === undefined) {
      return 'null';
    }

    if (Array.isArray(value)) {
      return 'array';
    }

    const type = typeof value;

    if (type === 'string') {
      if (this.isDateString(value)) {
        return 'date';
      }
      if (this.isUrlString(value)) {
        return 'url';
      }
      if (this.isEmailString(value)) {
        return 'email';
      }
    }

    return type;
  }

  private isDateString(value: string): boolean {
    const datePatterns = [
      /^\d{4}-\d{2}-\d{2}$/,
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/,
      /^\d{2}\/\d{2}\/\d{4}$/
    ];

    return datePatterns.some(pattern => pattern.test(value)) || !isNaN(Date.parse(value));
  }

  private isUrlString(value: string): boolean {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  }

  private isEmailString(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  private createPattern(type: DataPatternType, structure: any, metadata: any): DataPattern {
    return {
      type,
      structure,
      metadata
    };
  }
}