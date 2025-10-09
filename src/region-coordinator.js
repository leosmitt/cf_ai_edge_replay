/**
 * RegionCoordinator - Durable Object that executes load tests
 * Each instance runs in a specific Cloudflare region
 */

export class RegionCoordinator {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);

    // Route: Start load test
    if (url.pathname === '/start' && request.method === 'POST') {
      try {
        const { targetUrl, duration, region, startTime } = await request.json();
        
        // If startTime is provided, wait until that time
        if (startTime) {
          const now = Date.now();
          const delay = startTime - now;
          if (delay > 0) {
            console.log(`Region ${region}: Waiting ${delay}ms for synchronized start`);
            await this.sleep(delay);
          }
        }
        
        console.log(`Region ${region}: Starting load test now`);
        const results = await this.executeLoadTest(targetUrl, duration, region);
        
        return new Response(JSON.stringify(results), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error) {
        return new Response(JSON.stringify({ 
          error: error.message 
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    return new Response('RegionCoordinator DO', { status: 404 });
  }

  /**
   * Execute load test: make requests every 100ms for specified duration
   */
  async executeLoadTest(targetUrl, durationSeconds, region = 'unknown') {
    const results = {
      region,
      targetUrl,
      duration: durationSeconds,
      startTime: Date.now(),
      requests: [],
      summary: {
        total: 0,
        successful: 0,
        failed: 0,
        avgLatency: 0,
        minLatency: Infinity,
        maxLatency: 0,
        statusCodes: {}
      }
    };

    // Calculate how many requests to make
    const intervalMs = 100; // Request every 100ms
    const totalRequests = Math.floor((durationSeconds * 1000) / intervalMs);

    console.log(`Region ${region}: Starting load test - ${totalRequests} requests over ${durationSeconds}s`);

    // Execute requests at regular intervals
    for (let i = 0; i < totalRequests; i++) {
      const requestStart = Date.now();

      try {
        // Make the HTTP request
        const response = await fetch(targetUrl, {
          method: 'GET',
          // Add a timeout to prevent hanging
          signal: AbortSignal.timeout(5000)
        });

        const latency = Date.now() - requestStart;
        const statusCode = response.status;

        // Record this request
        results.requests.push({
          timestamp: requestStart,
          latency,
          statusCode,
          success: response.ok
        });

        // Update summary
        results.summary.total++;
        if (response.ok) {
          results.summary.successful++;
        } else {
          results.summary.failed++;
        }

        // Track status codes
        results.summary.statusCodes[statusCode] = 
          (results.summary.statusCodes[statusCode] || 0) + 1;

        // Update latency stats
        results.summary.minLatency = Math.min(results.summary.minLatency, latency);
        results.summary.maxLatency = Math.max(results.summary.maxLatency, latency);

      } catch (error) {
        // Request failed (timeout, network error, etc.)
        const latency = Date.now() - requestStart;
        
        results.requests.push({
          timestamp: requestStart,
          latency,
          statusCode: 0,
          success: false,
          error: error.message
        });

        results.summary.total++;
        results.summary.failed++;
      }

      // Wait for the interval before next request
      // Adjust for time already spent making the request
      const elapsed = Date.now() - requestStart;
      const waitTime = Math.max(0, intervalMs - elapsed);
      
      if (waitTime > 0 && i < totalRequests - 1) {
        await this.sleep(waitTime);
      }
    }

    // Calculate average latency
    const totalLatency = results.requests.reduce((sum, req) => sum + req.latency, 0);
    results.summary.avgLatency = Math.round(totalLatency / results.summary.total);

    // Calculate percentiles
    const latencies = results.requests.map(r => r.latency).sort((a, b) => a - b);
    results.summary.p50 = latencies[Math.floor(latencies.length * 0.5)];
    results.summary.p95 = latencies[Math.floor(latencies.length * 0.95)];
    results.summary.p99 = latencies[Math.floor(latencies.length * 0.99)];

    results.endTime = Date.now();
    results.actualDuration = results.endTime - results.startTime;

    console.log(`Region ${region}: Load test complete - ${results.summary.total} requests, avg ${results.summary.avgLatency}ms`);

    return results;
  }

  /**
   * Sleep utility for rate limiting
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}