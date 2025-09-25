'use client';

import { Badge } from '@/components/ui/badge';
import { RequestResult } from '@/types';

interface CompactCurlAnalysisProps {
  result: RequestResult;
}

export function CompactCurlAnalysis({ result }: CompactCurlAnalysisProps) {
  const { request, response } = result;

  // Parse URL components
  const url = new URL(request.url);
  const domain = url.hostname;
  const path = url.pathname;
  const protocol = url.protocol.replace(':', '').toUpperCase();

  // Method color - using illustration palette
  const getMethodColor = (method: string) => {
    switch (method.toUpperCase()) {
      case 'GET': return 'method-get';
      case 'POST': return 'method-post';
      case 'PUT': return 'method-put';
      case 'DELETE': return 'method-delete';
      case 'PATCH': return 'method-put';
      default: return 'bg-[#8b9293]';
    }
  };

  // Status color - using illustration palette
  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'status-success';
    if (status >= 300 && status < 400) return 'status-redirect';
    if (status >= 400) return 'status-error';
    return 'bg-[#8b9293]';
  };

  return (
    <div className="bg-muted/50 rounded-[1px] p-3 mb-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3 flex-wrap">
          <Badge className={`${getMethodColor(request.method)} text-white border-0 px-3 py-1`}>
            {request.method}
          </Badge>

          <div className="flex items-center gap-1 text-sm">
            <span className="font-medium">{domain}</span>
            <span className="text-muted-foreground">{path}</span>
          </div>

          <Badge variant="outline" className="text-xs">
            {protocol}
          </Badge>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-sm">
            <span className="text-muted-foreground">Response:</span>
            <Badge className={`${getStatusColor(response.status)} text-white border-0`}>
              {response.status}
            </Badge>
          </div>

          <div className="text-sm text-muted-foreground">
            {response.responseTime}ms
          </div>
        </div>
      </div>
    </div>
  );
}