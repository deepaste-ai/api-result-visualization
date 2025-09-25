import { ResponseFeature } from './feature-analyzer';
import fs from 'fs/promises';
import path from 'path';

export interface VisualizationTemplate {
  id: string;
  featureId: string;
  name: string;
  description: string;
  htmlTemplate: string;
  createdAt: Date;
  usageCount: number;
  feature: ResponseFeature;
}

export class TemplateManager {
  private templates: Map<string, VisualizationTemplate> = new Map();
  private readonly templatesDir = path.join(process.cwd(), 'data', 'templates');

  constructor() {
    this.loadBuiltinTemplates();
    // Load templates asynchronously, don't wait for it in constructor
    this.loadFromStorage().catch(console.error);
  }

  async saveTemplate(template: VisualizationTemplate): Promise<void> {
    this.templates.set(template.featureId, template);
    await this.saveToStorage();
  }

  findTemplateByFeatureId(featureId: string): VisualizationTemplate | null {
    return this.templates.get(featureId) || null;
  }

  findBestMatchingTemplate(feature: ResponseFeature): VisualizationTemplate | null {
    // Exact match first
    const exactMatch = this.templates.get(feature.id);
    if (exactMatch) {
      exactMatch.usageCount++;
      return exactMatch;
    }

    // Pattern-based matching
    const candidates = Array.from(this.templates.values()).filter(template => {
      return this.calculateSimilarity(feature, template.feature) > 0.7;
    });

    if (candidates.length > 0) {
      // Sort by similarity and usage count
      const best = candidates.sort((a, b) => {
        const similarityA = this.calculateSimilarity(feature, a.feature);
        const similarityB = this.calculateSimilarity(feature, b.feature);
        if (similarityA !== similarityB) return similarityB - similarityA;
        return b.usageCount - a.usageCount;
      })[0];

      best.usageCount++;
      return best;
    }

    return null;
  }

