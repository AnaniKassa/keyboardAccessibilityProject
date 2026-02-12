# Operational & Developer Stack

This document covers DevOps, governance, and lifecycle management for the Keyboard Navigation Tester serverless application.

---

## 5.1 Observability

### Distributed Tracing

#### AWS X-Ray Integration

**Implementation:**
```typescript
// Lambda function with X-Ray tracing
import AWSXRay from 'aws-xray-sdk-core';
import AWS from 'aws-sdk';

const AWSXRay = require('aws-xray-sdk-core');
const AWS = AWSXRay.captureAWS(require('aws-sdk'));

// Lambda handler
export const handler = async (event) => {
  const segment = AWSXRay.getSegment();
  
  // Create subsegment for Playwright execution
  const subsegment = segment.addNewSubsegment('playwright-test');
  
  try {
    // Test navigation logic
    const result = await testNavigation(event.url);
    subsegment.addMetadata('testResult', result);
    return result;
  } catch (error) {
    subsegment.addError(error);
    throw error;
  } finally {
    subsegment.close();
  }
};
```

**X-Ray Configuration:**
- **Service Map**: Visualize request flow through API Gateway → Lambda → S3
- **Trace Analysis**: Identify bottlenecks in Playwright execution
- **Error Tracking**: Pinpoint failures in navigation testing

**Cost**: First 100K traces free, then $5 per 1M traces

#### OpenTelemetry (Alternative)

```typescript
import { NodeTracerProvider } from '@opentelemetry/node';
import { AWSXRayPropagator } from '@opentelemetry/propagator-aws-xray';

const tracer = new NodeTracerProvider({
  plugins: {
    http: { enabled: true },
    https: { enabled: true },
  },
});

tracer.register();
```

### Logging Across Ephemeral Functions

#### Structured Logging

```typescript
// Lambda logging with context
import { Logger } from '@aws-lambda-powertools/logger';

const logger = new Logger({
  serviceName: 'navigation-tester',
  logLevel: 'INFO',
});

export const handler = async (event, context) => {
  logger.addContext({
    requestId: context.requestId,
    functionName: context.functionName,
    url: event.url,
  });
  
  logger.info('Starting navigation test', {
    url: event.url,
    timestamp: new Date().toISOString(),
  });
  
  try {
    const result = await testNavigation(event.url);
    logger.info('Test completed', {
      testId: result.testId,
      duration: result.duration,
      issuesFound: result.issues.length,
    });
    return result;
  } catch (error) {
    logger.error('Test failed', { error: error.message, stack: error.stack });
    throw error;
  }
};
```

#### CloudWatch Logs Structure

**Log Groups:**
- `/aws/lambda/navigation-tester-test`
- `/aws/lambda/navigation-tester-report`

**Log Format:**
```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "level": "INFO",
  "requestId": "abc-123",
  "functionName": "navigation-tester-test",
  "message": "Test completed",
  "metadata": {
    "url": "https://example.com",
    "testId": "test-123",
    "duration": 45000,
    "issuesFound": 3
  }
}
```

**Retention**: 7 days (cost-optimized)

### Metrics and Performance Monitoring

#### CloudWatch Custom Metrics

```typescript
import { Metrics } from '@aws-lambda-powertools/metrics';

const metrics = new Metrics({
  namespace: 'NavigationTester',
  serviceName: 'navigation-tester',
});

export const handler = async (event) => {
  const startTime = Date.now();
  
  try {
    const result = await testNavigation(event.url);
    const duration = Date.now() - startTime;
    
    // Publish custom metrics
    metrics.addMetric('TestDuration', 'Milliseconds', duration);
    metrics.addMetric('TestsCompleted', 'Count', 1);
    metrics.addMetric('IssuesFound', 'Count', result.issues.length);
    metrics.addDimension('UrlDomain', new URL(event.url).hostname);
    
    metrics.publishStoredMetrics();
    return result;
  } catch (error) {
    metrics.addMetric('TestsFailed', 'Count', 1);
    metrics.publishStoredMetrics();
    throw error;
  }
};
```

#### Key Metrics to Monitor

**Lambda Metrics:**
- `Invocations`: Number of test requests
- `Duration`: Execution time (target: < 2 minutes)
- `Errors`: Failed tests
- `Throttles`: Concurrent execution limits
- `ConcurrentExecutions`: Active tests

