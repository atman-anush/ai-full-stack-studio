import { useMemo, useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle, Loader2, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface LivePreviewProps {
  files: Record<string, { name: string; content: string; language: string }>;
  onAutoFix?: (fixes: Record<string, string>) => void;
}

interface ErrorInfo {
  message: string;
  line?: number;
  file?: string;
  type: 'syntax' | 'runtime' | 'reference' | 'type';
}

// Common error patterns and their automatic fixes
const errorPatterns: { pattern: RegExp; fix: (match: RegExpMatchArray, code: string) => string; description: string }[] = [
  {
    pattern: /Unexpected token '?<'/,
    fix: (_, code) => code.replace(/<(?!\/|!|[a-zA-Z])/g, '&lt;'),
    description: 'Fixed unescaped < characters',
  },
  {
    pattern: /Unexpected end of input/,
    fix: (_, code) => {
      // Balance braces, brackets, and parentheses
      const counts = { '{': 0, '[': 0, '(': 0 };
      const closers: { [key: string]: string } = { '{': '}', '[': ']', '(': ')' };
      for (const char of code) {
        if (char in counts) counts[char as keyof typeof counts]++;
        else if (char === '}') counts['{']--;
        else if (char === ']') counts['[']--;
        else if (char === ')') counts['(']--;
      }
      let result = code;
      for (const [opener, count] of Object.entries(counts)) {
        for (let i = 0; i < count; i++) result += closers[opener];
      }
      return result;
    },
    description: 'Auto-closed unclosed brackets',
  },
  {
    pattern: /(\w+) is not defined/,
    fix: (match, code) => {
      const varName = match[1];
      // Add variable declaration if missing
      if (!code.includes(`let ${varName}`) && !code.includes(`const ${varName}`) && !code.includes(`var ${varName}`)) {
        return `let ${varName};\n${code}`;
      }
      return code;
    },
    description: 'Declared undefined variable',
  },
  {
    pattern: /Cannot read properties of (null|undefined)/,
    fix: (_, code) => {
      // Add optional chaining where possible
      return code.replace(/(\w+)\.(\w+)/g, '$1?.$2');
    },
    description: 'Added null safety checks',
  },
  {
    pattern: /SyntaxError: missing \)/,
    fix: (_, code) => {
      let count = 0;
      for (const char of code) {
        if (char === '(') count++;
        else if (char === ')') count--;
      }
      return code + ')'.repeat(Math.max(0, count));
    },
    description: 'Added missing parentheses',
  },
];

