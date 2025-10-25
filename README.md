# Edge Replay - Distributed Load Testing Platform

> AI-powered load testing from Cloudflare's global edge network

## Architecture

Edge Replay demonstrates the following Cloudflare technologies:

- **Workers AI (Llama 3.3)**: Generates intelligent performance analysis
- **Workflows**: Orchestrates multi-step distributed testing
- **Durable Objects**: Manages stateful load test execution
- **Workers**: API endpoint for test coordination
- **Pages**: Frontend deployment (React SPA)

### Design Note: Multi-Region Testing

The architecture is designed for true multi-region load testing by spawning Durable Objects with region-specific IDs. While Cloudflare's automatic routing determines actual DO placement (true geographic distribution would require multiple accounts or Cloudflare Enterprise features), the code demonstrates:

1. **Workflow orchestration** - Coordinating parallel async operations
2. **Synchronized execution** - DOs start tests at the same timestamp
3. **Distributed aggregation** - Combining results from multiple sources
4. **AI-powered analysis** - Intelligent insights from distributed data

The application functions as a production-ready load tester, with results showing performance characteristics across Cloudflare's edge network.

## Live Demo

- **Frontend**: https://30fae48b.edge-replay-frontend.pages.dev/
- **API**: https://cf_ai_edge-replay.fnael-salgado.workers.dev

## Quick Start

### Prerequisites
- Node.js 18+
- Cloudflare account
- Wrangler CLI: `npm install -g wrangler`

### Backend Deployment

```bash
# Install dependencies
npm install

# Login to Cloudflare
wrangler login

# Deploy worker
wrangler deploy

# Note your worker URL
```

### Frontend Deployment

```bash
cd frontend
npm install

# Set API URL
echo "REACT_APP_API_URL=https://your-worker.workers.dev" > .env.production

# Build and deploy
npm run build
npx wrangler pages deploy build --project-name=edge-replay-frontend
```

### Local Development

```bash
# Terminal 1: Run worker locally
npm run dev

# Terminal 2: Run frontend
cd frontend
npm start
```

## Usage

1. Enter target URL to test
2. Select test duration (5-60 seconds)
3. Choose regions to test from
4. Click "Start Load Test"
5. View real-time commentary and AI-powered analysis

## Technology Stack

- **Backend**: Cloudflare Workers, Workflows, Durable Objects, Workers AI
- **Frontend**: React, Tailwind CSS, Lucide Icons
- **AI Model**: Llama 3.3 70B Instruct (FP8 Fast)

## Project Structure

```
.
├── src/
│   ├── index.js           # Worker entry point
│   ├── workflow.js        # LoadTestWorkflow (orchestration)
│   ├── region-coordinator.js  # RegionCoordinator DO
│   └── ai.js              # Workers AI integration
├── frontend/
│   └── src/
│       ├── index.js       # React dashboard
│       └── index.css      # Tailwind styles
└── wrangler.toml          # Cloudflare configuration
```

## Features

✅ **Distributed Load Testing**: Concurrent tests from multiple edge locations  
✅ **AI-Powered Analysis**: Intelligent performance insights  
✅ **Real-time Updates**: Live commentary during test execution  
✅ **Workflow Orchestration**: Multi-step async coordination  
✅ **Global Statistics**: Aggregated metrics across all regions  
✅ **Visual Dashboard**: Interactive UI with charts and graphs

## API Endpoints

### POST /api/test
Start a multi-region load test

**Request:**
```json
{
  "targetUrl": "https://example.com",
  "duration": 10,
  "regions": ["IAD", "LHR", "SIN"]
}
```

**Response:**
```json
{
  "workflowId": "test-1234567890-abc123",
  "results": {
    "globalStats": { ... },
    "regions": { ... },
    "aiAnalysis": { ... }
  }
}
```

## Acknowledgments

Built as part of Cloudflare internship application to demonstrate:
- Modern serverless architecture
- AI integration at the edge
- Distributed systems design
- Production-ready TypeScript/JavaScript