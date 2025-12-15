import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from '@/hooks/use-toast';
import { Json } from '@/integrations/supabase/types';

export interface ProjectFile {
  name: string;
  content: string;
  language: string;
}

export interface ProjectFiles {
  [path: string]: ProjectFile;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  files: ProjectFiles;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export function useProjects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchProjects();
    } else {
      setProjects([]);
      setLoading(false);
    }
  }, [user]);

  const fetchProjects = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    if (error) {
      toast({
        title: 'Error fetching projects',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      setProjects((data || []).map(p => ({
        ...p,
        files: (p.files as unknown as ProjectFiles) || {}
      })));
    }
    setLoading(false);
  };

  const createProject = async (name: string, description?: string) => {
    if (!user) return null;

    const defaultFiles: ProjectFiles = {
      'index.html': {
        name: 'index.html',
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div id="app">
    <h1>Welcome to ${name}</h1>
    <p>Start building something amazing!</p>
  </div>
  <script src="script.js"></script>
</body>
</html>`,
        language: 'html',
      },
      'styles.css': {
        name: 'styles.css',
        content: `* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: system-ui, -apple-system, sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

#app {
  text-align: center;
  color: white;
}

h1 {
  font-size: 3rem;
  margin-bottom: 1rem;
}

p {
  font-size: 1.25rem;
  opacity: 0.9;
}`,
        language: 'css',
      },
      'script.js': {
        name: 'script.js',
        content: `// Your JavaScript code here
console.log('Hello from ${name}!');

document.addEventListener('DOMContentLoaded', () => {
  console.log('App loaded successfully!');
});`,
        language: 'javascript',
      },
    };

    const { data, error } = await supabase
      .from('projects')
      .insert({
        user_id: user.id,
        name,
        description: description || null,
        files: defaultFiles as unknown as Json,
      })
      .select()
      .single();

    if (error) {
      toast({
        title: 'Error creating project',
        description: error.message,
        variant: 'destructive',
      });
      return null;
    }

    const newProject = {
      ...data,
      files: (data.files as unknown as ProjectFiles) || {}
    };
    setProjects(prev => [newProject, ...prev]);
    toast({ title: 'Project created successfully!' });
    return newProject;
  };

  const updateProject = async (id: string, updates: Partial<Pick<Project, 'name' | 'description' | 'files' | 'is_public'>>) => {
    const updateData: Record<string, unknown> = { ...updates };
    if (updates.files) {
      updateData.files = updates.files as unknown as Json;
    }

    const { error } = await supabase
      .from('projects')
      .update(updateData)
      .eq('id', id);

    if (error) {
      toast({
        title: 'Error updating project',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }

    setProjects(prev =>
      prev.map(p => (p.id === id ? { ...p, ...updates, updated_at: new Date().toISOString() } : p))
    );
    return true;
  };

  const deleteProject = async (id: string) => {
    const { error } = await supabase.from('projects').delete().eq('id', id);

    if (error) {
      toast({
        title: 'Error deleting project',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }

    setProjects(prev => prev.filter(p => p.id !== id));
    toast({ title: 'Project deleted' });
    return true;
  };

  return {
    projects,
    loading,
    createProject,
    updateProject,
    deleteProject,
    refetch: fetchProjects,
  };
}
