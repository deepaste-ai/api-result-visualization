'use client';

import { useState } from 'react';
import { CurlInput } from '@/components/CurlInput';
import { CompactCurlAnalysis } from '@/components/CompactCurlAnalysis';
import { ResultViewTabs } from '@/components/ResultViewTabs';
import { RequestResult, DataPattern, VisualizationConfig, AIVisualizationVersions, AIVisualizationVersion } from '@/types';

// Helper functions for version management
const createInitialVersions = (htmlContent: string, featureId: string, templateName?: string): AIVisualizationVersions => {
  const version: AIVisualizationVersion = {
    id: `version-${Date.now()}`,
    name: templateName || `Version 1`,
    htmlContent,
    createdAt: new Date(),
  };

  return {
    versions: [version],
    activeVersionId: version.id,
    featureId,
  };
};

const addNewVersion = (currentVersions: AIVisualizationVersions, htmlContent: string, requirements?: string): AIVisualizationVersions => {
  const newVersion: AIVisualizationVersion = {
    id: `version-${Date.now()}`,
    name: `Version ${currentVersions.versions.length + 1}`,
    htmlContent,
    createdAt: new Date(),
    requirements,
  };

  return {
    ...currentVersions,
    versions: [...currentVersions.versions, newVersion],
    activeVersionId: newVersion.id,
  };
};

const getStoredActiveVersion = (featureId: string): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(`ai-viz-active-${featureId}`);
};

const storeActiveVersion = (featureId: string, versionId: string) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`ai-viz-active-${featureId}`, versionId);
};

const getStoredVersions = (featureId: string): AIVisualizationVersions | null => {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(`ai-viz-versions-${featureId}`);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    // Convert date strings back to Date objects
    parsed.versions = parsed.versions.map((v: any) => ({
      ...v,
      createdAt: new Date(v.createdAt)
    }));
    return parsed;
  } catch (error) {
    console.error('Failed to load stored versions:', error);
    return null;
  }
};

const storeVersions = (versions: AIVisualizationVersions) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`ai-viz-versions-${versions.featureId}`, JSON.stringify(versions));
  } catch (error) {
    console.error('Failed to store versions:', error);
  }
};

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RequestResult | null>(null);
  const [pattern, setPattern] = useState<DataPattern | null>(null);
  const [visualization, setVisualization] = useState<VisualizationConfig | null>(null);
  const [curlCommand, setCurlCommand] = useState<string>('');
  const [matchedTemplate, setMatchedTemplate] = useState<any>(null);
  const [aiVersions, setAiVersions] = useState<AIVisualizationVersions | null>(null);
  const [showNewButton, setShowNewButton] = useState(false);

  const handleCurlSubmit = async (curl: string) => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    setPattern(null);
    setVisualization(null);
    setMatchedTemplate(null);
    setAiVersions(null); // Reset AI visualization versions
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

      // If we have a matched template, create initial version system
      if (data.matchedTemplate?.htmlContent) {
        const featureId = data.matchedTemplate.featureId || 'unknown';

        // Try to load existing versions from localStorage
        let storedVersions = getStoredVersions(featureId);

        if (storedVersions) {
          // Use stored versions
          setAiVersions(storedVersions);
        } else {
          // Create new version system with the matched template
          let initialVersions = createInitialVersions(
            data.matchedTemplate.htmlContent,
            featureId,
            data.matchedTemplate.name
          );

          setAiVersions(initialVersions);
          storeVersions(initialVersions);
        }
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

      // Create or update version system
      if (aiVersions) {
        // Add new version to existing versions
        const updatedVersions = addNewVersion(aiVersions, data.htmlContent, requirements);
        setAiVersions(updatedVersions);
        // Store the complete version system and active version
        storeVersions(updatedVersions);
        storeActiveVersion(updatedVersions.featureId, updatedVersions.activeVersionId!);
      } else {
        // Create initial version system (fallback case)
        const featureId = result.request.url; // Use URL as fallback feature ID
        const initialVersions = createInitialVersions(data.htmlContent, featureId);
        setAiVersions(initialVersions);
        storeVersions(initialVersions);
        storeActiveVersion(featureId, initialVersions.activeVersionId!);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate AI visualization');
    }
  };

  const handleAIModificationRequest = async (modifications: string) => {
    if (!result) return;

    const modificationPrompt = `Based on the previous visualization, please make the following modifications: ${modifications}`;
    await handleAIVisualizationRequest(modificationPrompt);
  };

  const handleVersionSwitch = (versionId: string) => {
    if (!aiVersions) return;

    const updatedVersions = {
      ...aiVersions,
      activeVersionId: versionId,
    };
    setAiVersions(updatedVersions);
    storeVersions(updatedVersions);
    storeActiveVersion(aiVersions.featureId, versionId);
  };

  const handleVersionDelete = (versionId: string) => {
    if (!aiVersions || aiVersions.versions.length <= 1) return;

    const updatedVersions = aiVersions.versions.filter(v => v.id !== versionId);
    let newActiveVersionId = aiVersions.activeVersionId;

    // If we deleted the active version, switch to the latest remaining version
    if (versionId === aiVersions.activeVersionId) {
      newActiveVersionId = updatedVersions[updatedVersions.length - 1].id;
    }

    const updatedAiVersions = {
      ...aiVersions,
      versions: updatedVersions,
      activeVersionId: newActiveVersionId,
    };

    setAiVersions(updatedAiVersions);
    storeVersions(updatedAiVersions);
    storeActiveVersion(aiVersions.featureId, newActiveVersionId);
  };

  const handleNewRequest = () => {
    setShowNewButton(false);
    setResult(null);
    setPattern(null);
    setVisualization(null);
    setMatchedTemplate(null);
    setAiVersions(null);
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
                className="px-4 py-2 bg-primary text-primary-foreground rounded-[1px] hover:bg-primary/90 transition-colors font-medium text-sm"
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
            <div className="bg-destructive/10 border border-destructive/20 rounded-[1px] p-4">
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
              aiVersions={aiVersions}
              onAIVisualizationRequest={handleAIVisualizationRequest}
              onAIModificationRequest={handleAIModificationRequest}
              onVersionSwitch={handleVersionSwitch}
              onVersionDelete={handleVersionDelete}
            />
          </div>
        )}
      </div>
    </main>
  );
}
