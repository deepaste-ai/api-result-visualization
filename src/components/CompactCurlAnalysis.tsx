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

  // Method color
  const getMethodColor = (method: string) => {
    switch (method.toUpperCase()) {
      case 'GET': return 'bg-blue-500 hover:bg-blue-600';
      case 'POST': return 'bg-green-500 hover:bg-green-600';
      case 'PUT': return 'bg-yellow-500 hover:bg-yellow-600';
      case 'DELETE': return 'bg-red-500 hover:bg-red-600';
      case 'PATCH': return 'bg-purple-500 hover:bg-purple-600';
      default: return 'bg-gray-500 hover:bg-gray-600';
    }
  };

  // Status color
  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'bg-green-500 hover:bg-green-600';
    if (status >= 300 && status < 400) return 'bg-yellow-500 hover:bg-yellow-600';
    if (status >= 400 && status < 500) return 'bg-orange-500 hover:bg-orange-600';
    if (status >= 500) return 'bg-red-500 hover:bg-red-600';
    return 'bg-gray-500 hover:bg-gray-600';
  };

  return (
    <div className="bg-muted/50 rounded-lg p-3 mb-6">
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