**Application Metrics:**
- `TestDuration`: Time to complete navigation test
- `TestsCompleted`: Successful tests
- `TestsFailed`: Failed tests
- `IssuesFound`: Average issues per test
- `FocusTrapsDetected`: Number of focus traps found

**S3 Metrics:**
- `NumberOfObjects`: Stored test results
- `BucketSizeBytes`: Storage usage
- `AllRequests`: GET/PUT requests

#### CloudWatch Dashboards

**Dashboard 1: Test Performance**
- Test duration over time
- Success/failure rate
- Issues found per test
- Average test time by domain

**Dashboard 2: Cost Monitoring**
- Lambda invocations
- Lambda duration (GB-seconds)
- S3 storage size
- API Gateway requests

**Dashboard 3: Error Tracking**
- Error rate by function
- Error types breakdown
- Failed URLs
- Retry attempts

#### Alarms

```yaml
Alarms:
  - HighErrorRate:
      Metric: Errors / Invocations
      Threshold: > 5%
      Action: SNS notification
    
  - LongExecutionTime:
      Metric: Duration
      Threshold: > 8 minutes
      Action: SNS notification
    
  - HighCost:
      Metric: Lambda GB-seconds
      Threshold: > 100K per day
      Action: SNS notification
```

---

## 5.2 Security

### IAM Least-Privilege Design

#### Lambda Execution Role

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:*:*:log-group:/aws/lambda/navigation-tester-*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject"
      ],
      "Resource": [
        "arn:aws:s3:::navigation-tester-data-*/*",
        "arn:aws:s3:::navigation-tester-reports-*/*"
      ],
      "Condition": {
        "StringEquals": {
          "s3:x-amz-server-side-encryption": "AES256"
        }
      }
    },
    {
      "Effect": "Allow",
      "Action": [
        "xray:PutTraceSegments",
        "xray:PutTelemetryRecords"
      ],
      "Resource": "*"
    }
  ]
}
```

**Key Principles:**
- ✅ Only permissions needed for function execution
- ✅ Resource-level restrictions (specific buckets)
- ✅ Condition keys for encryption enforcement
- ✅ No wildcard permissions on sensitive resources

#### API Gateway Resource Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": "*",
      "Action": "execute-api:Invoke",
      "Resource": "arn:aws:execute-api:*:*:*/POST/api/test/url"
    },
    {
      "Effect": "Deny",
      "Principal": "*",
      "Action": "execute-api:Invoke",
      "Resource": "arn:aws:execute-api:*:*:*/POST/api/test/url",
      "Condition": {
        "IpAddress": {
          "aws:SourceIp": ["0.0.0.0/0"]
        },
        "StringNotEquals": {
          "aws:Referer": "https://navigation-tester.example.com"
        }
      }
    }
  ]
}
```

### Securing Event Sources

#### API Gateway Request Validation

```typescript
// API Gateway request schema
{
  "type": "object",
  "properties": {
    "url": {
      "type": "string",
      "format": "uri",
      "pattern": "^https?://",
      "maxLength": 2048
    }
  },
  "required": ["url"],
  "additionalProperties": false
}
```

#### Input Sanitization

```typescript
import { z } from 'zod';

const urlSchema = z.string()
  .url()
  .max(2048)
  .refine((url) => {
    try {
      const parsed = new URL(url);
      // Only allow http/https
      return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
      return false;
    }
  }, 'Invalid URL format');

export const handler = async (event) => {
  // Validate and sanitize input
  const validated = urlSchema.parse(event.body.url);
  
  // Additional checks
  if (isPrivateIP(validated)) {
    throw new Error('Private IP addresses not allowed');
  }
  
  if (isLocalhost(validated)) {
    throw new Error('Localhost URLs not allowed');
  }
  
  return await testNavigation(validated);
};
```

### Preventing Event Injection Attacks

#### URL Validation

```typescript
// Prevent SSRF attacks
function validateUrl(url: string): boolean {
  const parsed = new URL(url);
  
  // Block private IPs
  const privateIPs = [
    /^10\./,
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
    /^192\.168\./,
    /^127\./,
    /^localhost$/,
  ];
  
  const hostname = parsed.hostname;
  if (privateIPs.some(regex => regex.test(hostname))) {
    return false;
  }
  
  // Block file:// and other dangerous protocols
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return false;
  }
  
  return true;
}
```

