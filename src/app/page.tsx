'use client';

import { useState } from 'react';
import { CurlInput } from '@/components/CurlInput';
import { VisualizationView } from '@/components/VisualizationView';
import { RequestResult, DataPattern, VisualizationConfig } from '@/types';

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RequestResult | null>(null);
  const [pattern, setPattern] = useState<DataPattern | null>(null);
  const [visualization, setVisualization] = useState<VisualizationConfig | null>(null);

  const handleCurlSubmit = async (curl: string) => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    setPattern(null);
    setVisualization(null);

    try {
      const response = await fetch('/api/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ curl }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to execute request');
      }

      const data = await response.json();
      setResult(data.result);
      setPattern(data.pattern);
      setVisualization(data.visualization);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            API Result Visualizer
          </h1>
          <p className="text-lg text-muted-foreground">
            Enter a cURL command to execute and visualize the API response
          </p>
        </div>

        <div className="mb-12">
          <CurlInput onSubmit={handleCurlSubmit} isLoading={isLoading} />
        </div>

        {error && (
          <div className="max-w-3xl mx-auto mb-8">
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <p className="mt-4 text-muted-foreground">Executing request...</p>
          </div>
        )}

        {result && pattern && visualization && (
          <VisualizationView
            result={result}
            pattern={pattern}
            visualization={visualization}
          />
        )}
      </div>
    </main>
  );
}
