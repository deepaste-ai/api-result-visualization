import { ParsedRequest, RequestResult, VisualizationConfig, DataPattern } from '@/types';
import { FeatureAnalyzer } from './feature-analyzer';
import { TemplateManager, VisualizationTemplate } from './template-manager';

export interface EnhancedVisualizationConfig extends VisualizationConfig {
  templateMatch?: {
    template: VisualizationTemplate;
    similarity: number;
    isExactMatch: boolean;
  };
  hasCustomTemplate: boolean;
}

export class EnhancedVisualizationGenerator {
  private featureAnalyzer: FeatureAnalyzer;
  private templateManager: TemplateManager;

  constructor() {
    this.featureAnalyzer = new FeatureAnalyzer();
    this.templateManager = new TemplateManager();
  }

  async generate(
    request: ParsedRequest,
    response: RequestResult,
    pattern: DataPattern
  ): Promise<EnhancedVisualizationConfig> {
    // Analyze response features
    const feature = this.featureAnalyzer.analyzeFeatures(response);

    // Try to find matching template
    const matchingTemplate = this.templateManager.findBestMatchingTemplate(feature);

    if (matchingTemplate) {
      return {
        ...this.generateConfigFromTemplate(matchingTemplate),
        templateMatch: {
          template: matchingTemplate,
          similarity: this.calculateSimilarity(feature, matchingTemplate.feature),
          isExactMatch: feature.id === matchingTemplate.featureId
        },
        hasCustomTemplate: true
      };
    }

    // Fallback to original generation logic
    return {
      ...await this.generateFallbackVisualization(pattern),
      hasCustomTemplate: false
    };
  }

  async generateAIVisualization(
    request: ParsedRequest,
    response: RequestResult,
    userRequirements?: string
  ): Promise<{ htmlContent: string; feature: any }> {
    const feature = this.featureAnalyzer.analyzeFeatures(response);

    // This will be replaced with actual AI generation
    const htmlContent = await this.generateHTMLWithAI(feature, userRequirements);

    // Save as template for future use
    const template: VisualizationTemplate = {
      id: `ai_${Date.now()}`,
      featureId: feature.id,
      name: `AI Generated - ${new Date().toISOString().split('T')[0]}`,
      description: userRequirements || 'AI generated visualization',
      htmlTemplate: htmlContent,
      createdAt: new Date(),
      usageCount: 1,
      feature
    };

    await this.templateManager.saveTemplate(template);

    return { htmlContent, feature };
  }

  private generateConfigFromTemplate(template: VisualizationTemplate): VisualizationConfig {
    return {
      type: 'custom_template',
      layout: {
        type: 'html_template',
        templateId: template.id,
        htmlContent: template.htmlTemplate
      },
      components: [
        {
          type: 'html-renderer',
          position: 'main'
        }
      ],
      interactions: ['view', 'export']
    };
  }

  private async generateFallbackVisualization(pattern: DataPattern): Promise<VisualizationConfig> {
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

  private async generateHTMLWithAI(feature: any, userRequirements?: string): Promise<string> {
    // Mock implementation - will be replaced with actual AI SDK call
    const sampleData = JSON.stringify(feature.sampleData, null, 2);

    const prompt = `
Create an HTML visualization for the following data structure:

Data Sample:
${sampleData}

Data Patterns: ${feature.patterns.join(', ')}
Field Count: ${feature.fieldCount}
Data Type: ${feature.dataType}
Has Nesting: ${feature.hasNesting}
Common Fields: ${feature.commonFields.join(', ')}

${userRequirements ? `User Requirements: ${userRequirements}` : ''}

Please create a complete HTML page with:
1. Modern, responsive design using Tailwind CSS
2. Interactive elements where appropriate
3. Professional styling
4. A script that expects data to be injected via window.injectedData
5. Proper error handling for missing data

The HTML should be self-contained and work without external dependencies except Tailwind CSS from CDN.
`;

    // For now, return a generic template - this will be replaced with AI generation
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Generated Visualization</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-50 p-8">
    <div class="max-w-6xl mx-auto">
        <div class="bg-white rounded-lg shadow-lg p-6">
            <h1 class="text-3xl font-bold mb-6">AI Generated Visualization</h1>

            <div class="mb-6">
                <p class="text-gray-600">This visualization was generated based on your data structure and requirements.</p>
            </div>

            <div id="dataContainer" class="space-y-4"></div>
        </div>
    </div>

    <script>
        window.onload = function() {
            const data = window.injectedData;
            if (!data) {
                document.getElementById('dataContainer').innerHTML =
                    '<p class="text-red-500">No data available</p>';
                return;
            }

            const container = document.getElementById('dataContainer');

            if (Array.isArray(data)) {
                container.innerHTML = '<h2 class="text-xl font-semibold mb-4">Data Items (' + data.length + ')</h2>';
                const itemsHtml = data.map((item, index) =>
                    '<div class="bg-gray-50 p-4 rounded-lg mb-2">' +
                    '<h3 class="font-medium mb-2">Item ' + (index + 1) + '</h3>' +
                    '<pre class="text-sm text-gray-700">' + JSON.stringify(item, null, 2) + '</pre>' +
                    '</div>'
                ).join('');
                container.innerHTML += itemsHtml;
            } else if (typeof data === 'object') {
                container.innerHTML = '<h2 class="text-xl font-semibold mb-4">Data Object</h2>';
                container.innerHTML += '<pre class="bg-gray-50 p-4 rounded-lg text-sm">' +
                    JSON.stringify(data, null, 2) + '</pre>';
            } else {
                container.innerHTML = '<h2 class="text-xl font-semibold mb-4">Data Value</h2>';
                container.innerHTML += '<div class="bg-gray-50 p-4 rounded-lg">' + String(data) + '</div>';
            }
        };
    </script>
</body>
</html>
    `;
  }

  private calculateSimilarity(feature1: any, feature2: any): number {
    // Use the same similarity calculation as TemplateManager
    let score = 0;
    let maxScore = 0;

    // Data type similarity
    maxScore += 0.3;
    if (feature1.dataType === feature2.dataType) {
      score += 0.3;
    }

    // Pattern similarity
    maxScore += 0.4;
    const commonPatterns = feature1.patterns.filter((p: string) => feature2.patterns.includes(p));
    score += (commonPatterns.length / Math.max(feature1.patterns.length, feature2.patterns.length)) * 0.4;

    // Field count similarity
    maxScore += 0.2;
    const fieldCountSimilarity = 1 - Math.abs(feature1.fieldCount - feature2.fieldCount) / Math.max(feature1.fieldCount, feature2.fieldCount, 1);
    score += fieldCountSimilarity * 0.2;

    // Nesting similarity
    maxScore += 0.1;
    if (feature1.hasNesting === feature2.hasNesting) {
      score += 0.1;
    }

    return score / maxScore;
  }

  // Fallback visualization methods (same as original)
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