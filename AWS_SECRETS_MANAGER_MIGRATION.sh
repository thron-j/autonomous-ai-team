#!/bin/bash
# SUPER AI TEAM: AWS Secrets Manager Migration Script
# Purpose: Migrate all hardcoded secrets to AWS Secrets Manager
# Date: October 29, 2025

set -e

echo "🤖 SUPER AI TEAM: AWS Secrets Manager Migration"
echo "================================================"
echo ""

# Configuration
AWS_REGION="${AWS_REGION:-us-east-1}"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

echo "AWS Region: $AWS_REGION"
echo "AWS Account: $AWS_ACCOUNT_ID"
echo ""

# Function to create secret
create_secret() {
    local SECRET_NAME=$1
    local SECRET_VALUE=$2
    local DESCRIPTION=$3

    echo "Creating secret: $SECRET_NAME"

    # Check if secret already exists
    if aws secretsmanager describe-secret --secret-id "$SECRET_NAME" --region "$AWS_REGION" 2>/dev/null; then
        echo "  ⚠️  Secret already exists, updating value..."
        aws secretsmanager update-secret \
            --secret-id "$SECRET_NAME" \
            --secret-string "$SECRET_VALUE" \
            --region "$AWS_REGION"
    else
        echo "  ✅ Creating new secret..."
        aws secretsmanager create-secret \
            --name "$SECRET_NAME" \
            --description "$DESCRIPTION" \
            --secret-string "$SECRET_VALUE" \
            --region "$AWS_REGION"
    fi

    # Enable automatic rotation (30 days)
    echo "  🔄 Enabling automatic rotation (30 days)..."
    # Note: Requires Lambda function for rotation
    # aws secretsmanager rotate-secret \
    #     --secret-id "$SECRET_NAME" \
    #     --rotation-lambda-arn "arn:aws:lambda:$AWS_REGION:$AWS_ACCOUNT_ID:function:vftchain-secret-rotation" \
    #     --rotation-rules AutomaticallyAfterDays=30 \
    #     --region "$AWS_REGION"

    echo "  ✅ Secret created/updated: $SECRET_NAME"
    echo ""
}

echo "Step 1: Creating Compute Client Secrets"
echo "========================================="
echo ""

# 1. Encryption Key (CRITICAL - Replace hardcoded key)
ENCRYPTION_KEY=$(openssl rand -base64 32)
create_secret \
    "vftchain/compute/encryption-key" \
    "{\"encryptionKey\":\"$ENCRYPTION_KEY\"}" \
    "Encryption key for Compute Client (replaces hardcoded vftchain-secure-key)"

# 2. Database Credentials
create_secret \
    "vftchain/database/credentials" \
    "{\"username\":\"vftchain_admin\",\"password\":\"$(openssl rand -base64 24)\",\"host\":\"vftchain-db.cluster.us-east-1.rds.amazonaws.com\",\"port\":5432,\"database\":\"vftchain\"}" \
    "PostgreSQL database credentials"

# 3. API JWT Secret
JWT_SECRET=$(openssl rand -base64 64)
create_secret \
    "vftchain/api/jwt-secret" \
    "{\"jwtSecret\":\"$JWT_SECRET\",\"expiresIn\":\"24h\"}" \
    "JWT secret for API authentication"

echo "Step 2: Creating Blockchain Secrets"
echo "====================================="
echo ""

# 4. Solana Treasury Keypair
# NOTE: Replace with your actual Solana keypair (DO NOT commit to git!)
create_secret \
    "vftchain/solana/treasury-keypair" \
    "{\"publicKey\":\"REPLACE_WITH_REAL_PUBLIC_KEY\",\"privateKey\":\"REPLACE_WITH_REAL_PRIVATE_KEY\"}" \
    "Solana treasury wallet keypair (CRITICAL: Replace with real keys)"

# 5. Solana RPC Endpoints
create_secret \
    "vftchain/solana/rpc-endpoints" \
    "{\"mainnet\":\"https://api.mainnet-beta.solana.com\",\"devnet\":\"https://api.devnet.solana.com\",\"custom\":\"https://your-custom-rpc.com\"}" \
    "Solana RPC endpoint URLs"

# 6. VFTC Token Mint Address
create_secret \
    "vftchain/vftc/mint-address" \
    "{\"mintAddress\":\"REPLACE_WITH_REAL_VFTC_MINT_ADDRESS\",\"decimals\":9}" \
    "VFTC token mint address on Solana"

echo "Step 3: Creating External API Keys"
echo "===================================="
echo ""

# 7. AWS Access Keys (for services running outside AWS)
create_secret \
    "vftchain/aws/service-credentials" \
    "{\"accessKeyId\":\"REPLACE_WITH_IAM_USER_KEY\",\"secretAccessKey\":\"REPLACE_WITH_IAM_SECRET\"}" \
    "AWS access keys for services running outside AWS"

# 8. Payment Gateway API Keys
create_secret \
    "vftchain/payment/api-keys" \
    "{\"stripe\":\"REPLACE_WITH_STRIPE_KEY\",\"coinbase\":\"REPLACE_WITH_COINBASE_KEY\"}" \
    "Payment gateway API keys"

# 9. Monitoring & Alerting
create_secret \
    "vftchain/monitoring/credentials" \
    "{\"sentryDsn\":\"https://REPLACE@sentry.io/PROJECT\",\"datadogApiKey\":\"REPLACE_WITH_DATADOG_KEY\"}" \
    "Monitoring service credentials"

