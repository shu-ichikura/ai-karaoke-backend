// index.mjs
import AWS from 'aws-sdk';

const dynamo = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = 'ScoringResults_New';     // ← 新テーブル名
const SESSION_GSI = 'sessionId-timestamp-index';       // ← GSI (PK: sessionId, SK: timestamp)

export const handler = async (event) => {
  const method = event.httpMethod ?? event.requestContext?.http?.method;
  const path   = event.path ?? event.requestContext?.http?.path;
  const qs     = event.queryStringParameters || {};

  if (method === 'GET' && (path === '/getScoringHistory' || path?.endsWith('/getScoringHistory'))) {
    try {
      const sessionId = qs.sessionId;
      if (!sessionId) {
        return res(400, { error: 'sessionIdは必須です' });
      }

      // GSIでsessionId一致の履歴を新しい順に全取得（※1MB制限あり）
      const result = await dynamo.query({
        TableName: TABLE_NAME,
        IndexName: SESSION_GSI,
        KeyConditionExpression: 'sessionId = :sid',
        ExpressionAttributeValues: { ':sid': sessionId },
        ScanIndexForward: false, // timestamp降順（新しい→古い）
      }).promise();

      return res(200, result.Items ?? []);
    } catch (err) {
      console.error('DynamoDBクエリエラー:', err);
      return res(500, { error: 'DynamoDB取得失敗', detail: err.message });
    }
  }

  return res(404, { message: 'Not Found' });
};

function res(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
    body: JSON.stringify(body),
  };
}
