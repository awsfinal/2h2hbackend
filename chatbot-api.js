const express = require('express');
const BedrockService = require('./services/bedrockService');

const app = express();
app.use(express.json());

// 🤖 챗봇 API 엔드포인트
app.post('/api/chatbot', async (req, res) => {
  try {
    const { message, conversationHistory } = req.body;

    if (!message || message.trim() === '') {
      return res.status(400).json({
        success: false,
        error: '메시지를 입력해주세요.'
      });
    }

    console.log(`🤖 챗봇 요청: ${message}`);

    const bedrockService = new BedrockService();
    const result = await bedrockService.chatWithBot(message, conversationHistory || []);

    if (result.success) {
      console.log(`✅ 챗봇 응답 생성 완료`);
      res.json({
        success: true,
        response: result.response,
        timestamp: result.timestamp
      });
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    console.error('❌ 챗봇 API 오류:', error);
    res.status(500).json({
      success: false,
      error: '챗봇 서비스에 일시적인 오류가 발생했습니다.',
      response: "죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요."
    });
  }
});

const PORT = process.env.PORT || 5007;
app.listen(PORT, () => {
  console.log(`챗봇 API 서버가 포트 ${PORT}에서 실행 중입니다.`);
});
