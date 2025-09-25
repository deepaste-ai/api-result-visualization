import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { htmlContent, data, versionName } = await request.json();

    if (!htmlContent || !data) {
      return NextResponse.json(
        { error: 'HTML content and data are required' },
        { status: 400 }
      );
    }

    // Inject data into the HTML
    const modifiedHtml = htmlContent.replace(
      '</head>',
      `<script>window.injectedData = ${JSON.stringify(data)};</script></head>`
    );

    // Generate a unique filename
    const timestamp = Date.now();
    const filename = `visualization-${versionName?.replace(/\s+/g, '-').toLowerCase() || 'export'}-${timestamp}.html`;

    // Create response with HTML content
    const response = new NextResponse(modifiedHtml, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });

    return response;
  } catch (error) {
    console.error('Share HTML error:', error);
    return NextResponse.json(
      { error: 'Failed to generate shareable HTML' },
      { status: 500 }
    );
  }
}