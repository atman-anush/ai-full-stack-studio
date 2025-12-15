import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { ProjectFiles } from '@/hooks/useProjects';

export async function exportProjectAsZip(projectName: string, files: ProjectFiles) {
  const zip = new JSZip();

  // Add all files to the zip
  Object.entries(files).forEach(([path, file]) => {
    zip.file(path, file.content);
  });

  // Add a README
  const readme = `# ${projectName}

This project was created with Destination AI.

## Getting Started

1. Open \`index.html\` in your browser
2. Or serve with any static file server

## Files

${Object.keys(files).map(f => `- ${f}`).join('\n')}

---
Built with ❤️ using Destination AI
`;
  zip.file('README.md', readme);

  // Generate and download
  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, `${projectName.toLowerCase().replace(/\s+/g, '-')}.zip`);
}
