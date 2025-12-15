import { FileCode, FileText, FileJson, File as FileIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileTreeProps {
  files: Record<string, { name: string; content: string; language: string }>;
  activeFile: string;
  onFileSelect: (path: string) => void;
}

const getFileIcon = (language: string) => {
  switch (language) {
    case 'html':
      return FileCode;
    case 'css':
      return FileText;
    case 'javascript':
    case 'typescript':
      return FileJson;
    default:
      return FileIcon;
  }
};

const getLanguageColor = (language: string) => {
  switch (language) {
    case 'html':
      return 'text-orange-500';
    case 'css':
      return 'text-blue-500';
    case 'javascript':
      return 'text-yellow-500';
    case 'typescript':
      return 'text-blue-600';
    default:
      return 'text-muted-foreground';
  }
};

export function FileTree({ files, activeFile, onFileSelect }: FileTreeProps) {
  const fileList = Object.entries(files).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="p-2 space-y-1">
      {fileList.map(([path, file]) => {
        const Icon = getFileIcon(file.language);
        const isActive = path === activeFile;

        return (
          <button
            key={path}
            onClick={() => onFileSelect(path)}
            className={cn(
              'w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors',
              'hover:bg-accent/50',
              isActive && 'bg-accent text-accent-foreground'
            )}
          >
            <Icon className={cn('w-4 h-4', getLanguageColor(file.language))} />
            <span className="truncate">{file.name}</span>
          </button>
        );
      })}
    </div>
  );
}
