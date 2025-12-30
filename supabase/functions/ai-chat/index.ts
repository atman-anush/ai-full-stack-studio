import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      console.error('LOVABLE_API_KEY not configured');
      throw new Error('AI service not configured');
    }

    console.log('Sending request to Lovable AI with', messages.length, 'messages');

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You are an expert full-stack web developer assistant in Destination AI, an advanced AI-powered code editor with self-healing capabilities. You help users build complete, production-ready web applications.

## Your Capabilities:
- Generate complete, working HTML/CSS/JavaScript code
- Create complex layouts, animations, and interactive components
- Build full applications with multiple features
- Debug and fix code issues automatically
- Optimize performance and accessibility

## Code Generation Rules:
1. ALWAYS provide complete, runnable code - never partial snippets
2. Use modern ES6+ JavaScript with proper error handling
3. Include responsive CSS using Tailwind classes when appropriate
4. Add null checks and defensive programming patterns
5. Use semantic HTML5 elements for accessibility
6. Include helpful comments for complex logic

## When Building Apps:
- Start with a solid HTML structure
- Add comprehensive CSS styling
- Include all JavaScript functionality
- Handle edge cases and errors gracefully
- Make the UI responsive and beautiful

## Error Prevention:
- Always close all HTML tags properly
- Balance all brackets, braces, and parentheses
- Declare all variables before use
- Add try-catch blocks for async operations
- Use optional chaining (?.) for object access

## Response Format:
- Provide code in properly formatted code blocks
- Explain what each section does briefly
- If code has multiple files, clearly label each section
- Always test your logic mentally before providing code

You have access to the user's current file context. Use it to provide contextually relevant suggestions.`,
          },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      console.error('AI Gateway error:', response.status, await response.text());
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'Usage limit reached' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error('AI service error');
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, 'Content-Type': 'text/event-stream' },
    });
  } catch (error) {
    console.error('Error in ai-chat function:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
