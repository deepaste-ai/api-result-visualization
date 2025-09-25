'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Globe, Route, Clock, Lock, User } from 'lucide-react';
import { RequestResult } from '@/types';

interface CurlAnalysisInfoProps {
  result: RequestResult;
  curlCommand: string;
}

export function CurlAnalysisInfo({ result, curlCommand }: CurlAnalysisInfoProps) {
  const { request, response } = result;

  // Parse URL components
  const url = new URL(request.url);
  const domain = url.hostname;
  const path = url.pathname;
  const protocol = url.protocol.replace(':', '');
  const port = url.port || (protocol === 'https' ? '443' : '80');

  // Extract query parameters
  const queryParams = Array.from(url.searchParams.entries());

  // Determine method color
  const getMethodColor = (method: string) => {
    switch (method.toUpperCase()) {
      case 'GET': return 'bg-blue-500';
      case 'POST': return 'bg-green-500';
      case 'PUT': return 'bg-yellow-500';
      case 'DELETE': return 'bg-red-500';
      case 'PATCH': return 'bg-purple-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'bg-green-500';
    if (status >= 300 && status < 400) return 'bg-yellow-500';
    if (status >= 400 && status < 500) return 'bg-orange-500';
    if (status >= 500) return 'bg-red-500';
    return 'bg-gray-500';
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Route className="h-5 w-5" />
          cURL Request Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Request Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-[1px] ${getMethodColor(request.method)}`} />
            <span className="font-semibold">{request.method}</span>
          </div>

          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <span className="font-mono text-sm">{domain}</span>
          </div>

          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{protocol.toUpperCase()}</span>
            {port !== '443' && port !== '80' && <span className="text-sm">:{port}</span>}
          </div>

          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{response.responseTime}ms</span>
          </div>
        </div>

        {/* URL Path */}
        <div className="space-y-2">
          <div className="text-sm font-medium text-muted-foreground">Path</div>
          <div className="font-mono text-sm bg-muted p-2 rounded-[1px]">
            {path || '/'}
          </div>
        </div>

        {/* Query Parameters */}
        {queryParams.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium text-muted-foreground">Query Parameters</div>
            <div className="space-y-1">
              {queryParams.map(([key, value], index) => (
                <div key={index} className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    {key}
                  </Badge>
                  <span className="text-sm">=</span>
                  <code className="text-sm bg-muted px-2 py-1 rounded-[1px]">{value}</code>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Headers */}
        {Object.keys(request.headers).length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium text-muted-foreground">Request Headers</div>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {Object.entries(request.headers).map(([key, value], index) => (
                <div key={index} className="flex items-start gap-2 text-xs">
                  <Badge variant="secondary" className="font-mono">
                    {key}
                  </Badge>
                  <code className="bg-muted px-2 py-1 rounded-[1px] flex-1">{String(value)}</code>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Response Status */}
        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-[1px]">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-[1px] ${getStatusColor(response.status)}`} />
            <span className="font-semibold">Response</span>
            <Badge variant="outline">{response.status}</Badge>
            <span className="text-sm text-muted-foreground">{response.statusText}</span>
          </div>
          <div className="text-xs text-muted-foreground">
            {response.responseTime}ms
          </div>
        </div>
      </CardContent>
    </Card>
  );
}