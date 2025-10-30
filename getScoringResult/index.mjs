// index.mjs
import AWS from 'aws-sdk';
const dynamo = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = 'ScoringResults_New'; // ← 新テーブル名に変更

export const handler = async (event) => {
  console.log('event全体:', JSON.stringify(event, null, 2));

  const method = event.requestContext?.http?.method;
  const path = event.requestContext?.http?.path;

  if (method === 'GET' && path === '/getScoringResult') {
    try {
      const sessionId = event.queryStringParameters?.sessionId;
      if (!sessionId) {
        return {
          statusCode: 400,
          headers: { 'Access-Control-Allow-Origin': '*' },
          body: JSON.stringify({ error: 'sessionIdは必須です' }),
        };
      }

      // ★ GSI を使って sessionId の最新1件を取得
      const result = await dynamo.query({
        TableName: TABLE_NAME,
        IndexName: 'sessionId-timestamp-index',                 // ← 重要
        KeyConditionExpression: 'sessionId = :sid',
        ExpressionAttributeValues: { ':sid': sessionId },
        ScanIndexForward: false,                      // 新しい順（timestamp 降順）
        Limit: 1,                                     // 最新1件
      }).promise();

      const item = result.Items?.[0] ?? null;

      return {
        statusCode: 200,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify(item ?? { message: 'まだ結果はありません' }),
      };
    } catch (err) {
      console.error('DynamoDBクエリエラー:', err);
      return {
        statusCode: 500,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: 'DynamoDB取得失敗', detail: err.message }),
      };
    }
  }

  return {
    statusCode: 404,
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify({ message: 'Not Found' }),
  };
};
