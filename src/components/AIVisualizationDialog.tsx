'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Sparkles, X } from 'lucide-react';
import { RequestResult } from '@/types';

interface AIVisualizationDialogProps {
  result: RequestResult;
  isOpen: boolean;
  onClose: () => void;
  onVisualizationGenerated: (htmlContent: string) => void;
}

export function AIVisualizationDialog({
  result,
  isOpen,
  onClose,
  onVisualizationGenerated
}: AIVisualizationDialogProps) {
  const [requirements, setRequirements] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/ai-visualize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          responseData: result.response.body,
          userRequirements: requirements.trim() || undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate AI visualization');
      }

      const data = await response.json();
      onVisualizationGenerated(data.htmlContent);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-blue-600" />
              <CardTitle>AI Visualization</CardTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={isGenerating}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <CardDescription>
            Generate a custom visualization using AI. Describe what you want to see or leave blank for an automatic design.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Data Preview */}
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Data Preview</h3>
            <div className="bg-muted/50 p-3 rounded-[1px]">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="text-xs">
                  {Array.isArray(result.response.body) ? 'Array' : typeof result.response.body}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {result.response.status}
                </Badge>
              </div>
              <pre className="text-xs text-muted-foreground overflow-x-auto">
                {JSON.stringify(result.response.body, null, 2).slice(0, 300)}
                {JSON.stringify(result.response.body).length > 300 && '...'}
              </pre>
            </div>
          </div>

          {/* Requirements Input */}
          <div className="space-y-2">
            <label htmlFor="requirements" className="text-sm font-medium">
              Visualization Requirements (Optional)
            </label>
            <Textarea
              id="requirements"
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Describe what kind of visualization you want. For example:
- Create a dashboard with charts and metrics
- Show the data as an interactive table with filters
- Make a card-based layout with hover effects
- Build a timeline view for date-based data"
              className="min-h-[120px] resize-none"
              disabled={isGenerating}
            />
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-[1px] p-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isGenerating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
            >
              {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isGenerating ? 'Generating...' : 'Generate Visualization'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}