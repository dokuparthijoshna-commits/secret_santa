import { defineBackend } from '@aws-amplify/backend';
import { RemovalPolicy } from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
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
