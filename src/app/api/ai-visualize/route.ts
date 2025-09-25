import { NextRequest, NextResponse } from 'next/server';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateText } from 'ai';
import { FeatureAnalyzer } from '@/lib/services/feature-analyzer';
import { TemplateManager } from '@/lib/services/template-manager';

export async function POST(request: NextRequest) {
  try {
    const { responseData, userRequirements, originalUrl } = await request.json();

    if (!responseData) {
      return NextResponse.json(
        { error: 'Response data is required' },
        { status: 400 }
      );
    }

    // Analyze the data structure
    const sampleData = JSON.stringify(responseData, null, 2);
    const dataType = Array.isArray(responseData) ? 'array' : typeof responseData;
    const hasNesting = checkForNesting(responseData);
    const fieldInfo = extractFieldInfo(responseData);

    const prompt = `You are an expert data visualization developer. Your task is to create an HTML page specifically designed to visualize API response data based on its structure and characteristics.

API Response Data:
${sampleData}

Data Structure Analysis:
- Type: ${dataType}
- Has nested structures: ${hasNesting}
- Field information: ${fieldInfo}

User's Visualization Focus: ${userRequirements || '自动根据数据特征选择最合适的可视化方式'}

CORE OBJECTIVE: Create a data-focused visualization that makes the API response easy to understand and analyze.

Requirements:
1. **Data-First Approach**: The visualization should be designed around the data structure, not aesthetics
2. **Automatic Layout Selection**: Based on data type and structure:
   - Arrays of objects → Data tables with sorting/filtering
   - Nested objects → Hierarchical tree or grouped sections
   - Time series → Timeline or chronological display
   - Statistics/metrics → Dashboard with key metrics highlighted
   - Mixed data → Multi-panel layout showing different aspects
3. **Key Information Highlighting**: Automatically identify and emphasize important fields
4. **Data Relationships**: Show connections between related data points
5. **Technical Implementation**:
   - Use Tailwind CSS from CDN for styling
   - Expect data via window.injectedData
   - Include search/filter capabilities where appropriate
   - Add data export functionality
   - Handle missing or malformed data gracefully
   - Responsive design
6. **User-Specified Focus**: ${userRequirements ? `Pay special attention to: ${userRequirements}` : 'Focus on the most meaningful aspects of the data'}

Create a complete, self-contained HTML page that serves as a specialized tool for visualizing THIS specific API response data.

Return ONLY the complete HTML code, no explanation or markdown formatting.`;

    // Configure OpenRouter client
    const openRouter = createOpenAICompatible({
      name: 'openrouter',
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY,
      headers: {
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'API Result Visualizer',
      },
    });

    const { text: htmlContent } = await generateText({
      model: openRouter('anthropic/claude-sonnet-4'),
      prompt,
      maxTokens: 4000,
    });

    // Clean up the HTML content - remove markdown code blocks if present
    const cleanedHtml = htmlContent
      .replace(/^```html\n?/, '')  // Remove starting ```html
      .replace(/\n?```$/, '')      // Remove ending ```
      .trim();

    // Automatically save the generated visualization as a template
    try {
      const featureAnalyzer = new FeatureAnalyzer();
      const templateManager = new TemplateManager();

      // Create a mock RequestResult for feature analysis
      const mockResult = {
        request: { url: originalUrl || 'http://unknown.com/api', method: 'POST', headers: {} },
        response: {
          status: 200,
          statusText: 'OK',
          headers: {},
          body: responseData,
          responseTime: 0
        }
      };

      const feature = featureAnalyzer.analyzeFeatures(mockResult);
      const templateName = `AI_${dataType}_${Date.now()}`;

      const template = {
        id: `ai_generated_${feature.id}_${Date.now()}`,
        featureId: feature.id,
        name: templateName,
        description: `AI-generated visualization for ${fieldInfo}${userRequirements ? `. User requested: ${userRequirements.slice(0, 100)}` : ''}`,
        htmlTemplate: cleanedHtml,
        createdAt: new Date(),
        usageCount: 1,
        feature
      };

      await templateManager.saveTemplate(template);
      console.log(`Saved AI template: ${templateName} (Feature ID: ${feature.id})`);
    } catch (saveError) {
      console.warn('Failed to save AI template:', saveError);
      // Don't fail the request if template saving fails
    }

    return NextResponse.json({
      htmlContent: cleanedHtml,
      feature: {
        dataType,
        hasNesting,
        fieldInfo,
        sampleData: responseData
      }
    });

  } catch (error) {
    console.error('AI visualization error:', error);

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to generate AI visualization' },
      { status: 500 }
    );
  }
}

function checkForNesting(data: any, depth = 0): boolean {
  if (depth > 2) return true; // Avoid infinite recursion

  if (Array.isArray(data)) {
    return data.some(item =>
      typeof item === 'object' && item !== null && checkForNesting(item, depth + 1)
    );
  }

  if (typeof data === 'object' && data !== null) {
    return Object.values(data).some(value =>
      (typeof value === 'object' && value !== null) || Array.isArray(value)
    );
  }

  return false;
}

function extractFieldInfo(data: any): string {
  if (Array.isArray(data)) {
    if (data.length === 0) return 'Empty array';

    const firstItem = data[0];
    if (typeof firstItem === 'object' && firstItem !== null) {
      const fields = Object.keys(firstItem);
      return `Array of objects with fields: ${fields.slice(0, 10).join(', ')}${fields.length > 10 ? '...' : ''}`;
    }

    return `Array of ${typeof firstItem}s (${data.length} items)`;
  }

  if (typeof data === 'object' && data !== null) {
    const fields = Object.keys(data);
    const fieldTypes = fields.map(field => {
      const value = data[field];
      const type = Array.isArray(value) ? 'array' : typeof value;
      return `${field}:${type}`;
    });

    return `Object with fields: ${fieldTypes.slice(0, 10).join(', ')}${fieldTypes.length > 10 ? '...' : ''}`;
  }

  return `Single ${typeof data} value`;
}