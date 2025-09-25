import { NextRequest, NextResponse } from 'next/server';
import { CurlParser } from '@/lib/services/curl-parser';
import { RequestExecutor } from '@/lib/services/request-executor';
import { PatternAnalyzer } from '@/lib/services/pattern-analyzer';
import { VisualizationGenerator } from '@/lib/services/visualization-generator';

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
    const generator = new VisualizationGenerator();

    const parsedRequest = parser.parse(curl);

    const result = await executor.execute(parsedRequest);

    const pattern = analyzer.analyze(result);

    const visualization = await generator.generate(
      parsedRequest,
      result,
      pattern
    );

    return NextResponse.json({
      result,
      pattern,
      visualization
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