import { a, defineData, type ClientSchema } from '@aws-amplify/backend';
import { secretSantaApi } from '../functions/secret-santa-api/resource';

const schema = a.schema({
  secretSantaQuery: a
    .query()
    .arguments({
      action: a.string().required(),
      input: a.json(),
    })
    .returns(a.json())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(secretSantaApi)),
  secretSantaMutation: a
    .mutation()
    .arguments({
      action: a.string().required(),
      input: a.json(),
    })
    .returns(a.json())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(secretSantaApi)),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
