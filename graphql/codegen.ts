const graphqlOrmfyClientConfig = {
  endpoint: "https://hasura-bianzhi-campus-1.weweknow.com/v1/graphql",
  headers: {
    "x-hasura-admin-secret": "admin_secret",
  },
};
const endpoint = graphqlOrmfyClientConfig.endpoint;
const headers = graphqlOrmfyClientConfig.headers || {};
export default {
  schema: [
    {
      [endpoint]: {
        headers,
      },
    },
  ],
  documents: [],
  generates: {
    './graphql/schema.graphql': {
      plugins: ['schema-ast'],
    },
    // 如需生成 types:
    './src/types/graphql.ts': {
      plugins: ['typescript'],
    },
  },
};
