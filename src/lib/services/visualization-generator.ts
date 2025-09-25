import { ParsedRequest, RequestResult, VisualizationConfig, DataPattern } from '@/types';

export class VisualizationGenerator {
  async generate(
    request: ParsedRequest,
    response: RequestResult,
    pattern: DataPattern
  ): Promise<VisualizationConfig> {
    const { type } = pattern;

    switch (type) {
      case 'list':
        return this.generateListVisualization(pattern);
      case 'paginated':
        return this.generatePaginatedVisualization(pattern);
      case 'object':
        return this.generateObjectVisualization(pattern);
      case 'statistics':
        return this.generateStatisticsVisualization(pattern);
      case 'text':
        return this.generateTextVisualization(pattern);
      case 'binary':
        return this.generateBinaryVisualization(pattern);
      default:
        return this.generateDefaultVisualization(pattern);
    }
  }

  private generateListVisualization(pattern: DataPattern): VisualizationConfig {
    const hasComplexItems = pattern.metadata.hasNested;

    return {
      type: 'list',
      layout: {
        type: hasComplexItems ? 'table' : 'cards',
        columns: this.extractColumns(pattern),
        sortable: true,
        filterable: true
      },
      components: [
        {
          type: 'search-bar',
          position: 'top'
        },
        {
          type: hasComplexItems ? 'data-table' : 'card-grid',
          position: 'main'
        },
        {
          type: 'item-count',
          position: 'bottom'
        }
      ],
      interactions: ['sort', 'filter', 'search', 'export']
    };
  }

  private generatePaginatedVisualization(pattern: DataPattern): VisualizationConfig {
    return {
      type: 'paginated',
      layout: {
        type: 'table-with-pagination',
        columns: this.extractColumns(pattern),
        pageSize: 10
      },
      components: [
        {
          type: 'search-bar',
          position: 'top'
        },
        {
          type: 'data-table',
          position: 'main'
        },
        {
          type: 'pagination',
          position: 'bottom'
        }
      ],
      interactions: ['sort', 'filter', 'search', 'paginate', 'export']
    };
  }

  private generateObjectVisualization(pattern: DataPattern): VisualizationConfig {
    return {
      type: 'object',
      layout: {
        type: 'detail-view',
        sections: this.groupFields(pattern)
      },
      components: [
        {
          type: 'breadcrumb',
          position: 'top'
        },
        {
          type: 'property-list',
          position: 'main'
        },
        {
          type: 'action-bar',
          position: 'bottom'
        }
      ],
      interactions: ['copy', 'export', 'expand-collapse']
    };
  }

  private generateStatisticsVisualization(pattern: DataPattern): VisualizationConfig {
    const chartType = this.selectChartType(pattern);

    return {
      type: 'statistics',
      layout: {
        type: 'dashboard',
        grid: '2x2'
      },
      components: [
        {
          type: 'stat-cards',
          position: 'top'
        },
        {
          type: chartType,
          position: 'main'
        },
        {
          type: 'summary-table',
          position: 'bottom'
        }
      ],
      interactions: ['hover-details', 'export', 'time-range-selector']
    };
  }

  private generateTextVisualization(pattern: DataPattern): VisualizationConfig {
    return {
      type: 'text',
      layout: {
        type: 'simple',
        format: 'pre-formatted'
      },
      components: [
        {
          type: 'text-viewer',
          position: 'main'
        },
        {
          type: 'copy-button',
          position: 'top-right'
        }
      ],
      interactions: ['copy', 'search', 'wrap-toggle']
    };
  }

  private generateBinaryVisualization(pattern: DataPattern): VisualizationConfig {
    return {
      type: 'binary',
      layout: {
        type: 'download-view'
      },
      components: [
        {
          type: 'file-info',
          position: 'main'
        },
        {
          type: 'download-button',
          position: 'center'
        }
      ],
      interactions: ['download', 'preview']
    };
  }

  private generateDefaultVisualization(pattern: DataPattern): VisualizationConfig {
    return {
      type: 'default',
      layout: {
        type: 'json-viewer'
      },
      components: [
        {
          type: 'json-tree',
          position: 'main'
        },
        {
          type: 'copy-button',
          position: 'top-right'
        }
      ],
      interactions: ['expand-collapse', 'copy', 'search']
    };
  }

  private extractColumns(pattern: DataPattern): string[] {
    if (pattern.structure && Array.isArray(pattern.structure) && pattern.structure.length > 0) {
      const firstItem = pattern.structure[0];
      if (typeof firstItem === 'object' && firstItem !== null) {
        return Object.keys(firstItem).slice(0, 10);
      }
    }

    if (pattern.structure && typeof pattern.structure === 'object') {
      const dataField = ['items', 'data', 'results'].find(key =>
        pattern.structure[key] && Array.isArray(pattern.structure[key])
      );

      if (dataField && pattern.structure[dataField].length > 0) {
        const firstItem = pattern.structure[dataField][0];
        if (typeof firstItem === 'object' && firstItem !== null) {
          return Object.keys(firstItem).slice(0, 10);
        }
      }
    }

    return [];
  }

  private groupFields(pattern: DataPattern): any[] {
    const fieldTypes = pattern.metadata.fieldTypes || {};
    const groups: any[] = [];

    const basicFields = Object.entries(fieldTypes)
      .filter(([_, type]) => ['string', 'number', 'boolean'].includes(type))
      .map(([key]) => key);

    const dateFields = Object.entries(fieldTypes)
      .filter(([_, type]) => type === 'date')
      .map(([key]) => key);

    const complexFields = Object.entries(fieldTypes)
      .filter(([_, type]) => ['object', 'array'].includes(type))
      .map(([key]) => key);

    if (basicFields.length > 0) {
      groups.push({ title: 'Basic Information', fields: basicFields });
    }

    if (dateFields.length > 0) {
      groups.push({ title: 'Dates', fields: dateFields });
    }

    if (complexFields.length > 0) {
      groups.push({ title: 'Related Data', fields: complexFields });
    }

    return groups;
  }

  private selectChartType(pattern: DataPattern): string {
    const fieldTypes = pattern.metadata.fieldTypes || {};
    const fieldCount = Object.keys(fieldTypes).length;
    const numberFields = Object.values(fieldTypes).filter(type => type === 'number').length;

    if (numberFields >= 3 && fieldCount <= 6) {
      return 'bar-chart';
    } else if (numberFields >= 2 && fieldCount <= 4) {
      return 'pie-chart';
    } else if (numberFields >= 5) {
      return 'line-chart';
    } else {
      return 'summary-stats';
    }
  }
}