#### Rate Limiting

```typescript
// API Gateway throttling
{
  "throttle": {
    "burstLimit": 100,
    "rateLimit": 50
  },
  "quota": {
    "limit": 10000,
    "period": "MONTH"
  }
}
```

### Secrets Management

#### AWS Secrets Manager

```typescript
import { SecretsManager } from 'aws-sdk';

const secretsManager = new SecretsManager();

// Retrieve secrets
async function getSecret(secretName: string) {
  const secret = await secretsManager
    .getSecretValue({ SecretId: secretName })
    .promise();
  
  return JSON.parse(secret.SecretString);
}

// Usage
export const handler = async (event) => {
  // Get API keys or credentials
  const secrets = await getSecret('navigation-tester/secrets');
  
  // Use secrets securely
  const apiKey = secrets.externalApiKey;
  
  // Never log secrets
  logger.info('Using external API', { hasApiKey: !!apiKey });
};
```

#### Environment Variables (Non-Sensitive)

```typescript
// Lambda environment variables
{
  "ENVIRONMENT": "production",
  "LOG_LEVEL": "INFO",
  "S3_BUCKET_DATA": "navigation-tester-data-prod",
  "S3_BUCKET_REPORTS": "navigation-tester-reports-prod",
  "RETENTION_DAYS": "7"
}
```

**Best Practices:**
- ✅ Use Secrets Manager for sensitive data
- ✅ Use environment variables for non-sensitive config
- ✅ Rotate secrets regularly
- ✅ Never commit secrets to code
- ✅ Use IAM policies to restrict secret access

---

## 5.3 FinOps and Cost Optimization

### Sub-Second Billing Models

#### Lambda Billing Optimization

**Current Billing:**
- **Compute**: $0.0000166667 per GB-second
- **Requests**: $0.20 per 1M requests
- **Billed in 1ms increments** (after first 100ms)

**Optimization Strategies:**

```typescript
// 1. Right-size memory allocation
// Test different memory sizes to find optimal
const memorySizes = [1024, 1536, 2048, 2560, 3008];
// Measure: execution time vs cost
// Choose: lowest cost with acceptable performance

// 2. Reduce execution time
export const handler = async (event) => {
  const startTime = Date.now();
  
  // Optimize Playwright settings
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    // Reduce memory usage
    ignoreHTTPSErrors: true,
  });
  
  // Set timeouts appropriately
  await page.setDefaultTimeout(5000); // 5 seconds instead of 30
  
  // Early exit on errors
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' }); // Faster than 'networkidle'
  } catch (error) {
    // Fail fast instead of waiting
    throw error;
  }
  
  const duration = Date.now() - startTime;
  logger.info('Execution time', { duration });
};
```

**Cost Calculation Example:**
```
Memory: 2048 MB
Duration: 45 seconds
Requests: 1000/month

Compute Cost:
  2048 MB × 45 seconds × 1000 requests = 92,160,000 MB-seconds
  92,160 GB-seconds × $0.0000166667 = $1.54/month

Request Cost:
  1000 requests × $0.20 / 1,000,000 = $0.0002/month

Total: ~$1.54/month
```

### Cost-Aware Architectural Patterns

#### 1. Async Processing (If Needed)

```typescript
// For long-running tests, use SQS instead of synchronous
// Reduces API Gateway timeout issues
export const handler = async (event) => {
  // Queue test job
  await sqs.sendMessage({
    QueueUrl: process.env.TEST_QUEUE_URL,
    MessageBody: JSON.stringify({ url: event.url }),
  }).promise();
  
  // Return immediately
  return {
    statusCode: 202,
    body: JSON.stringify({ message: 'Test queued' }),
  };
};
```

#### 2. Caching Strategy

```typescript
// Cache test results to avoid re-testing same URLs
import { DynamoDB } from 'aws-sdk';

const dynamodb = new DynamoDB.DocumentClient();

export const handler = async (event) => {
  const url = event.url;
  const cacheKey = `test:${url}`;
  
  // Check cache (S3 or DynamoDB)
  const cached = await getFromCache(cacheKey);
  if (cached && isRecent(cached.timestamp, 24 * 60 * 60 * 1000)) {
    logger.info('Returning cached result');
    return cached.result;
  }
  
  // Run test
  const result = await testNavigation(url);
  
  // Cache result
  await saveToCache(cacheKey, result);
  
  return result;
};
```

