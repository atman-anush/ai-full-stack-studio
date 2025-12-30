import { useState, useEffect } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { ArrowLeft, Play, Download, MessageSquare, X, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { useAuth } from '@/hooks/useAuth';
import { useProjects, ProjectFiles } from '@/hooks/useProjects';
import { useTheme } from '@/components/ThemeProvider';
import { FileTree } from '@/components/editor/FileTree';
import { LivePreview } from '@/components/editor/LivePreview';
import { AIChatPanel } from '@/components/editor/AIChatPanel';
import { exportProjectAsZip } from '@/lib/exportProject';
import { toast } from '@/hooks/use-toast';

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { projects, updateProject } = useProjects();
  const { theme, toggleTheme } = useTheme();
  const [activeFile, setActiveFile] = useState('index.html');
  const [files, setFiles] = useState<ProjectFiles>({});
  const [showChat, setShowChat] = useState(false);
  const [showPreview, setShowPreview] = useState(true);

  const project = projects.find(p => p.id === id);

  useEffect(() => {
    if (project) {
      setFiles(project.files);
    }
  }, [project]);

  useEffect(() => {
    if (!project || Object.keys(files).length === 0) return;
    const timeout = setTimeout(() => {
      updateProject(project.id, { files });
    }, 1000);
    return () => clearTimeout(timeout);
  }, [files]);

  if (authLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!project && projects.length > 0) return <Navigate to="/dashboard" replace />;

  const handleCodeChange = (value: string | undefined) => {
    if (value === undefined) return;
    setFiles(prev => ({
      ...prev,
      [activeFile]: { ...prev[activeFile], content: value },
    }));
  };

  const handleAutoFix = (fixes: Record<string, string>) => {
    setFiles(prev => {
      const updated = { ...prev };
      for (const [fileName, content] of Object.entries(fixes)) {
        if (updated[fileName]) {
          updated[fileName] = { ...updated[fileName], content };
        }
      }
      return updated;
    });
    toast({ title: 'Auto-fix applied', description: 'Code issues were automatically corrected.' });
  };

  const handleExport = async () => {
    await exportProjectAsZip(project?.name || 'project', files);
    toast({ title: 'Project exported!', description: 'Check your downloads folder.' });
  };

  const currentFile = files[activeFile];

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="h-14 border-b flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded gradient-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-xs">D</span>
            </div>
            <span className="font-semibold">{project?.name || 'Loading...'}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowPreview(!showPreview)}>
            <Play className="w-4 h-4 mr-1" /> Preview
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowChat(!showChat)}>
            <MessageSquare className="w-4 h-4 mr-1" /> AI Chat
          </Button>
          <Button size="sm" className="gradient-primary text-primary-foreground" onClick={handleExport}>
            <Download className="w-4 h-4 mr-1" /> Export ZIP
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <ResizablePanelGroup direction="horizontal">
          {/* File Tree */}
          <ResizablePanel defaultSize={15} minSize={10} maxSize={25}>
            <div className="h-full border-r bg-card">
              <div className="p-3 border-b text-sm font-medium text-muted-foreground">FILES</div>
              <FileTree files={files} activeFile={activeFile} onFileSelect={setActiveFile} />
            </div>
          </ResizablePanel>
          <ResizableHandle />

          {/* Editor */}
          <ResizablePanel defaultSize={showPreview ? 42 : 85}>
            <Editor
              height="100%"
              theme={theme === 'dark' ? 'vs-dark' : 'light'}
              language={currentFile?.language || 'html'}
              value={currentFile?.content || ''}
              onChange={handleCodeChange}
              options={{ minimap: { enabled: false }, fontSize: 14, wordWrap: 'on', padding: { top: 16 } }}
            />
          </ResizablePanel>

          {/* Preview */}
          {showPreview && (
            <>
              <ResizableHandle />
              <ResizablePanel defaultSize={43}>
                <div className="h-full border-l">
                  <div className="h-10 border-b flex items-center justify-between px-4">
                    <span className="text-sm font-medium">Live Preview</span>
                  </div>
                  <div className="h-[calc(100%-40px)]">
                    <LivePreview files={files} onAutoFix={handleAutoFix} />
                  </div>
                </div>
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>

        {/* AI Chat Sidebar */}
        {showChat && (
          <div className="w-96 shrink-0 relative">
            <Button variant="ghost" size="icon" className="absolute top-3 right-3 z-10" onClick={() => setShowChat(false)}>
              <X className="w-4 h-4" />
            </Button>
            <AIChatPanel currentFile={currentFile} />
          </div>
        )}
      </div>
    </div>
  );
}
