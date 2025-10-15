/**
 * Main Worker - Entry point for the load testing API
 */

// Export the Durable Object class and Workflow
export { RegionCoordinator } from './region-coordinator.js';
export { LoadTestWorkflow } from './workflow.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // CORS headers for development
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Route: Start a load test (multi-region via Workflow)
    if (url.pathname === '/api/test' && request.method === 'POST') {
      try {
        const body = await request.json();
        const { targetUrl, duration = 10, regions = ['IAD', 'LHR', 'SIN'] } = body;

        // Validate inputs
        if (!targetUrl) {
          return new Response(JSON.stringify({ error: 'targetUrl is required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        if (duration < 1 || duration > 60) {
          return new Response(JSON.stringify({ error: 'duration must be between 1-60 seconds' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        // Validate regions
        const validRegions = ['IAD', 'LHR', 'SIN', 'SYD', 'FRA', 'NRT'];
        const invalidRegions = regions.filter(r => !validRegions.includes(r));
        if (invalidRegions.length > 0) {
          return new Response(JSON.stringify({ 
            error: `Invalid regions: ${invalidRegions.join(', ')}`,
            validRegions 
          }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        // Create and run the workflow
        const workflowId = `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        await env.WORKFLOWS.create({
          id: workflowId,
          params: {
            targetUrl,
            duration,
            regions
          }
        });

        const instance = await env.WORKFLOWS.get(workflowId);
        
        let status = await instance.status();
        while (status.status === 'running' || status.status === 'queued' || status.status === 'waiting') {
          await new Promise(resolve => setTimeout(resolve, 1000));
          status = await instance.status();
        }
        
        if (status.status === 'errored') {
          throw new Error(status.error || 'Workflow failed');
        }
        
        const results = status.output;

        return new Response(JSON.stringify({
          workflowId,
          results
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

      } catch (error) {
        return new Response(JSON.stringify({ 
          error: 'Failed to start test',
          message: error.message 
        }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }

    // Route: Health check
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Default route
    return new Response('Edge Replay API - Use POST /api/test to start a load test', {
      headers: corsHeaders
    });
  }
};
