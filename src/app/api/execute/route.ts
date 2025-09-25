import { NextRequest, NextResponse } from 'next/server';
import { CurlParser } from '@/lib/services/curl-parser';
import { RequestExecutor } from '@/lib/services/request-executor';
import { PatternAnalyzer } from '@/lib/services/pattern-analyzer';
import { EnhancedVisualizationGenerator } from '@/lib/services/enhanced-visualization-generator';
import { FeatureAnalyzer } from '@/lib/services/feature-analyzer';
import { TemplateManager } from '@/lib/services/template-manager';

export async function POST(request: NextRequest) {
  try {
    const { curl } = await request.json();

    if (!curl) {
      return NextResponse.json(
        { error: 'cURL command is required' },
        { status: 400 }
      );
    }

    const parser = new CurlParser();
    const executor = new RequestExecutor();
    const analyzer = new PatternAnalyzer();
    const generator = new EnhancedVisualizationGenerator();
    const featureAnalyzer = new FeatureAnalyzer();
    const templateManager = new TemplateManager();

    const parsedRequest = parser.parse(curl);

    const result = await executor.execute(parsedRequest);

    const pattern = analyzer.analyze(result);

    const visualization = await generator.generate(
      parsedRequest,
      result,
      pattern
    );

    // Check for existing templates
    let matchedTemplate = null;
    try {
      const feature = featureAnalyzer.analyzeFeatures(result);
      matchedTemplate = templateManager.findBestMatchingTemplate(feature);

      if (matchedTemplate) {
        console.log(`Found matching template: ${matchedTemplate.name} (Feature ID: ${feature.id})`);
      } else {
        console.log(`No matching template found for Feature ID: ${feature.id}`);
      }
    } catch (error) {
      console.error('Template matching error:', error);
    }

    return NextResponse.json({
      result,
      pattern,
      visualization,
      matchedTemplate: matchedTemplate ? {
        id: matchedTemplate.id,
        name: matchedTemplate.name,
        htmlContent: matchedTemplate.htmlTemplate,
        featureId: matchedTemplate.featureId
      } : null
    });
  } catch (error) {
    console.error('API execution error:', error);

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to execute request' },
      { status: 500 }
    );
  }
}