export function LivePreview({ files, onAutoFix }: LivePreviewProps) {
  const [errors, setErrors] = useState<ErrorInfo[]>([]);
  const [isHealing, setIsHealing] = useState(false);
  const [healingStatus, setHealingStatus] = useState<string>('');
  const [autoHealEnabled, setAutoHealEnabled] = useState(true);

  // Analyze code for potential issues before rendering
  const analyzeCode = useCallback((code: string, fileType: string): ErrorInfo[] => {
    const foundErrors: ErrorInfo[] = [];
    
    if (fileType === 'javascript') {
      // Check for common JS issues
      try {
        // Basic syntax check using Function constructor (won't execute)
        new Function(code);
      } catch (e: any) {
        foundErrors.push({
          message: e.message,
          type: 'syntax',
          file: 'script.js',
        });
      }

      // Check for undefined variables used
      const declared = new Set<string>();
      const usedPattern = /\b([a-z_$][a-z0-9_$]*)\b/gi;
      const declaredPattern = /(?:let|const|var|function)\s+([a-z_$][a-z0-9_$]*)/gi;
      
      let match;
      while ((match = declaredPattern.exec(code)) !== null) {
        declared.add(match[1]);
      }
    }

    if (fileType === 'html') {
      // Check for unclosed tags
      const openTags: string[] = [];
      const tagPattern = /<\/?([a-z0-9]+)(?:\s[^>]*)?>/gi;
      const selfClosing = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr']);
      
      let tagMatch;
      while ((tagMatch = tagPattern.exec(code)) !== null) {
        const [fullMatch, tagName] = tagMatch;
        const lowerTag = tagName.toLowerCase();
        
        if (selfClosing.has(lowerTag)) continue;
        
        if (fullMatch.startsWith('</')) {
          if (openTags.length === 0 || openTags[openTags.length - 1] !== lowerTag) {
            foundErrors.push({
              message: `Unexpected closing tag </${lowerTag}>`,
              type: 'syntax',
              file: 'index.html',
            });
          } else {
            openTags.pop();
          }
        } else if (!fullMatch.endsWith('/>')) {
          openTags.push(lowerTag);
        }
      }

      for (const tag of openTags) {
        foundErrors.push({
          message: `Unclosed tag <${tag}>`,
          type: 'syntax',
          file: 'index.html',
        });
      }
    }

    return foundErrors;
  }, []);

  // Attempt to auto-fix detected errors
  const attemptAutoFix = useCallback((code: string, error: ErrorInfo): { fixed: string; description: string } | null => {
    for (const { pattern, fix, description } of errorPatterns) {
      const match = error.message.match(pattern);
      if (match) {
        try {
          const fixed = fix(match, code);
          if (fixed !== code) {
            return { fixed, description };
          }
        } catch {
          // Fix failed, continue to next pattern
        }
      }
    }
    return null;
  }, []);

  // Process files and attempt healing
  const { srcDoc, processedErrors } = useMemo(() => {
    let html = files['index.html']?.content || '<!DOCTYPE html><html><head><title>Preview</title></head><body><h1>Start building!</h1></body></html>';
    let css = files['styles.css']?.content || '';
    let js = files['script.js']?.content || '';

    const detectedErrors: ErrorInfo[] = [];

    // Analyze each file
    if (js) {
      detectedErrors.push(...analyzeCode(js, 'javascript'));
    }
    detectedErrors.push(...analyzeCode(html, 'html'));

    // Wrap JS in error handler for runtime error catching
    const wrappedJs = js ? `
      window.onerror = function(message, source, lineno, colno, error) {
        window.parent.postMessage({
          type: 'preview-error',
          error: { message, source, lineno, colno, stack: error?.stack }
        }, '*');
        return true;
      };
      window.onunhandledrejection = function(event) {
        window.parent.postMessage({
          type: 'preview-error',
          error: { message: 'Unhandled Promise Rejection: ' + event.reason }
        }, '*');
      };
      try {
        ${js}
      } catch(e) {
        window.parent.postMessage({
          type: 'preview-error',
          error: { message: e.message, stack: e.stack }
        }, '*');
      }
    ` : '';

    // Process HTML
    let processedHtml = html;

    // Add Tailwind CSS for modern styling support
    if (!processedHtml.includes('tailwindcss')) {
      processedHtml = processedHtml.replace(
        '</head>',
        `<script src="https://cdn.tailwindcss.com"></script></head>`
      );
    }

    // Inject CSS
    if (css) {
      processedHtml = processedHtml.replace(
        /<link rel=["']stylesheet["'] href=["']styles\.css["'][^>]*>/gi,
        ''
      );
      processedHtml = processedHtml.replace(
        '</head>',
        `<style>${css}</style></head>`
      );
    }

    // Inject wrapped JS
    if (wrappedJs) {
      processedHtml = processedHtml.replace(
        /<script src=["']script\.js["']><\/script>/gi,
        ''
      );
      processedHtml = processedHtml.replace(
        '</body>',
        `<script>${wrappedJs}</script></body>`
      );
    }

    // Add console capture
    processedHtml = processedHtml.replace(
      '</head>',
      `<script>
        const originalConsole = { log: console.log, error: console.error, warn: console.warn };
        ['log', 'error', 'warn'].forEach(method => {
          console[method] = function(...args) {
            window.parent.postMessage({
              type: 'preview-console',
              method,
              args: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a))
            }, '*');
            originalConsole[method].apply(console, args);
          };
        });
      </script></head>`
    );

    return { srcDoc: processedHtml, processedErrors: detectedErrors };
  }, [files, analyzeCode]);

  // Listen for runtime errors from iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'preview-error') {
        const { error } = event.data;
        setErrors(prev => {
          // Avoid duplicate errors
          if (prev.some(e => e.message === error.message)) return prev;
          return [...prev, { message: error.message, type: 'runtime', line: error.lineno }];
        });

        // Attempt auto-healing if enabled
        if (autoHealEnabled && onAutoFix) {
          const js = files['script.js']?.content || '';
          const result = attemptAutoFix(js, { message: error.message, type: 'runtime' });
          if (result) {
            setIsHealing(true);
            setHealingStatus(`Self-healing: ${result.description}`);
            setTimeout(() => {
              onAutoFix({ 'script.js': result.fixed });
              setIsHealing(false);
              setHealingStatus('');
              setErrors([]);
            }, 1000);
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [files, autoHealEnabled, onAutoFix, attemptAutoFix]);

  // Clear errors when files change
  useEffect(() => {
    setErrors([]);
  }, [files]);

  // Combine detected and runtime errors
  const allErrors = [...processedErrors, ...errors];

  return (
    <div className="h-full w-full flex flex-col bg-background">
      {/* Status Bar */}
      <div className="h-8 border-b flex items-center justify-between px-3 bg-card text-xs">
        <div className="flex items-center gap-2">
          {isHealing ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin text-primary" />
              <span className="text-primary">{healingStatus}</span>
            </>
          ) : allErrors.length > 0 ? (
            <>
              <AlertTriangle className="w-3 h-3 text-destructive" />
              <span className="text-destructive">{allErrors.length} issue{allErrors.length > 1 ? 's' : ''} detected</span>
            </>
          ) : (
            <>
              <CheckCircle className="w-3 h-3 text-green-500" />
              <span className="text-muted-foreground">No issues</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className={`h-6 text-xs gap-1 ${autoHealEnabled ? 'text-primary' : 'text-muted-foreground'}`}
            onClick={() => setAutoHealEnabled(!autoHealEnabled)}
          >
            <Wand2 className="w-3 h-3" />
            Self-Heal {autoHealEnabled ? 'ON' : 'OFF'}
          </Button>
        </div>
      </div>

      {/* Error Panel */}
      {allErrors.length > 0 && !isHealing && (
        <div className="border-b bg-destructive/10 p-2 max-h-32 overflow-y-auto">
          {allErrors.map((error, i) => (
            <div key={i} className="text-xs text-destructive flex items-start gap-2 py-1">
              <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
              <span>
                {error.file && <span className="font-medium">{error.file}: </span>}
                {error.message}
                {error.line && <span className="text-muted-foreground"> (line {error.line})</span>}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Preview iframe */}
      <div className="flex-1 bg-white">
        <iframe
          srcDoc={srcDoc}
          title="Preview"
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-modals allow-forms allow-same-origin"
        />
      </div>
    </div>
  );
}