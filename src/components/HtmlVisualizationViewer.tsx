'use client';

import { useEffect, useRef } from 'react';

interface HtmlVisualizationViewerProps {
  htmlContent: string;
  data: any;
  title?: string;
}

export function HtmlVisualizationViewer({
  htmlContent,
  data,
  title = 'AI Generated Visualization'
}: HtmlVisualizationViewerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!iframeRef.current || !htmlContent) return;

    const iframe = iframeRef.current;

    // Create a blob URL for the HTML content
    const modifiedHtml = htmlContent.replace(
      '</head>',
      `<script>window.injectedData = ${JSON.stringify(data)};</script></head>`
    );

    const blob = new Blob([modifiedHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);

    iframe.src = url;

    // Cleanup
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [htmlContent, data]);

  return (
    <div className="border border-border rounded-[1px] overflow-hidden">
      <iframe
        ref={iframeRef}
        className="w-full h-[600px] border-0"
        title={title}
        sandbox="allow-scripts allow-same-origin"
      />
    </div>
  );
}