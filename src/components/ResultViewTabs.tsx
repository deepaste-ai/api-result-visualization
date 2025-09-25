'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { BarChart3, FileText, Sparkles, Edit3, Send, ExternalLink, Download, MoreVertical } from 'lucide-react';
import { RequestResult, DataPattern, VisualizationConfig } from '@/types';
import { VisualizationView } from '@/components/VisualizationView';
import { HtmlVisualizationViewer } from '@/components/HtmlVisualizationViewer';

interface ResultViewTabsProps {
  result: RequestResult;
  pattern: DataPattern;
  visualization: VisualizationConfig;
  aiHtmlContent?: string | null;
  onAIVisualizationRequest: (requirements?: string) => void;
  onAIModificationRequest: (modifications: string) => void;
}

export function ResultViewTabs({
  result,
  pattern,
  visualization,
  aiHtmlContent,
  onAIVisualizationRequest,
  onAIModificationRequest
}: ResultViewTabsProps) {
  // Set default tab based on available content
  const defaultTab = aiHtmlContent ? 'ai' : 'structured';
  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [showModificationInput, setShowModificationInput] = useState(false);
  const [modificationText, setModificationText] = useState('');
  const [aiRequirements, setAiRequirements] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateAI = async () => {
    setIsGenerating(true);
    try {
      await onAIVisualizationRequest(aiRequirements.trim() || undefined);
      setAiRequirements('');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleModify = async () => {
    if (!modificationText.trim()) return;

    setIsGenerating(true);
    try {
      await onAIModificationRequest(modificationText.trim());
      setModificationText('');
      setShowModificationInput(false);
    } finally {
      setIsGenerating(false);
    }
  };

  const renderRawDataView = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Raw Response Data</h3>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            {Array.isArray(result.response.body) ? 'Array' : typeof result.response.body}
          </Badge>
          <Badge variant="secondary">
            {JSON.stringify(result.response.body).length} bytes
          </Badge>
        </div>
      </div>
      <div className="bg-muted/50 p-4 rounded-lg overflow-x-auto">
        <pre className="text-sm font-mono whitespace-pre-wrap">
          {JSON.stringify(result.response.body, null, 2)}
        </pre>
      </div>
    </div>
  );

  const handleDownloadHtml = () => {
    if (!aiHtmlContent) return;

    const blob = new Blob([aiHtmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'visualization.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleOpenInNewTab = () => {
    if (!aiHtmlContent) return;

    const blob = new Blob([aiHtmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const renderAIVisualizationView = () => {
    if (aiHtmlContent) {
      return (
        <div className="relative">
          {/* HTML Viewer */}
          <HtmlVisualizationViewer
            htmlContent={aiHtmlContent}
            data={result.response.body}
            title=""
          />

          {/* Floating Toolbar */}
          <div className="absolute bottom-4 right-4 flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowModificationInput(!showModificationInput)}
              className="shadow-lg hover:shadow-xl transition-shadow backdrop-blur-sm bg-background/90"
            >
              <Edit3 className="h-4 w-4 mr-1" />
              Modify
            </Button>

            <Button
              size="sm"
              variant="secondary"
              onClick={handleOpenInNewTab}
              className="shadow-lg hover:shadow-xl transition-shadow backdrop-blur-sm bg-background/90"
            >
              <ExternalLink className="h-4 w-4 mr-1" />
              Open
            </Button>

            <Button
              size="sm"
              variant="secondary"
              onClick={handleDownloadHtml}
              className="shadow-lg hover:shadow-xl transition-shadow backdrop-blur-sm bg-background/90"
            >
              <Download className="h-4 w-4 mr-1" />
              Download
            </Button>
          </div>

          {/* Modification input panel */}
          {showModificationInput && (
            <div className="absolute bottom-16 right-4 w-80 z-10">
              <Card className="border-blue-200 shadow-xl backdrop-blur-sm bg-background/95">
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    <label htmlFor="modification" className="text-sm font-medium">
                      What would you like to change?
                    </label>
                    <Textarea
                      id="modification"
                      value={modificationText}
                      onChange={(e) => setModificationText(e.target.value)}
                      placeholder="例如：改成深色主题，增加图表，重新排列布局..."
                      className="min-h-[80px]"
                      disabled={isGenerating}
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setShowModificationInput(false);
                          setModificationText('');
                        }}
                        disabled={isGenerating}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleModify}
                        disabled={!modificationText.trim() || isGenerating}
                        className="flex items-center gap-2"
                      >
                        {isGenerating ? (
                          <>
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                            Modifying...
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4" />
                            Apply
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      );
    } else {
      // Show AI generation interface
      return (
        <div className="space-y-4">
          <div className="text-center py-8">
            <Sparkles className="h-12 w-12 text-blue-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Generate AI Visualization</h3>
            <p className="text-muted-foreground mb-6">
              Create a custom visualization powered by AI. Describe what you want to see or leave blank for automatic design.
            </p>

            <Card className="max-w-2xl mx-auto">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="text-left">
                    <label htmlFor="ai-requirements" className="text-sm font-medium">
                      Visualization Requirements (Optional)
                    </label>
                    <Textarea
                      id="ai-requirements"
                      value={aiRequirements}
                      onChange={(e) => setAiRequirements(e.target.value)}
                      placeholder="例如：创建一个包含图表的仪表板，突出显示重要指标，使用现代设计风格..."
                      className="mt-2 min-h-[120px]"
                      disabled={isGenerating}
                    />
                  </div>

                  <Button
                    onClick={handleGenerateAI}
                    disabled={isGenerating}
                    className="w-full flex items-center gap-2"
                  >
                    {isGenerating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Generate AI Visualization
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      );
    }
  };

  return (
    <Card className="w-full">
      <CardContent className="p-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="px-6 pt-2">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="structured" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Structured
              </TabsTrigger>
              <TabsTrigger value="raw" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Raw Data
              </TabsTrigger>
              <TabsTrigger value="ai" className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                AI Visualization
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-6">
            <TabsContent value="structured" className="mt-0">
              <VisualizationView
                result={result}
                pattern={pattern}
                visualization={visualization}
                onAIVisualizationClick={() => setActiveTab('ai')}
              />
            </TabsContent>

            <TabsContent value="raw" className="mt-0">
              {renderRawDataView()}
            </TabsContent>

            <TabsContent value="ai" className="mt-0">
              {renderAIVisualizationView()}
            </TabsContent>
          </div>
        </Tabs>
      </CardContent>
    </Card>
  );
}