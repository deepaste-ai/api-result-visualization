'use client';

import { useState } from 'react';
import { CurlInput } from '@/components/CurlInput';
import { CompactCurlAnalysis } from '@/components/CompactCurlAnalysis';
import { ResultViewTabs } from '@/components/ResultViewTabs';
import { RequestResult, DataPattern, VisualizationConfig } from '@/types';

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RequestResult | null>(null);
  const [pattern, setPattern] = useState<DataPattern | null>(null);
  const [visualization, setVisualization] = useState<VisualizationConfig | null>(null);
  const [curlCommand, setCurlCommand] = useState<string>('');
  const [matchedTemplate, setMatchedTemplate] = useState<any>(null);
  const [aiHtmlContent, setAiHtmlContent] = useState<string | null>(null);
  const [showNewButton, setShowNewButton] = useState(false);

  const handleCurlSubmit = async (curl: string) => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    setPattern(null);
    setVisualization(null);
    setMatchedTemplate(null);
    setAiHtmlContent(null); // Reset AI visualization
    setCurlCommand(curl); // Save the curl command
    setShowNewButton(false); // Hide new button during execution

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
      setMatchedTemplate(data.matchedTemplate);

      // If we have a matched template, set it as the AI content immediately
      if (data.matchedTemplate?.htmlContent) {
        setAiHtmlContent(data.matchedTemplate.htmlContent);
      }

      // Show new button after successful execution
      setShowNewButton(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAIVisualizationRequest = async (requirements?: string) => {
    if (!result) return;

    try {
      const response = await fetch('/api/ai-visualize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          responseData: result.response.body,
          userRequirements: requirements,
          originalUrl: result.request.url,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate AI visualization');
      }

      const data = await response.json();
      setAiHtmlContent(data.htmlContent);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate AI visualization');
    }
  };

  const handleAIModificationRequest = async (modifications: string) => {
    if (!result) return;

    const modificationPrompt = `Based on the previous visualization, please make the following modifications: ${modifications}`;
    await handleAIVisualizationRequest(modificationPrompt);
  };

  const handleNewRequest = () => {
    setShowNewButton(false);
    setResult(null);
    setPattern(null);
    setVisualization(null);
    setMatchedTemplate(null);
    setAiHtmlContent(null);
    setError(null);
  };

  return (
    <main className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex-shrink-0">
              <h1 className="text-xl font-semibold">API Result Visualizer</h1>
            </div>
            {showNewButton && (
              <button
                onClick={handleNewRequest}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors font-medium text-sm"
              >
                New
              </button>
            )}
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {!showNewButton && (
          <div className="grid lg:grid-cols-2 gap-12 items-center mb-8">
            {/* Left side - Illustration */}
            <div className="flex justify-center">
              <div className="max-w-md">
                <img
                  src="/illustration.png"
                  alt="API Result Visualizer - Transform cURL commands into beautiful visualizations"
                  className="w-full h-auto"
                />
              </div>
            </div>

            {/* Right side - Input */}
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-2">Transform Your API Results</h2>
                <p className="text-muted-foreground">
                  Paste any cURL command to instantly visualize API responses with AI-powered insights
                </p>
              </div>
              <CurlInput onSubmit={handleCurlSubmit} isLoading={isLoading} />
            </div>
          </div>
        )}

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
          <div className="space-y-4">
            {/* Compact cURL Analysis */}
            <CompactCurlAnalysis result={result} />

            {/* Tab-based Result View */}
            <ResultViewTabs
              result={result}
              pattern={pattern}
              visualization={visualization}
              aiHtmlContent={aiHtmlContent}
              onAIVisualizationRequest={handleAIVisualizationRequest}
              onAIModificationRequest={handleAIModificationRequest}
            />
          </div>
        )}
      </div>
    </main>
  );
}