#### 3. Batch Processing

```typescript
// Process multiple URLs in single Lambda invocation
export const handler = async (event) => {
  const urls = event.urls; // Array of URLs
  
  // Process in parallel (up to concurrency limit)
  const results = await Promise.all(
    urls.map(url => testNavigation(url))
  );
  
  return { results };
};
```

### Concurrency Tuning

#### Reserved Concurrency

```yaml
# Prevent cost overruns
Lambda:
  TestNavigation:
    ReservedConcurrentExecutions: 10
    # Limits to 10 concurrent tests
    # Prevents unexpected spikes
    
  ReportGenerator:
    ReservedConcurrentExecutions: 5
```

**Benefits:**
- ✅ Cost control (max 10 tests = max cost)
- ✅ Prevents resource exhaustion
- ✅ Predictable performance

#### Provisioned Concurrency (If Needed)

```yaml
# For consistent low latency
Lambda:
  TestNavigation:
    ProvisionedConcurrentExecutions: 2
    # Always keep 2 instances warm
    # Reduces cold start latency
    # Cost: $0.0000041667 per GB-second
```

**Use When:**
- Consistent low latency required
- Predictable traffic patterns
- Cost of cold starts > provisioned cost

### Avoiding Unnecessary Invocations

#### 1. Input Validation at API Gateway

```typescript
// Reject invalid requests before Lambda
// Saves Lambda invocation cost
{
  "requestValidator": {
    "validateRequestBody": true,
    "validateRequestParameters": true
  }
}
```

#### 2. Idempotency

```typescript
// Prevent duplicate processing
import { createHash } from 'crypto';

export const handler = async (event) => {
  const idempotencyKey = createHash('sha256')
    .update(JSON.stringify(event))
    .digest('hex');
  
  // Check if already processed
  const existing = await checkIdempotency(idempotencyKey);
  if (existing) {
    return existing.result;
  }
  
  // Process and store
  const result = await testNavigation(event.url);
  await storeIdempotency(idempotencyKey, result);
  
  return result;
};
```

#### 3. Smart Retries

```typescript
// Don't retry on client errors (4xx)
// Only retry on server errors (5xx)
const retryConfig = {
  retries: 3,
  retryCondition: (error) => {
    return error.statusCode >= 500; // Only retry server errors
  },
};
```

---

## 5.4 Architectural Patterns

### Event-Driven Microservices

#### Current Architecture

```
User Request
    │
    ▼
API Gateway (Event Source)
    │
    ▼
Lambda Function (Microservice)
    │
    ├─→ Test Navigation Service
    ├─→ Report Generation Service
    └─→ Storage Service (S3)
```

#### Event Bus Pattern (Future Enhancement)

```typescript
// Event-driven architecture with EventBridge
import { EventBridge } from 'aws-sdk';

const eventbridge = new EventBridge();

// Publish event
await eventbridge.putEvents({
  Entries: [{
    Source: 'navigation-tester',
    DetailType: 'TestCompleted',
    Detail: JSON.stringify({
      testId: result.testId,
      url: result.url,
      status: 'completed',
    }),
  }],
}).promise();

// Other services subscribe to events
// - Notification service
// - Analytics service
// - Report generation service
```

### Serverless API Backend

#### RESTful API Design

```
GET  /api/health              → Health check
POST /api/test/url           → Test navigation
POST /api/report/pdf         → Generate PDF report
POST /api/report/html        → Generate HTML report
POST /api/report/json        → Generate JSON report
GET  /api/results/{testId}    → Get test results
```

#### API Gateway Integration

```yaml
API:
  Type: AWS::ApiGatewayV2::Api
  Properties:
    Name: navigation-tester-api
    ProtocolType: HTTP
    CorsConfiguration:
      AllowOrigins: ["https://navigation-tester.example.com"]
      AllowMethods: ["GET", "POST", "OPTIONS"]
      AllowHeaders: ["Content-Type", "Authorization"]
      MaxAge: 300
```

