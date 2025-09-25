import { RequestResult } from '@/types';
import crypto from 'crypto';

export interface ResponseFeature {
  id: string;
  schema: any;
  patterns: string[];
  sampleData: any;
  fieldCount: number;
  dataType: 'array' | 'object' | 'primitive';
  hasNesting: boolean;
  commonFields: string[];
}

export class FeatureAnalyzer {
  generateFeatureId(result: RequestResult): string {
    // Extract base URL without parameters + HTTP method for feature matching
    const url = new URL(result.request.url);
    const baseUrl = `${url.protocol}//${url.hostname}${url.pathname}`;
    const featureKey = `${result.request.method.toUpperCase()}:${baseUrl}`;
    return crypto.createHash('md5').update(featureKey).digest('hex').substring(0, 16);
  }

  analyzeFeatures(result: RequestResult): ResponseFeature {
    const response = result.response.body;
    const schema = this.extractSchema(response);
    const patterns = this.detectPatterns(response);

    return {
      id: this.generateFeatureId(result),
      schema,
      patterns,
      sampleData: this.createSampleData(response),
      fieldCount: this.countFields(response),
      dataType: this.getDataType(response),
      hasNesting: this.hasNestedStructure(response),
      commonFields: this.extractCommonFields(response)
    };
  }

  private extractSchema(data: any, depth = 0): any {
    if (depth > 3) return 'deep_nested';

    if (data === null || data === undefined) return 'null';

    if (Array.isArray(data)) {
      if (data.length === 0) return { type: 'array', items: 'empty' };
      const itemSchemas = data.slice(0, 3).map(item => this.extractSchema(item, depth + 1));
      const merged = this.mergeSchemas(itemSchemas);
      return { type: 'array', items: merged };
    }

    if (typeof data === 'object') {
      const schema: any = { type: 'object', properties: {} };
      for (const [key, value] of Object.entries(data)) {
        schema.properties[key] = this.extractSchema(value, depth + 1);
      }
      return schema;
    }

    return typeof data;
  }

  private mergeSchemas(schemas: any[]): any {
    if (schemas.length === 0) return 'unknown';
    if (schemas.length === 1) return schemas[0];

    const first = schemas[0];
    if (typeof first === 'string') {
      return schemas.every(s => s === first) ? first : 'mixed';
    }

    if (first?.type === 'object') {
      const merged: any = { type: 'object', properties: {} };
      const allKeys = new Set<string>();

      schemas.forEach(schema => {
        if (schema?.type === 'object' && schema.properties) {
          Object.keys(schema.properties).forEach(key => allKeys.add(key));
        }
      });

      allKeys.forEach(key => {
        const keySchemas = schemas
          .filter(s => s?.type === 'object' && s.properties?.[key])
          .map(s => s.properties[key]);

        if (keySchemas.length > 0) {
          merged.properties[key] = this.mergeSchemas(keySchemas);
        }
      });

      return merged;
    }

    return 'mixed';
  }

  private detectPatterns(data: any): string[] {
    const patterns: string[] = [];

    if (Array.isArray(data)) {
      patterns.push('array_root');
      if (data.length > 0 && typeof data[0] === 'object') {
        patterns.push('object_array');

        const hasId = data.some(item => 'id' in item || '_id' in item);
        if (hasId) patterns.push('has_identifiers');

        const hasTimestamp = data.some(item =>
          Object.keys(item).some(key =>
            key.toLowerCase().includes('time') ||
            key.toLowerCase().includes('date') ||
            key.toLowerCase().includes('created') ||
            key.toLowerCase().includes('updated')
          )
        );
        if (hasTimestamp) patterns.push('has_timestamps');
      }
    }

    if (typeof data === 'object' && !Array.isArray(data) && data !== null) {
      patterns.push('object_root');

      const keys = Object.keys(data);
      const hasListField = keys.some(key => Array.isArray(data[key]));
      if (hasListField) patterns.push('contains_arrays');

      const paginationKeys = ['page', 'pageSize', 'total', 'totalPages', 'hasNext', 'hasPrevious'];
      const hasPagination = paginationKeys.some(key => key in data);
      if (hasPagination) patterns.push('pagination_wrapper');

      const metricKeys = ['count', 'sum', 'average', 'min', 'max', 'total'];
      const hasMetrics = metricKeys.some(key => key in data && typeof data[key] === 'number');
      if (hasMetrics) patterns.push('contains_metrics');

      const statusFields = ['status', 'success', 'error', 'message'];
      const hasStatus = statusFields.some(key => key in data);
      if (hasStatus) patterns.push('has_status');
    }

    return patterns;
  }

  private createSampleData(data: any): any {
    if (Array.isArray(data)) {
      return data.slice(0, 2); // Keep first 2 items as sample
    }

    if (typeof data === 'object' && data !== null) {
      const sample: any = {};
      const keys = Object.keys(data).slice(0, 5); // Keep first 5 keys

      keys.forEach(key => {
        const value = data[key];
        if (Array.isArray(value)) {
          sample[key] = value.slice(0, 2);
        } else if (typeof value === 'object' && value !== null) {
          sample[key] = this.createSampleData(value);
        } else {
          sample[key] = value;
        }
      });

      return sample;
    }

    return data;
  }

  private countFields(data: any): number {
    if (Array.isArray(data)) {
      if (data.length === 0) return 0;
      return this.countFields(data[0]);
    }

    if (typeof data === 'object' && data !== null) {
      return Object.keys(data).length;
    }

    return 1;
  }

  private getDataType(data: any): 'array' | 'object' | 'primitive' {
    if (Array.isArray(data)) return 'array';
    if (typeof data === 'object' && data !== null) return 'object';
    return 'primitive';
  }

  private hasNestedStructure(data: any): boolean {
    if (Array.isArray(data)) {
      return data.some(item =>
        typeof item === 'object' && item !== null &&
        Object.values(item).some(value =>
          typeof value === 'object' && value !== null
        )
      );
    }

    if (typeof data === 'object' && data !== null) {
      return Object.values(data).some(value =>
        typeof value === 'object' && value !== null
      );
    }

    return false;
  }

  private extractCommonFields(data: any): string[] {
    if (Array.isArray(data) && data.length > 0) {
      if (typeof data[0] === 'object' && data[0] !== null) {
        const firstKeys = new Set(Object.keys(data[0]));
        const commonKeys = Array.from(firstKeys).filter(key =>
          data.every(item =>
            typeof item === 'object' && item !== null && key in item
          )
        );
        return commonKeys.slice(0, 10); // Limit to 10 most common fields
      }
    }

    if (typeof data === 'object' && data !== null) {
      return Object.keys(data).slice(0, 10);
    }

    return [];
  }
}