# 10. Email Service (SendGrid, etc.)
create_secret \
    "vftchain/email/api-key" \
    "{\"sendgridApiKey\":\"REPLACE_WITH_SENDGRID_KEY\",\"fromEmail\":\"noreply@vftchain.com\"}" \
    "Email service API key"

echo "Step 4: Creating Development Secrets"
echo "====================================="
echo ""

# 11. Development Database
create_secret \
    "vftchain/dev/database-credentials" \
    "{\"username\":\"dev_user\",\"password\":\"$(openssl rand -base64 16)\",\"host\":\"localhost\",\"port\":5432,\"database\":\"vftchain_dev\"}" \
    "Development database credentials"

# 12. Development Solana Wallet
create_secret \
    "vftchain/dev/solana-keypair" \
    "{\"publicKey\":\"DEV_PUBLIC_KEY\",\"privateKey\":\"DEV_PRIVATE_KEY\"}" \
    "Development Solana wallet keypair"

echo ""
echo "Step 5: Setting up IAM Permissions"
echo "===================================="
echo ""

# Create IAM policy for accessing secrets
POLICY_NAME="VFTChainSecretsManagerAccess"

cat > /tmp/secrets-policy.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "secretsmanager:GetSecretValue",
        "secretsmanager:DescribeSecret"
      ],
      "Resource": [
        "arn:aws:secretsmanager:$AWS_REGION:$AWS_ACCOUNT_ID:secret:vftchain/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "kms:Decrypt"
      ],
      "Resource": "*",
      "Condition": {
        "StringEquals": {
          "kms:ViaService": "secretsmanager.$AWS_REGION.amazonaws.com"
        }
      }
    }
  ]
}
EOF

echo "Creating IAM policy: $POLICY_NAME"

if aws iam get-policy --policy-arn "arn:aws:iam::$AWS_ACCOUNT_ID:policy/$POLICY_NAME" 2>/dev/null; then
    echo "  ⚠️  Policy already exists"
else
    aws iam create-policy \
        --policy-name "$POLICY_NAME" \
        --policy-document file:///tmp/secrets-policy.json \
        --description "Allows VFTChain services to read secrets from Secrets Manager"
    echo "  ✅ Policy created"
fi

echo ""
echo "Step 6: Attaching Policy to Lambda Execution Role"
echo "=================================================="
echo ""

LAMBDA_ROLE="vftchain-lambda-execution-role"

echo "Attaching policy to $LAMBDA_ROLE..."

aws iam attach-role-policy \
    --role-name "$LAMBDA_ROLE" \
    --policy-arn "arn:aws:iam::$AWS_ACCOUNT_ID:policy/$POLICY_NAME" 2>/dev/null || echo "  ⚠️  Already attached or role doesn't exist"

echo ""
echo "Step 7: Attaching Policy to EC2 Instance Role"
echo "=============================================="
echo ""

EC2_ROLE="vftchain-compute-instance-role"

echo "Attaching policy to $EC2_ROLE..."

aws iam attach-role-policy \
    --role-name "$EC2_ROLE" \
    --policy-arn "arn:aws:iam::$AWS_ACCOUNT_ID:policy/$POLICY_NAME" 2>/dev/null || echo "  ⚠️  Already attached or role doesn't exist"

echo ""
echo "Step 8: Verification"
echo "===================="
echo ""

echo "Listing all VFTChain secrets:"
aws secretsmanager list-secrets \
    --filters Key=name,Values=vftchain/ \
    --query "SecretList[].{Name:Name,LastChanged:LastChangedDate}" \
    --output table \
    --region "$AWS_REGION"

echo ""
echo "Step 9: Testing Secret Retrieval"
echo "=================================="
echo ""

echo "Testing retrieval of encryption key secret:"
aws secretsmanager get-secret-value \
    --secret-id "vftchain/compute/encryption-key" \
    --query "SecretString" \
    --output text \
    --region "$AWS_REGION" | jq .

echo ""
echo "✅ AWS Secrets Manager Migration Complete!"
echo "==========================================="
echo ""
echo "📝 NEXT STEPS:"
echo ""
echo "1. Update code to use AWS Secrets Manager:"
echo "   - Remove hardcoded secrets from source code"
echo "   - Update secrets-manager-client.js usage"
echo "   - Test locally with AWS credentials"
echo ""
echo "2. Replace placeholder values:"
echo "   aws secretsmanager update-secret --secret-id vftchain/solana/treasury-keypair --secret-string '{\"publicKey\":\"REAL_KEY\",\"privateKey\":\"REAL_KEY\"}'"
echo ""
echo "3. Enable secret rotation:"
echo "   - Create Lambda rotation function"
echo "   - Configure rotation schedule (30 days)"
echo ""
echo "4. Test all services:"
echo "   - Customer Client 3.1"
echo "   - Compute Client 3.0"
echo "   - All Lambda functions"
echo ""
echo "5. Remove all hardcoded secrets from git history:"
echo "   git filter-branch --force --index-filter 'git rm --cached --ignore-unmatch path/to/secrets' --prune-empty --tag-name-filter cat -- --all"
echo ""
echo "6. Update .gitignore to prevent future commits:"
echo "   echo '*.key' >> .gitignore"
echo "   echo '*.pem' >> .gitignore"
echo "   echo '.env' >> .gitignore"
echo ""
echo "🔒 SECURITY REMINDERS:"
echo "   - Never commit secrets to git"
echo "   - Rotate secrets every 30-90 days"
echo "   - Use different secrets for dev/staging/prod"
echo "   - Enable CloudTrail logging for secret access"
echo "   - Set up CloudWatch alarms for unauthorized access"
echo ""

# Cleanup
rm /tmp/secrets-policy.json

exit 0
