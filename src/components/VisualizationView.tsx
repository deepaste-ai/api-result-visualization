'use client';

import { RequestResult, DataPattern, VisualizationConfig } from '@/types';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles } from 'lucide-react';

interface VisualizationViewProps {
  result: RequestResult;
  pattern: DataPattern;
  visualization: VisualizationConfig;
  onAIVisualizationClick: () => void;
}

export function VisualizationView({ result, pattern, visualization, onAIVisualizationClick }: VisualizationViewProps) {

  const renderContent = () => {
    switch (pattern.type) {
      case 'list':
        return renderListView();
      case 'paginated':
        return renderPaginatedView();
      case 'object':
        return renderObjectView();
      case 'statistics':
        return renderStatisticsView();
      case 'text':
        return renderTextView();
      default:
        return renderJsonView();
    }
  };

  const renderListView = () => {
    const data = pattern.structure;
    if (!Array.isArray(data) || data.length === 0) {
      return <p className="text-muted-foreground">No items to display</p>;
    }

    return (
      <div className="rounded-[1px] border">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b bg-muted/50">
              <tr>
                {Object.keys(data[0]).map((key) => (
                  <th
                    key={key}
                    className="px-4 py-2 text-left text-xs font-medium text-muted-foreground"
                  >
                    {key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.slice(0, 10).map((item, index) => (
                <tr key={index} className="hover:bg-muted/50 transition-colors">
                  {Object.values(item).map((value: any, idx) => (
                    <td key={idx} className="px-4 py-2 text-sm">
                      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.length > 10 && (
          <div className="p-2 text-center text-xs text-muted-foreground border-t">
            Showing first 10 of {data.length} items
          </div>
        )}
      </div>
    );
  };

  const renderPaginatedView = () => {
    const data = pattern.structure;
    const items = data.items || data.data || data.results || [];

    if (items.length === 0) {
      return <p className="text-muted-foreground">No items to display</p>;
    }

    return (
      <div>
        <div className="mb-4 flex justify-between items-center">
          <Badge variant="secondary">
            Total: {data.total || data.totalItems || items.length} items
          </Badge>
          <Badge variant="outline">
            Page {data.page || data.currentPage || 1} of{' '}
            {data.totalPages || Math.ceil((data.total || items.length) / (data.pageSize || 10))}
          </Badge>
        </div>
        {renderListView()}
      </div>
    );
  };

  const renderObjectView = () => {
    const data = pattern.structure;

    return (
      <div className="space-y-3">
        {Object.entries(data).map(([key, value]) => (
          <div key={key} className="grid grid-cols-3 gap-4 py-2 border-b last:border-0">
            <dt className="text-sm font-medium text-muted-foreground">{key}</dt>
            <dd className="col-span-2 text-sm">
              {typeof value === 'object' ? (
                <pre className="bg-muted/50 p-2 rounded-[1px] text-xs overflow-x-auto">
                  {JSON.stringify(value, null, 2)}
                </pre>
              ) : (
                String(value)
              )}
            </dd>
          </div>
        ))}
      </div>
    );
  };

  const renderStatisticsView = () => {
    const data = pattern.structure;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(data).map(([key, value]) => (
          <Card key={key}>
            <CardHeader className="pb-3">
              <CardDescription className="text-xs">{key}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {typeof value === 'number' ? value.toLocaleString() : String(value)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  const renderTextView = () => {
    return (
      <pre className="bg-muted/50 p-4 rounded-[1px] overflow-x-auto font-mono text-sm">
        {String(pattern.structure)}
      </pre>
    );
  };

  const renderJsonView = () => {
    return (
      <pre className="bg-muted/50 p-4 rounded-[1px] overflow-x-auto font-mono text-sm">
        {JSON.stringify(pattern.structure, null, 2)}
      </pre>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <Card>
        <CardContent>
          {renderContent()}
        </CardContent>
      </Card>
    </div>
  );
}