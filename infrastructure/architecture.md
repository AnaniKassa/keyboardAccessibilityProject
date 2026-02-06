# AWS Infrastructure Architecture

## Simple Architecture Overview

```
                    ┌──────────────┐
                    │   Users      │
                    └──────┬───────┘
                           │
                           ▼
              ┌──────────────────────┐
              │  S3 (Frontend)        │
              │  - Static Website    │
              │  - React App         │
              └──────────┬───────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │  API Gateway         │
              │  REST API            │
              └──────────┬───────────┘
                         │
            ┌────────────┴────────────┐
            │                         │
            ▼                         ▼
    ┌──────────────────┐    ┌──────────────────┐
    │ Lambda: Test     │    │ Lambda: Report   │
    │ Navigation       │    │ Generator        │
    │                  │    │                   │
    │ - Playwright     │    │ - PDF/HTML/JSON   │
    │ - Detection      │    │                   │
    │ Memory: 2048 MB  │    │ Memory: 512 MB    │
    └────────┬─────────┘    └────────┬──────────┘
             │                      │
             └──────────┬───────────┘
                        │
            ┌────────────┴────────────┐
            │                         │
            ▼                         ▼
    ┌──────────────┐        ┌──────────────────┐
    │  S3 (Data)   │        │  S3 (Reports)    │
    │  - Test JSON │        │  - PDF/HTML/JSON │
    │  - TTL: 7d   │        │  - TTL: 7d       │
    └──────────────┘        └──────────────────┘
```

## Component Details (Cost-Optimized)

### Frontend (S3 Static Website - No CloudFront)
- **S3**: Static website hosting
- **Free Tier**: 5GB storage, 20K GET requests/month
- **Cost**: $0-2/month

### API Gateway
- REST API endpoints
- **Free Tier**: 1M requests/month
- **Cost**: $0 for first 1M requests

### Lambda Functions (Reduced Memory)

**Test Navigation**
- Runtime: Node.js 20.x
- Memory: **2048 MB** (optimized)
- Timeout: **10 minutes**
- **Free Tier**: 1M requests, 400K GB-seconds/month

**Report Generator**
- Runtime: Node.js 20.x
- Memory: **512 MB** (optimized)
- Timeout: **3 minutes**
- **Free Tier**: 1M requests, 400K GB-seconds/month

### S3 Storage (Replaces DynamoDB)
- **Test Results**: JSON files in S3 (instead of DynamoDB)
- **Reports**: PDF/HTML/JSON files
- **Lifecycle**: Auto-delete after **7 days** (reduced from 30)
- **Free Tier**: 5GB storage, 20K GET requests
- **Cost**: $0-3/month

### CloudWatch
- Log retention: **7 days** (reduced from 30)
- **Free Tier**: 5GB ingestion, 5GB storage
- **Cost**: $0-2/month

## Estimated Monthly Costs

**Low Usage (1K tests/month):**
- S3: $0 (free tier)
- API Gateway: $0 (free tier)
- Lambda: $0-2 (free tier)
- CloudWatch: $0 (free tier)
- **Total: $0-5/month** ✅

**Medium Usage (10K tests/month):**
- S3: $1-2
- API Gateway: $0 (free tier)
- Lambda: $5-10
- CloudWatch: $1-2
- **Total: $7-15/month** ✅

**High Usage (100K tests/month):**
- S3: $5-10
- API Gateway: $0-5
- Lambda: $20-40
- CloudWatch: $3-5
- **Total: $28-60/month** ✅

**Cost Savings:**
- Removed CloudFront: **-$10-30/month**
- Removed DynamoDB: **-$5-15/month**
- Reduced Lambda memory: **-$10-20/month**
- **Total savings: ~$25-65/month**

