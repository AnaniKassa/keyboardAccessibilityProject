output "frontend_url" {
  description = "S3 website endpoint URL"
  value       = aws_s3_bucket_website_configuration.frontend.website_endpoint
}

output "api_gateway_url" {
  description = "API Gateway endpoint URL"
  value       = aws_apigatewayv2_api.api.api_endpoint
}

output "s3_frontend_bucket" {
  description = "S3 bucket for frontend"
  value       = aws_s3_bucket.frontend.id
}

output "s3_reports_bucket" {
  description = "S3 bucket for reports"
  value       = aws_s3_bucket.reports.id
}

output "s3_data_bucket" {
  description = "S3 bucket for test data"
  value       = aws_s3_bucket.data.id
}


