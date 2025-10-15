/**
 * LoadTestWorkflow - Orchestrates multi-region load testing
 * Spawns multiple RegionCoordinator Durable Objects and aggregates results
 */

import { WorkflowEntrypoint } from 'cloudflare:workers';
import { AIAnalyzer } from './ai.js';

export class LoadTestWorkflow extends WorkflowEntrypoint {
  async run(event, step) {
    const { targetUrl, duration, regions } = event.payload;

    console.log(`Starting multi-region load test for ${targetUrl} across ${regions.length} regions`);

    // Step 1: Calculate synchronized start time (5 seconds from now)
    const startTime = await step.do('calculate-start-time', async () => {
      return Date.now() + 5000; // 5 second delay for coordination
    });

    // Step 2: Spawn Durable Objects in each region and start tests
    const regionResults = await step.do('execute-region-tests', async () => {
      const promises = regions.map(async (region) => {
        try {
          // Create a unique DO ID for this region + test
          const doId = `${region}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          const id = this.env.REGION_COORDINATOR.idFromName(doId);
          const stub = this.env.REGION_COORDINATOR.get(id);

          console.log(`Spawning DO for region: ${region}`);

          // Call the DO to start the test
          const response = await stub.fetch(new Request('https://fake-host/start', {
            method: 'POST',
            body: JSON.stringify({
              targetUrl,
              duration,
              region,
              startTime
            })
          }));

          const result = await response.json();

          return {
            region,
            success: true,
            data: result
          };

        } catch (error) {
          console.error(`Error in region ${region}:`, error);
          return {
            region,
            success: false,
            error: error.message
          };
        }
      });

      // Wait for all regions to complete
      return await Promise.all(promises);
    });

    // Step 3: Aggregate results across all regions
    const aggregatedResults = await step.do('aggregate-results', async () => {
      const successful = regionResults.filter(r => r.success);
      const failed = regionResults.filter(r => !r.success);

      const aggregated = {
        targetUrl,
        duration,
        testStartTime: startTime,
        testEndTime: Date.now(),
        totalRegions: regions.length,
        successfulRegions: successful.length,
        failedRegions: failed.length,
        regions: {}
      };

      // Organize results by region
      successful.forEach(result => {
        aggregated.regions[result.region] = {
          success: true,
          summary: result.data.summary,
          actualDuration: result.data.actualDuration,
          totalRequests: result.data.summary.total
        };
      });

      failed.forEach(result => {
        aggregated.regions[result.region] = {
          success: false,
          error: result.error
        };
      });

      // Calculate global statistics
      aggregated.globalStats = this.calculateGlobalStats(successful);

      return aggregated;
    });

    // Step 4: Generate AI analysis
    const aiAnalyzer = new AIAnalyzer(this.env);
     const aiAnalysis = await step.do('generate-ai-analysis', async () => {
      if (aggregatedResults.successfulRegions === 0) return { summary: 'All regions failed.', insights: [] };
      return await aiAnalyzer.generateAnalysis(aggregatedResults);
    });

    aggregatedResults.aiAnalysis = aiAnalysis;

    return aggregatedResults;
  }

  /**
   * Calculate aggregate statistics across all successful regions
   */
  calculateGlobalStats(successfulResults) {
    if (successfulResults.length === 0) {
      return null;
    }

    const allLatencies = [];
    let totalRequests = 0;
    let totalSuccessful = 0;
    let totalFailed = 0;

    successfulResults.forEach(result => {
      const summary = result.data.summary;
      totalRequests += summary.total;
      totalSuccessful += summary.successful;
      totalFailed += summary.failed;

      // Collect all individual request latencies for global percentiles
      result.data.requests.forEach(req => {
        allLatencies.push(req.latency);
      });
    });

    allLatencies.sort((a, b) => a - b);

    return {
      totalRequests,
      totalSuccessful,
      totalFailed,
      successRate: ((totalSuccessful / totalRequests) * 100).toFixed(2) + '%',
      globalAvgLatency: Math.round(allLatencies.reduce((a, b) => a + b, 0) / allLatencies.length),
      globalMinLatency: Math.min(...allLatencies),
      globalMaxLatency: Math.max(...allLatencies),
      globalP50: allLatencies[Math.floor(allLatencies.length * 0.5)],
      globalP95: allLatencies[Math.floor(allLatencies.length * 0.95)],
      globalP99: allLatencies[Math.floor(allLatencies.length * 0.99)]
    };
  }
}