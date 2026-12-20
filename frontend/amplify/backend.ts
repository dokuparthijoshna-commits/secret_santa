import { defineBackend } from '@aws-amplify/backend';
import { RemovalPolicy, Stack } from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { secretSantaApi } from './functions/secret-santa-api/resource';

const backend = defineBackend({
  auth,
  data,
  secretSantaApi,
});

const storageStack = backend.createStack('SecretSantaStorage');
const eventTable = new dynamodb.Table(storageStack, 'SecretSantaEvents', {
  partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
  sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
  billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
  removalPolicy: RemovalPolicy.RETAIN,
});

eventTable.grantReadWriteData(backend.secretSantaApi.resources.lambda);
backend.secretSantaApi.addEnvironment('EVENT_TABLE_NAME', eventTable.tableName);

// Optional least-privilege Amazon Bedrock model access for AI Gift Intelligence.
// Set BEDROCK_MODEL_ID in Amplify Hosting environment variables when model access is enabled.
const bedrockModelId = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-haiku-20240307-v1:0';
const region = Stack.of(storageStack).region;
backend.secretSantaApi.resources.lambda.addToRolePolicy(
  new iam.PolicyStatement({
    actions: ['bedrock:InvokeModel'],
    resources: [`arn:aws:bedrock:${region}::foundation-model/${bedrockModelId}`],
  })
);
if (process.env.BEDROCK_MODEL_ID) {
  backend.secretSantaApi.addEnvironment('BEDROCK_MODEL_ID', bedrockModelId);
}
