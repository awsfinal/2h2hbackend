require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const BedrockService = require('./services/bedrockService');

const app = express();
const PORT = process.env.PORT || 5006;

// 미들웨어 설정
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Multer 설정
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.get('/api/test', (req, res) => {
  res.status(200).json({ message: 'Backend is running', timestamp: new Date().toISOString() });
});

// 베드락 챗봇 API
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
      console.log(`❌ 챗봇 응답 실패: ${result.error}`);
      res.status(500).json({
        success: false,
        error: result.error
      });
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

// 베드락 주제별 사진 분석 API
app.post('/api/analyze-photo-topic', upload.single('photo'), async (req, res) => {
  try {
    const { latitude, longitude, selectedTopic } = req.body;

    console.log(`🤖 베드락 주제별 분석 요청: ${selectedTopic}`);

    const bedrockService = new BedrockService();
    const result = await bedrockService.analyzePhotoWithTopic(
      req.file,
      parseFloat(latitude),
      parseFloat(longitude),
      selectedTopic
    );

    if (result.success) {
      console.log(`✅ 베드락 분석 완료: ${selectedTopic}`);
      res.json(result);
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    console.error('❌ 베드락 분석 오류:', error);
    res.status(500).json({
      success: false,
      error: '분석 중 오류가 발생했습니다.',
      analysis: "죄송합니다. 분석 중 오류가 발생했습니다."
    });
  }
});

// 서버 시작
app.listen(PORT, () => {
  console.log(`🚀 찍GO 챗봇 서버 시작`);
  console.log(`📍 포트: ${PORT}`);
  console.log(`🌍 환경: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🤖 AWS Bedrock 리전: ${process.env.AWS_REGION}`);
  console.log(`\n📋 사용 가능한 API:`);
  console.log(`- GET /api/health : 헬스 체크`);
  console.log(`- GET /api/test : 서버 테스트`);
  console.log(`- POST /api/chatbot : 챗봇 대화`);
  console.log(`- POST /api/analyze-photo-topic : 주제별 사진 분석`);
});
