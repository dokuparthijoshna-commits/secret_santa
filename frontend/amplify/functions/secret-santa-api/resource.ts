import { defineFunction } from '@aws-amplify/backend';

export const secretSantaApi = defineFunction({
  name: 'secret-santa-api',
  entry: './handler.ts',
  timeoutSeconds: 30,
  memoryMB: 512,
});