### Data Processing Pipeline

#### Current Pipeline

```
Input (URL)
    │
    ▼
Validation
    │
    ▼
Navigation Testing (Playwright)
    │
    ▼
Detection Engine
    │
    ▼
Scoring Engine
    │
    ▼
Storage (S3)
    │
    ▼
Response
```

#### Future: Parallel Processing

```typescript
// Process multiple checks in parallel
export const handler = async (event) => {
  const url = event.url;
  
  // Run checks in parallel
  const [focusTraps, skippedElements, indicators, skipLinks] = await Promise.all([
    detectFocusTraps(url),
    detectSkippedElements(url),
    detectInvisibleIndicators(url),
    detectMissingSkipLinks(url),
  ]);
  
  // Combine results
  return {
    focusTraps,
    skippedElements,
    indicators,
    skipLinks,
  };
};
```

### CQRS and Event Sourcing (Future)

#### Command Query Separation

```typescript
// Commands (write operations)
POST /api/test/url          → Create test
POST /api/report/pdf         → Generate report

// Queries (read operations)
GET  /api/results/{testId}   → Get test results
GET  /api/results?url=...    → Query by URL
```

#### Event Sourcing (Optional)

```typescript
// Store events instead of current state
const events = [
  { type: 'TestStarted', testId: '123', url: '...', timestamp: '...' },
  { type: 'ElementFocused', elementId: 'btn-1', sequence: 1 },
  { type: 'FocusTrapDetected', trapId: 'trap-1' },
  { type: 'TestCompleted', result: {...} },
];

// Replay events to reconstruct state
function replayEvents(events) {
  let state = { testId: null, elements: [], traps: [] };
  
  for (const event of events) {
    state = applyEvent(state, event);
  }
  
  return state;
}
```

---

## 5.5 Case Studies

### Case Study 1: E-Commerce Checkout Workflow

**Scenario:** Test keyboard navigation on e-commerce checkout pages

**Implementation:**
```typescript
// Specialized test for checkout flows
export const testCheckoutFlow = async (url: string) => {
  const result = await testNavigation(url);
  
  // Additional checks for checkout
  const checkoutSpecific = {
    canReachCart: canReachElement('cart'),
    canReachCheckout: canReachElement('checkout'),
    canReachPayment: canReachElement('payment-form'),
    canCompleteOrder: canReachElement('submit-order'),
  };
  
  return {
    ...result,
    checkoutSpecific,
  };
};
```

**Key Metrics:**
- Checkout completion rate via keyboard
- Focus traps in payment forms
- Skipped form fields

### Case Study 2: IoT Ingestion Pipeline (Not Applicable)

**Note:** This pattern doesn't apply to navigation testing, but could be used for:
- Batch processing multiple URLs
- Scheduled testing of websites
- Testing results aggregation

### Case Study 3: Real-Time Analytics

**Implementation:**
```typescript
// Stream test results to analytics
import { Kinesis } from 'aws-sdk';

const kinesis = new Kinesis();

export const handler = async (event) => {
  const result = await testNavigation(event.url);
  
  // Stream to Kinesis for real-time analytics
  await kinesis.putRecord({
    StreamName: 'navigation-test-results',
    PartitionKey: result.url,
    Data: JSON.stringify(result),
  }).promise();
  
  return result;
};
```

**Analytics Dashboard:**
- Real-time test results
- Trends over time
- Most common issues
- Website accessibility scores

### Case Study 4: Chatbot Backends (Not Applicable)

**Note:** Navigation tester doesn't use chatbots, but could integrate:
- Slack bot to trigger tests
- Discord bot for test notifications
- Chat interface for test requests

---

## 5.6 Challenges & Future Trends

### Vendor Lock-In

#### Current Lock-In Points

**AWS-Specific:**
- Lambda runtime
- API Gateway
- S3 storage
- CloudWatch logging

**Mitigation Strategies:**

```typescript
// 1. Abstract AWS services
interface StorageService {
  save(key: string, data: any): Promise<void>;
  get(key: string): Promise<any>;
}

class S3Storage implements StorageService {
  // AWS S3 implementation
}

class GCSStorage implements StorageService {
  // Google Cloud Storage implementation
}

// 2. Use standard protocols
// - HTTP/REST APIs
// - JSON data format
// - OpenTelemetry for tracing

// 3. Container-based deployment option
// Package as Docker container
// Deploy to ECS, EKS, or other platforms
```

