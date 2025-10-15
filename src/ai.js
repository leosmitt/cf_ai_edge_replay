/**
 * ai.js - Workers AI integration for LoadTestWorkflow
 * Contains functions to generate analysis and extract recommendations
 */

export class AIAnalyzer {
  constructor(env) {
    this.env = env; // Workers environment (wrangler bindings)
  }

  /**
   * Generate AI analysis of aggregated load test results
   * @param {Object} aggregatedResults - Results from multi-region load test
   * @returns {Object} Analysis summary and insights
   */
  async generateAnalysis(aggregatedResults) {
    const { regions, globalStats, targetUrl } = aggregatedResults;

    const regionComparison = Object.entries(regions)
      .filter(([_, data]) => data.success)
      .map(([region, data]) => ({
        region,
        avgLatency: data.summary.avgLatency,
        p95Latency: data.summary.p95,
        successRate: ((data.summary.successful / data.summary.total) * 100).toFixed(1),
        totalRequests: data.summary.total
      }))
      .sort((a, b) => a.avgLatency - b.avgLatency);

    const fastest = regionComparison[0];
    const slowest = regionComparison[regionComparison.length - 1];
    const latencyDifference = slowest.avgLatency - fastest.avgLatency;
    const percentDifference = ((latencyDifference / fastest.avgLatency) * 100).toFixed(0);

    const prompt = `You are a web performance engineer analyzing distributed load test results.

TARGET: ${targetUrl}
TEST DURATION: ${aggregatedResults.duration} seconds

GLOBAL STATISTICS:
- Total Requests: ${globalStats.totalRequests}
- Success Rate: ${globalStats.successRate}
- Global Average Latency: ${globalStats.globalAvgLatency}ms
- Global P95 Latency: ${globalStats.globalP95}ms

REGIONAL PERFORMANCE (sorted by speed):
${regionComparison.map(r => `- ${r.region}: ${r.avgLatency}ms avg, ${r.p95Latency}ms p95, ${r.successRate}% success rate`).join('\n')}

KEY OBSERVATIONS:
- Fastest region: ${fastest.region} (${fastest.avgLatency}ms)
- Slowest region: ${slowest.region} (${slowest.avgLatency}ms)
- Performance gap: ${latencyDifference}ms (${percentDifference}% slower)

Provide a concise analysis in plain English covering:
1. Performance Summary
2. Regional Differences
3. Potential Bottlenecks
4. Recommendations

Be conversational and specific. Use actual numbers from the data.`;

    try {
      const response = await this.env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
        messages: [
          { role: 'system', content: 'You are a senior web performance engineer providing clear, actionable analysis of load test results.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 800,
        temperature: 0.7
      });

      const analysisText = response.response || response.text || JSON.stringify(response);

      return {
        summary: analysisText,
        insights: {
          fastestRegion: fastest.region,
          slowestRegion: slowest.region,
          performanceGap: `${latencyDifference}ms (${percentDifference}% difference)`,
          globalSuccessRate: globalStats.successRate,
          recommendedActions: this.extractRecommendations(analysisText)
        }
      };
    } catch (error) {
      console.error('AI analysis failed:', error);

      // Fallback analysis if AI fails
      return {
        summary: `Load test completed across ${regionComparison.length} regions. ${fastest.region} was the fastest with ${fastest.avgLatency}ms avg latency, while ${slowest.region} was slowest at ${slowest.avgLatency}ms (${percentDifference}% slower). Global success rate was ${globalStats.successRate}.`,
        insights: {
          fastestRegion: fastest.region,
          slowestRegion: slowest.region,
          performanceGap: `${latencyDifference}ms (${percentDifference}% difference)`,
          globalSuccessRate: globalStats.successRate,
          aiError: error.message
        }
      };
    }
  }

  /**
   * Extract key recommendations from AI text
   * @param {string} analysisText
   * @returns {string[]} Array of recommendations
   */
  extractRecommendations(analysisText) {
    const recommendations = [];
    const text = analysisText.toLowerCase();

    if (text.includes('cdn') || text.includes('cache') || text.includes('caching')) {
      recommendations.push('Implement CDN or improve caching strategy');
    }
    if (text.includes('load balanc') || text.includes('geo') || text.includes('region')) {
      recommendations.push('Consider geographic load balancing');
    }
    if (text.includes('origin') || text.includes('server location')) {
      recommendations.push('Review origin server placement');
    }
    if (text.includes('optimize') || text.includes('compress')) {
      recommendations.push('Optimize content delivery and compression');
    }

    return recommendations.length > 0 ? recommendations : ['Review performance metrics and consider CDN implementation'];
  }
}
