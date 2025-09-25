'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { BarChart3, FileText, Sparkles, Edit3, Send, ExternalLink, Download, MoreVertical, History, Trash2, ChevronUp, ChevronDown, Share2, Copy, CheckCircle } from 'lucide-react';
import { RequestResult, DataPattern, VisualizationConfig, AIVisualizationVersions, AIVisualizationVersion } from '@/types';
import { VisualizationView } from '@/components/VisualizationView';
import { HtmlVisualizationViewer } from '@/components/HtmlVisualizationViewer';

interface ResultViewTabsProps {
  result: RequestResult;
  pattern: DataPattern;
  visualization: VisualizationConfig;
  aiVersions?: AIVisualizationVersions | null;
  onAIVisualizationRequest: (requirements?: string) => void;
  onAIModificationRequest: (modifications: string) => void;
  onVersionSwitch: (versionId: string) => void;
  onVersionDelete: (versionId: string) => void;
}

export function ResultViewTabs({
  result,
  pattern,
  visualization,
  aiVersions,
  onAIVisualizationRequest,
  onAIModificationRequest,
  onVersionSwitch,
  onVersionDelete
}: ResultViewTabsProps) {
  // Get current active version
  const currentVersion = aiVersions?.activeVersionId
    ? aiVersions.versions.find(v => v.id === aiVersions.activeVersionId)
    : aiVersions?.versions?.[aiVersions.versions.length - 1]; // Default to latest if no active version set

  // Set default tab based on available content
  const defaultTab = currentVersion ? 'ai' : 'structured';
  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [showModificationInput, setShowModificationInput] = useState(false);
  const [modificationText, setModificationText] = useState('');
  const [aiRequirements, setAiRequirements] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showVersionManager, setShowVersionManager] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);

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
    <div className="bg-muted/50 p-4 rounded-[1px] overflow-x-auto">
      <pre className="text-sm font-mono whitespace-pre-wrap">
        {JSON.stringify(result.response.body, null, 2)}
      </pre>
    </div>
  );

  const handleDownloadHtml = () => {
    if (!currentVersion) return;

    // Inject data into the HTML before download
    const modifiedHtml = currentVersion.htmlContent.replace(
      '</head>',
      `<script>window.injectedData = ${JSON.stringify(result.response.body)};</script></head>`
    );

    const blob = new Blob([modifiedHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `visualization-${currentVersion.name.replace(/\s+/g, '-').toLowerCase()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleOpenInNewTab = () => {
    if (!currentVersion) return;

    // Inject data into the HTML before opening in new tab
    const modifiedHtml = currentVersion.htmlContent.replace(
      '</head>',
      `<script>window.injectedData = ${JSON.stringify(result.response.body)};</script></head>`
    );

    const blob = new Blob([modifiedHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const handleCreateShareLink = async () => {
    if (!currentVersion) return;

    setIsSharing(true);
    try {
      const response = await fetch('/api/share-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          htmlContent: currentVersion.htmlContent,
          data: result.response.body,
          versionName: currentVersion.name,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create share link');
      }

      const data = await response.json();
      setShareUrl(data.shareUrl);
    } catch (error) {
      console.error('Share link error:', error);
      // You could show an error toast here
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const renderVersionManager = () => {
    if (!aiVersions || aiVersions.versions.length === 0) return null;

    return (
      <div className="absolute bottom-4 left-4 z-10">
        <div className="bg-background/95 backdrop-blur-sm border rounded-[1px] shadow-lg">
          {/* Version Toggle Button */}
          <button
            onClick={() => setShowVersionManager(!showVersionManager)}
            className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50 rounded-[1px] text-sm"
          >
            <History className="h-4 w-4" />
            <span>Version {aiVersions.versions.findIndex(v => v.id === currentVersion?.id) + 1}</span>
            {showVersionManager ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {/* Version List */}
          {showVersionManager && (
            <div className="border-t max-h-48 overflow-y-auto">
              {aiVersions.versions.map((version, index) => (
                <div
                  key={version.id}
                  className={`flex items-center justify-between px-3 py-2 hover:bg-muted/50 ${
                    version.id === currentVersion?.id ? 'bg-muted' : ''
                  }`}
                >
                  <button
                    onClick={() => onVersionSwitch(version.id)}
                    className="flex-1 text-left text-sm"
                  >
                    <div className="font-medium">{version.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(version.createdAt).toLocaleString()}
                    </div>
                  </button>
                  {aiVersions.versions.length > 1 && (
                    <button
                      onClick={() => onVersionDelete(version.id)}
                      className="ml-2 p-1 hover:bg-destructive/10 hover:text-destructive rounded-[1px]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderAIVisualizationView = () => {
    if (currentVersion) {
      return (
        <div className="relative">
          {/* HTML Viewer */}
          <HtmlVisualizationViewer
            htmlContent={currentVersion.htmlContent}
            data={result.response.body}
            title=""
          />

          {/* Version Manager - Bottom Left */}
          {renderVersionManager()}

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
              onClick={handleCreateShareLink}
              disabled={isSharing}
              className="shadow-lg hover:shadow-xl transition-shadow backdrop-blur-sm bg-background/90"
            >
              {isSharing ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-1" />
                  Sharing...
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 mr-1" />
                  Share
                </>
              )}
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

          {/* Share URL Display */}
          {shareUrl && (
            <div className="absolute bottom-16 right-4 w-80 z-10">
              <Card className="border-green-200 shadow-xl backdrop-blur-sm bg-background/95">
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium text-green-600">Share link created!</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={shareUrl}
                        readOnly
                        className="flex-1 text-sm px-3 py-2 border rounded bg-muted/50"
                      />
                      <Button
                        size="sm"
                        onClick={handleCopyShareUrl}
                        variant={shareSuccess ? "default" : "outline"}
                        className="min-w-[70px]"
                      >
                        {shareSuccess ? (
                          <>
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4 mr-1" />
                            Copy
                          </>
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      This link can be shared with anyone and will work independently.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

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
                            <div className="h-4 w-4 animate-spin rounded-[1px] border-2 border-current border-t-transparent" />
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
                        <div className="animate-spin rounded-[1px] h-4 w-4 border-b-2 border-white"></div>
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