// index.mjs
import AWS from 'aws-sdk';

const dynamo = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = 'ScoringResults_New';

export const handler = async (event) => {
  try {
    console.log('受け取ったイベント:', event);

    const { songId, vocalScore } = JSON.parse(event.body || '{}');
    if (!songId || vocalScore === undefined) {
      return {
        statusCode: 400,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ message: 'songId, vocalScore を指定してください' }),
      };
    }

    // 1) PK(songId)で本表を Query（GSI不要）
    const queryResult = await dynamo.query({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'songId = :id',
      ExpressionAttributeValues: { ':id': songId },
      // 同じ songId が1件想定なら Limit:1 でもOK（保険でつけるならどうぞ）
      Limit: 1,
    }).promise();

    if (!queryResult.Items || queryResult.Items.length === 0) {
      return {
        statusCode: 404,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ message: '該当するレコードが見つかりません' }),
      };
    }

    const { timestamp } = queryResult.Items[0];

    // 2) 主キー（songId + timestamp）で更新
    const updateResult = await dynamo.update({
      TableName: TABLE_NAME,
      Key: { songId, timestamp },
      UpdateExpression: 'SET vocalScore = :score',
      ExpressionAttributeValues: { ':score': Number(vocalScore) },
      ConditionExpression: 'attribute_exists(songId) AND attribute_exists(#ts)', // 安全弁
      ExpressionAttributeNames: { '#ts': 'timestamp' }, // 予約語対策
      ReturnValues: 'UPDATED_NEW',
    }).promise();

    console.log('更新結果:', updateResult);

    return {
      statusCode: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ message: 'vocalScore 更新成功', updated: updateResult.Attributes }),
    };
  } catch (error) {
    console.error('エラー:', error);
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ message: '内部エラー', error: error.message }),
    };
  }
};