  private calculateSimilarity(feature1: ResponseFeature, feature2: ResponseFeature): number {
    let score = 0;
    let maxScore = 0;

    // Data type similarity
    maxScore += 0.3;
    if (feature1.dataType === feature2.dataType) {
      score += 0.3;
    }

    // Pattern similarity
    maxScore += 0.4;
    const commonPatterns = feature1.patterns.filter(p => feature2.patterns.includes(p));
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

  getAllTemplates(): VisualizationTemplate[] {
    return Array.from(this.templates.values());
  }

  async deleteTemplate(featureId: string): Promise<boolean> {
    const deleted = this.templates.delete(featureId);
    if (deleted) {
      await this.saveToStorage();
    }
    return deleted;
  }

  private loadBuiltinTemplates(): void {
    // Load some predefined templates for common patterns
    this.addBuiltinTemplate('user_list', {
      id: 'builtin_user_list',
      patterns: ['array_root', 'object_array', 'has_identifiers'],
      dataType: 'array',
      fieldCount: 5,
      hasNesting: false,
      commonFields: ['id', 'name', 'email'],
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: 'number',
            name: 'string',
            email: 'string'
          }
        }
      },
      sampleData: [
        { id: 1, name: 'John Doe', email: 'john@example.com' },
        { id: 2, name: 'Jane Doe', email: 'jane@example.com' }
      ]
    }, `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>User List</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-50 p-8">
    <div class="max-w-4xl mx-auto">
        <h1 class="text-3xl font-bold mb-6">Users</h1>
        <div class="bg-white rounded-lg shadow overflow-hidden">
            <table class="min-w-full divide-y divide-gray-200" id="userTable">
                <thead class="bg-gray-50">
                    <tr>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-200" id="userTableBody">
                </tbody>
            </table>
        </div>
    </div>

    <script>
        window.onload = function() {
            const data = window.injectedData;
            if (!data || !Array.isArray(data)) return;

            const tbody = document.getElementById('userTableBody');
            tbody.innerHTML = data.map(user => \`
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">\${user.id || 'N/A'}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">\${user.name || 'N/A'}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">\${user.email || 'N/A'}</td>
                </tr>
            \`).join('');
        };
    </script>
</body>
</html>
    `);

    this.addBuiltinTemplate('api_response', {
      id: 'builtin_api_response',
      patterns: ['object_root', 'has_status'],
      dataType: 'object',
      fieldCount: 3,
      hasNesting: true,
      commonFields: ['success', 'message', 'data'],
      schema: {
        type: 'object',
        properties: {
          success: 'boolean',
          message: 'string',
          data: 'object'
        }
      },
      sampleData: {
        success: true,
        message: 'Request successful',
        data: {}
      }
    }, `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>API Response</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-50 p-8">
    <div class="max-w-4xl mx-auto">
        <div class="bg-white rounded-lg shadow-lg p-6">
            <div class="mb-6">
                <div class="flex items-center space-x-2">
                    <div id="statusIndicator" class="w-4 h-4 rounded-full"></div>
                    <h1 class="text-2xl font-bold" id="statusText">API Response</h1>
                </div>
                <p id="messageText" class="text-gray-600 mt-2"></p>
            </div>

            <div class="border-t pt-6">
                <h2 class="text-lg font-semibold mb-4">Response Data</h2>
                <pre id="dataContainer" class="bg-gray-50 p-4 rounded-lg overflow-x-auto text-sm"></pre>
            </div>
        </div>
    </div>

    <script>
        window.onload = function() {
            const data = window.injectedData;
            if (!data) return;

            const statusIndicator = document.getElementById('statusIndicator');
            const statusText = document.getElementById('statusText');
            const messageText = document.getElementById('messageText');
            const dataContainer = document.getElementById('dataContainer');

            const isSuccess = data.success || data.status === 'success' || data.status === 'ok';

            statusIndicator.className = isSuccess
                ? 'w-4 h-4 rounded-full bg-green-500'
                : 'w-4 h-4 rounded-full bg-red-500';

            statusText.textContent = isSuccess ? 'Success' : 'Error';
            messageText.textContent = data.message || data.error || 'No message provided';

            const responseData = data.data || data;
            dataContainer.textContent = JSON.stringify(responseData, null, 2);
        };
    </script>
</body>
</html>
    `);
  }

  private addBuiltinTemplate(name: string, feature: Omit<ResponseFeature, 'id'>, html: string): void {
    const template: VisualizationTemplate = {
      id: `builtin_${name}`,
      featureId: feature.id,
      name: name.replace('_', ' ').split(' ').map(word =>
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' '),
      description: `Built-in template for ${name.replace('_', ' ')} pattern`,
      htmlTemplate: html,
      createdAt: new Date(),
      usageCount: 0,
      feature: feature as ResponseFeature
    };

    this.templates.set(template.featureId, template);
  }

  private async saveToStorage(): Promise<void> {
    try {
      // Ensure templates directory exists
      await fs.mkdir(this.templatesDir, { recursive: true });

      const templatesArray = Array.from(this.templates.values());
      const templatesFile = path.join(this.templatesDir, 'templates.json');

      await fs.writeFile(templatesFile, JSON.stringify(templatesArray, null, 2), 'utf-8');
      console.log(`Saved ${templatesArray.length} templates to ${templatesFile}`);
    } catch (error) {
      console.error('Failed to save templates to file:', error);
    }
  }

  private async loadFromStorage(): Promise<void> {
    try {
      const templatesFile = path.join(this.templatesDir, 'templates.json');

      try {
        const stored = await fs.readFile(templatesFile, 'utf-8');
        const templates = JSON.parse(stored) as VisualizationTemplate[];

        templates.forEach(template => {
          // Convert date strings back to Date objects
          template.createdAt = new Date(template.createdAt);
          this.templates.set(template.featureId, template);
        });

        console.log(`Loaded ${templates.length} templates from ${templatesFile}`);
      } catch (readError: any) {
        if (readError.code === 'ENOENT') {
          console.log('Templates file does not exist yet, starting with builtin templates only');
        } else {
          throw readError;
        }
      }
    } catch (error) {
      console.error('Failed to load templates from file:', error);
    }
  }
}