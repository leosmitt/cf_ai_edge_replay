# EdgeReplay — AI-Assisted Development Prompts

## 1
I'm building a distributed load testing tool on Cloudflare for an internship application. 
MVP Goal: Test a URL from multiple regions and collect performance metrics. 
Stack:
- Cloudflare Workers (API)
- Workflows (orchestration)
- Durable Objects (execute tests per region)
- Workers AI with Llama 3.3 (analysis - later) 

What I need right now: Create the basic wrangler.toml and project structure for a Worker that uses Workflows and Durable Objects.

Then create a simple Durable Object called RegionCoordinator that can:      
1. Accept a target URL and test duration
2. Make HTTP requests every 100ms for the specified duration
3. Collect latency and status codes
4. Return the results Keep it simple - no WebSockets or AI yet, just the core load testing logic.


## 2
Now create a Workflow that spawns multiple RegionCoordinator Durable Objects for different regions (IAD, LHR, SIN) and aggregates their results.

## 3
let instance = await env.WORKFLOWS.create({ id: workflowId, params: { targetUrl, duration, regions } }); 
✘ [ERROR] WARNING: Tried to access method or property 'create' on a Service Binding or Durable Object stub. Are you trying to use RPC? If so, please enable the 'rpc' compat flag or update your compat date to 2024-04-03 or later (see https://developers.cloudflare.com/workers/configuration/compatibility-dates/ ). If you are not trying to use RPC, please note that in the future, this property (and all other property names) will appear to be present as an RPC method.

## 4
Add Workers AI to analyze the aggregated results and generate a plain English summary explaining performance differences between regions and potential bottlenecks.

## 5 
Create a frontend and help me implement it

##
How do I use this frontend in cloudflare pages