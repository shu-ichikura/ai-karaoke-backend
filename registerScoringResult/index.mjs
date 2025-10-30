// index.mjs
import AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';

const dynamo = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = 'ScoringResults_New';

export const handler = async (event) => {
  try {
    const body = JSON.parse(event.body);
    const { sessionId, user, keyword, artist, music, targetWordText, keywordScore, comment } = body;

    console.log("受け取ったデータ:", body);
    const songId = uuidv4();
    const timestamp = new Date().toISOString();

    // DynamoDBに保存
    const item = {
      sessionId,
      songId,
      user,
      timestamp,
      keyword,
      artist,
      music,
      targetWordText,
      keywordScore,
      vocalScore: '',
      comment,
    };

    await dynamo.put({
      TableName: TABLE_NAME,
      Item: item,
    }).promise();

    // フロント用にレスポンスを返す
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*', // CORS対応
        'Access-Control-Allow-Headers': 'Content-Type',
      },
      body: JSON.stringify({ message: '採点結果をDynamoDBに保存しました', result: item }),
    };
  } catch (e) {
    console.error('DynamoDB書き込みエラー:', e);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'DynamoDBエラー：' + e.message }),
    };
  }
};
