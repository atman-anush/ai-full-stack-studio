import { useMemo } from 'react';

interface LivePreviewProps {
  files: Record<string, { name: string; content: string; language: string }>;
}

export function LivePreview({ files }: LivePreviewProps) {
  const srcDoc = useMemo(() => {
    const html = files['index.html']?.content || '<html><body><h1>No index.html</h1></body></html>';
    const css = files['styles.css']?.content || '';
    const js = files['script.js']?.content || '';

    // Inject CSS and JS into HTML
    let processedHtml = html;
    
    // Add CSS
    if (css && !processedHtml.includes('<style>')) {
      processedHtml = processedHtml.replace(
        '</head>',
        `<style>${css}</style></head>`
      );
    }

    // Add JS
    if (js) {
      // Remove existing script.js reference and add inline script
      processedHtml = processedHtml.replace(
        /<script src=["']script\.js["']><\/script>/gi,
        ''
      );
      processedHtml = processedHtml.replace(
        '</body>',
        `<script>${js}</script></body>`
      );
    }

    // Remove CSS link if we're injecting inline
    if (css) {
      processedHtml = processedHtml.replace(
        /<link rel=["']stylesheet["'] href=["']styles\.css["'][^>]*>/gi,
        ''
      );
    }

    return processedHtml;
  }, [files]);

  return (
    <div className="h-full w-full bg-white">
      <iframe
        srcDoc={srcDoc}
        title="Preview"
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-modals"
      />
    </div>
  );
}
