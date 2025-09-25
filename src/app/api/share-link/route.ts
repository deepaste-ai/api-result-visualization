import { NextRequest, NextResponse } from 'next/server';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { randomBytes } from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const { htmlContent, data, versionName } = await request.json();

    if (!htmlContent || !data) {
      return NextResponse.json(
        { error: 'HTML content and data are required' },
        { status: 400 }
      );
    }

    // Generate a unique share ID
    const shareId = randomBytes(16).toString('hex');

    // Inject data into the HTML
    const modifiedHtml = htmlContent.replace(
      '</head>',
      `<script>window.injectedData = ${JSON.stringify(data)};</script></head>`
    );

    // Create public/shared directory if it doesn't exist
    const sharedDir = join(process.cwd(), 'public', 'shared');
    if (!existsSync(sharedDir)) {
      mkdirSync(sharedDir, { recursive: true });
    }

    // Save the HTML file
    const filename = `${shareId}.html`;
    const filepath = join(sharedDir, filename);
    writeFileSync(filepath, modifiedHtml, 'utf8');

    // Generate shareable URL
    const baseUrl = request.headers.get('origin') || 'http://localhost:3001';
    const shareUrl = `${baseUrl}/shared/${shareId}.html`;

    return NextResponse.json({
      shareId,
      shareUrl,
      filename: `visualization-${versionName?.replace(/\s+/g, '-').toLowerCase() || 'shared'}.html`
    });
  } catch (error) {
    console.error('Share link error:', error);
    return NextResponse.json(
      { error: 'Failed to create shareable link' },
      { status: 500 }
    );
  }
}