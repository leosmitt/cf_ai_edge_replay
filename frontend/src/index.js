import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Play, Globe, Activity, TrendingUp, Zap, AlertCircle, CheckCircle } from 'lucide-react';
import './index.css';

function EdgeReplayDashboard() {
  const [isRunning, setIsRunning] = useState(false);
  const [targetUrl, setTargetUrl] = useState('https://example.com');
  const [duration, setDuration] = useState(10);
  const [selectedRegions, setSelectedRegions] = useState(['IAD', 'LHR', 'SIN']);
  const [narration, setNarration] = useState([]);
  const [results, setResults] = useState(null);

  const regions = [
    { code: 'IAD', name: 'US East (Virginia)', flag: '🇺🇸' },
    { code: 'LHR', name: 'Europe (London)', flag: '🇬🇧' },
    { code: 'SIN', name: 'Asia (Singapore)', flag: '🇸🇬' },
    { code: 'SYD', name: 'Oceania (Sydney)', flag: '🇦🇺' },
    { code: 'FRA', name: 'Europe (Frankfurt)', flag: '🇩🇪' },
    { code: 'NRT', name: 'Asia (Tokyo)', flag: '🇯🇵' }
  ];

  const toggleRegion = (code) => {
    setSelectedRegions(prev => 
      prev.includes(code) 
        ? prev.filter(r => r !== code)
        : [...prev, code]
    );
  };

  const startTest = async () => {
    setIsRunning(true);
    setNarration([]);
    setResults(null);

    try {
      // Use environment variable for API endpoint
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8787';
      
      setNarration(prev => [...prev, { 
        text: `Initializing distributed load test across ${selectedRegions.length} regions...`, 
        timestamp: Date.now() 
      }]);

      const response = await fetch(`${apiUrl}/api/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl,
          duration,
          regions: selectedRegions
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Test failed');
      }

      const data = await response.json();
      
      // Simulate real-time narration
      const updates = [
        `Coordinating synchronized start across edge locations...`,
        `Test in progress - monitoring ${selectedRegions.length} concurrent streams...`,
        `${data.results.successfulRegions} regions completed successfully`,
        `Analyzing ${data.results.globalStats.totalRequests} total requests...`,
        `Performance analysis complete!`
      ];

      for (let i = 0; i < updates.length; i++) {
        await new Promise(r => setTimeout(r, 1000));
        setNarration(prev => [...prev, { text: updates[i], timestamp: Date.now() }]);
      }

      setResults(data.results);
    } catch (error) {
      setNarration(prev => [...prev, { 
        text: `Error: ${error.message}`, 
        timestamp: Date.now(),
        error: true 
      }]);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-blue-500/20 rounded-xl">
            <Globe className="w-8 h-8 text-blue-400" />
          </div>
          <div>
            <h1 className="text-4xl font-bold">Edge Replay</h1>
            <p className="text-slate-400">Distributed Load Testing from Cloudflare's Global Edge</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Configuration Panel */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Test Configuration
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-2">Target URL</label>
                  <input
                    type="url"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="https://example.com"
                    disabled={isRunning}
                  />
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-2">
                    Duration: {duration}s
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="60"
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value))}
                    className="w-full"
                    disabled={isRunning}
                  />
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-3">
                    Test Regions ({selectedRegions.length})
                  </label>
                  <div className="space-y-2">
                    {regions.map(region => (
                      <button
                        key={region.code}
                        onClick={() => toggleRegion(region.code)}
                        disabled={isRunning}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all ${
                          selectedRegions.includes(region.code)
                            ? 'bg-blue-500/20 border-blue-500 text-white'
                            : 'bg-slate-900/30 border-slate-700 text-slate-400 hover:border-slate-600'
                        } ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <span className="text-2xl">{region.flag}</span>
                        <div className="flex-1 text-left">
                          <div className="font-medium text-sm">{region.code}</div>
                          <div className="text-xs opacity-70">{region.name}</div>
                        </div>
                        {selectedRegions.includes(region.code) && (
                          <CheckCircle className="w-4 h-4 text-blue-400" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={startTest}
                  disabled={isRunning || selectedRegions.length === 0}
                  className={`w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
                    isRunning || selectedRegions.length === 0
                      ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 shadow-lg shadow-blue-500/50'
                  }`}
                >
                  <Play className="w-5 h-5" />
                  {isRunning ? 'Test Running...' : 'Start Load Test'}
                </button>
              </div>
            </div>

            {/* Live Narration */}
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" />
                Live Commentary
              </h2>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {narration.length === 0 ? (
                  <p className="text-slate-500 text-sm">Start a test to see live updates...</p>
                ) : (
                  narration.map((update, i) => (
                    <div
                      key={i}
                      className={`p-3 rounded-lg text-sm ${
                        update.error 
                          ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                          : 'bg-slate-900/50 border border-slate-700'
                      }`}
                    >
                      {update.text}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2 space-y-6">
            {results ? (
              <>
                {/* Global Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Requests', value: results.globalStats.totalRequests, icon: Activity },
                    { label: 'Success Rate', value: results.globalStats.successRate, icon: CheckCircle },
                    { label: 'Avg Latency', value: `${results.globalStats.globalAvgLatency}ms`, icon: TrendingUp },
                    { label: 'P95 Latency', value: `${results.globalStats.globalP95}ms`, icon: AlertCircle }
                  ].map((stat, i) => (
                    <div key={i} className="bg-slate-800/50 backdrop-blur rounded-xl p-4 border border-slate-700">
                      <stat.icon className="w-5 h-5 text-blue-400 mb-2" />
                      <div className="text-2xl font-bold">{stat.value}</div>
                      <div className="text-xs text-slate-400">{stat.label}</div>
                    </div>
                  ))}
                </div>

                {/* Regional Performance */}
                <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
                  <h2 className="text-xl font-semibold mb-4">Regional Performance</h2>
                  <div className="space-y-3">
                    {Object.entries(results.regions).map(([code, data]) => {
                      if (!data.success) return null;
                      const region = regions.find(r => r.code === code);
                      const latencyPercent = (data.summary.avgLatency / results.globalStats.globalMaxLatency) * 100;
                      
                      return (
                        <div key={code} className="bg-slate-900/30 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">{region?.flag}</span>
                              <span className="font-semibold">{code}</span>
                            </div>
                            <span className="text-sm text-slate-400">
                              {data.summary.avgLatency}ms avg
                            </span>
                          </div>
                          <div className="w-full bg-slate-800 rounded-full h-2">
                            <div
                              className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all"
                              style={{ width: `${latencyPercent}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-xs text-slate-500 mt-2">
                            <span>P95: {data.summary.p95}ms</span>
                            <span>{data.totalRequests} requests</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* AI Analysis */}
                {results.aiAnalysis && (
                  <div className="bg-gradient-to-br from-purple-900/30 to-blue-900/30 backdrop-blur rounded-2xl p-6 border border-purple-700/50">
                    <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-purple-400" />
                      AI Performance Analysis
                    </h2>
                    <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                      {results.aiAnalysis.summary}
                    </p>
                    {results.aiAnalysis.insights.recommendedActions && (
                      <div className="mt-4 space-y-2">
                        <div className="text-sm font-semibold text-purple-300">Recommendations:</div>
                        {results.aiAnalysis.insights.recommendedActions.map((action, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm text-slate-400">
                            <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                            {action}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-12 border border-slate-700 flex flex-col items-center justify-center text-center">
                <Globe className="w-16 h-16 text-slate-600 mb-4" />
                <h3 className="text-xl font-semibold text-slate-400 mb-2">No Active Test</h3>
                <p className="text-slate-500">Configure and start a load test to see results</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const container = document.getElementById('root');
const root = createRoot(container);
root.render(<EdgeReplayDashboard />);