### Tooling Maturity and Ecosystem Fragmentation

#### Current Challenges

**Issues:**
- Limited Playwright support in Lambda
- Cold start latency
- Debugging distributed systems
- Local testing complexity

**Solutions:**

```typescript
// 1. Local testing with SAM
// sam local start-api
// Test Lambda functions locally

// 2. Use Serverless Framework
// serverless offline
// Emulate AWS services locally

// 3. Docker-based local development
docker-compose up
// Run full stack locally
```

#### Tooling Recommendations

**Development:**
- **SAM CLI**: Local testing and deployment
- **Serverless Framework**: Multi-cloud deployment
- **Terraform**: Infrastructure as code
- **AWS CDK**: TypeScript infrastructure

**Monitoring:**
- **Datadog**: Alternative to CloudWatch
- **New Relic**: APM and monitoring
- **Sentry**: Error tracking

### Serverless at the Edge

#### Lambda@Edge (Future Enhancement)

```typescript
// Deploy test logic closer to users
// Lambda@Edge for faster response times

export const handler = async (event) => {
  const request = event.Records[0].cf.request;
  
  // Test navigation at edge location
  // Faster for users in different regions
  
  return {
    status: '200',
    body: JSON.stringify({ result: 'tested' }),
  };
};
```

**Use Cases:**
- Regional test execution
- Reduced latency
- Edge caching of results

#### Cloudflare Workers (Alternative)

```typescript
// Cloudflare Workers alternative
export default {
  async fetch(request) {
    const url = await request.json();
    const result = await testNavigation(url);
    return new Response(JSON.stringify(result));
  },
};
```

**Benefits:**
- Global edge network
- Lower latency
- Competitive pricing

### AI-Driven Automation and Orchestration

#### Future: AI-Powered Test Generation

```typescript
// AI generates test scenarios
import { Bedrock } from 'aws-sdk';

const bedrock = new Bedrock();

export const generateTestScenarios = async (url: string) => {
  const prompt = `Generate keyboard navigation test scenarios for ${url}`;
  
  const response = await bedrock.invokeModel({
    modelId: 'anthropic.claude-v2',
    body: JSON.stringify({ prompt }),
  }).promise();
  
  return JSON.parse(response.body);
};
```

#### AI-Powered Issue Detection

```typescript
// AI analyzes test results
export const analyzeWithAI = async (testResult: any) => {
  // Use AI to:
  // - Identify patterns in failures
  // - Suggest fixes
  // - Prioritize issues
  // - Generate improvement recommendations
};
```

### Serverless Containers and Hybrid Models

#### ECS Fargate (If Lambda Limits Hit)

```yaml
# Fallback to containers if needed
ECS:
  TaskDefinition:
    Cpu: 2048
    Memory: 4096
    Container:
      Image: navigation-tester:latest
      Command: ["node", "worker.js"]
```

**When to Use:**
- Lambda timeout limits (15 minutes)
- Large memory requirements (>10GB)
- Long-running tests
- Complex dependencies

#### Hybrid Approach

```
Short Tests (< 2 min)  → Lambda
Long Tests (> 2 min)   → ECS Fargate
Batch Processing      → ECS Fargate
Real-time Tests        → Lambda
```

---

## Summary

### Current Stack

**Observability:**
- ✅ CloudWatch Logs (7-day retention)
- ✅ CloudWatch Metrics
- ✅ X-Ray tracing (optional)
- ✅ Structured logging

**Security:**
- ✅ IAM least-privilege
- ✅ Input validation
- ✅ Secrets Manager
- ✅ Encryption at rest

**FinOps:**
- ✅ Cost-optimized architecture
- ✅ Right-sized Lambda memory
- ✅ Short retention periods
- ✅ Free tier utilization

**Patterns:**
- ✅ Event-driven microservices
- ✅ Serverless API backend
- ✅ Data processing pipeline

### Future Enhancements

- 🔄 EventBridge for event-driven architecture
- 🔄 Caching layer for repeated tests
- 🔄 Lambda@Edge for global distribution
- 🔄 AI-powered analysis
- 🔄 Container fallback for long tests

