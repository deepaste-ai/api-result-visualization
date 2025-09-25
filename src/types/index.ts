export interface ParsedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: any;
  queryParams?: Record<string, string>;
}

export interface RequestResult {
  request: ParsedRequest;
  response: {
    status: number;
    headers: Record<string, string>;
    body: any;
    responseTime: number;
  };
  timestamp: Date;
}

export type DataPatternType = 'list' | 'object' | 'paginated' | 'statistics' | 'text' | 'binary';

export interface DataPattern {
  type: DataPatternType;
  structure: any;
  metadata: {
    totalItems?: number;
    hasNested?: boolean;
    fieldTypes?: Record<string, string>;
  };
}

export interface VisualizationConfig {
  type: string;
  layout: any;
  components: any[];
  interactions: any[];
}

// AI Visualization Versioning
export interface AIVisualizationVersion {
  id: string;
  name: string;
  htmlContent: string;
  createdAt: Date;
  requirements?: string; // The user requirements that generated this version
}

export interface AIVisualizationVersions {
  versions: AIVisualizationVersion[];
  activeVersionId: string | null;
  featureId: string; // The feature ID this belongs to (for localStorage key)
}