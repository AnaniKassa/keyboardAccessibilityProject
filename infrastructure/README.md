# AWS Infrastructure Architecture

## Overview

Simple serverless architecture for the Keyboard Navigation Tester.

## Architecture Diagram (Cost-Optimized)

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
    │ Lambda: Test     │    │ Lambda: Report    │
    │ Navigation       │    │ Generator         │
    │                  │    │                   │
    │ - Playwright     │    │ - PDF/HTML/JSON   │
    │ - Detection      │    │                   │
    │ Memory: 2048 MB │    │ Memory: 512 MB    │
    └────────┬─────────┘    └────────┬──────────┘
             │                      │
             └──────────┬───────────┘
                        │
            ┌────────────┴────────────┐
            │                         │
            ▼                         ▼
    ┌──────────────┐        ┌──────────────────┐
    │  S3 (Data)   │        │  S3 (Reports)      │
    │  - Test JSON │        │  - PDF/HTML/JSON   │
    │  - TTL: 7d   │        │  - TTL: 7d         │
    └──────────────┘        └──────────────────┘
```

## Components (Cost-Optimized)

### 1. Frontend (S3 Only - No CloudFront)
- **S3**: Static website hosting (free tier: 5GB storage, 20K GET requests)
- **Cost**: ~$0-2/month (within free tier for small traffic)

### 2. API Gateway
- REST API endpoints
- **Free Tier**: 1M requests/month free
- **Cost**: $0 for first 1M requests, then $3.50 per million

### 3. Lambda Functions (Reduced Memory)

**Test Navigation Lambda**
- Memory: **2048 MB** (reduced from 3008 MB)
- Timeout: 10 minutes (reduced from 15 min)
- **Free Tier**: 1M requests, 400K GB-seconds/month
- **Cost**: ~$0-10/month (mostly free tier)

**Report Generator Lambda**
- Memory: **512 MB** (reduced from 1024 MB)
- Timeout: 3 minutes (reduced from 5 min)
- **Cost**: ~$0-2/month (mostly free tier)

### 4. S3 Storage (Replaces DynamoDB)
- **Test Results**: Stored as JSON files in S3
- **Reports**: PDF/HTML/JSON files
- **Lifecycle**: Auto-delete after 7 days (reduced from 30)
- **Free Tier**: 5GB storage, 20K GET requests
- **Cost**: ~$0-3/month (within free tier)

### 5. CloudWatch
- Log retention: **7 days** (reduced from 30)
- **Free Tier**: 5GB ingestion, 5GB storage
- **Cost**: ~$0-2/month

## How It Works

1. User visits website → S3 serves React app directly
2. User enters URL and clicks "Test" → API Gateway → Test Lambda
3. Test Lambda runs Playwright → Tests keyboard navigation → Saves JSON to S3
4. User requests report → API Gateway → Report Lambda
5. Report Lambda generates report → Saves to S3 → Returns download link

## Security

- HTTPS via API Gateway (S3 website can use CloudFront later if needed)
- IAM roles with least privilege
- S3 buckets configured for website hosting

## Cost Breakdown (Optimized)

**Monthly Costs (Low Traffic - ~1000 tests/month):**
- **S3**: $0 (within 5GB free tier)
- **API Gateway**: $0 (within 1M free requests)
- **Lambda**: $0-2 (within free tier)
- **CloudWatch**: $0 (within free tier)
- **Total**: **$0-5/month** ✅

**Monthly Costs (Moderate Traffic - ~10K tests/month):**
- **S3**: $1-2 (storage + requests)
- **API Gateway**: $0 (still within free tier)
- **Lambda**: $5-10 (some usage beyond free tier)
- **CloudWatch**: $1-2
- **Total**: **$7-15/month** ✅

**Monthly Costs (High Traffic - ~100K tests/month):**
- **S3**: $5-10
- **API Gateway**: $0-5
- **Lambda**: $20-40
- **CloudWatch**: $3-5
- **Total**: **$28-60/month** ✅

**Savings vs Previous Architecture:**
- ❌ Removed CloudFront: **-$10-30/month**
- ❌ Removed DynamoDB: **-$5-15/month**
- ✅ Reduced Lambda memory: **-$10-20/month**
- ✅ Shorter retention: **-$2-5/month**
- **Total Savings: ~$27-70/month**

