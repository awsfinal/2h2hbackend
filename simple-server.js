const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5006;

// CORS 설정
app.use(cors({
  origin: '*',
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 파일 업로드 설정
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }
});

// 폴리곤 서비스
const polygonService = require('./services/polygonService');

// 베드락 분석 API
app.post('/api/analyze-photo-topic', upload.single('photo'), async (req, res) => {
  try {
    const { latitude, longitude, selectedTopic } = req.body;

    console.log(`🎯 베드락 주제별 분석 요청: ${selectedTopic}`);

    if (!selectedTopic) {
      return res.status(400).json({
        success: false,
        message: '분석할 주제를 선택해주세요.'
      });
    }

    // 폴리곤에서 건물명 가져오기
    let buildingName = '경복궁 건물';
    try {
      const building = polygonService.checkLocation(parseFloat(latitude), parseFloat(longitude));
      if (building && building.isInside) {
        buildingName = building.name;
        console.log(`🏛️ 폴리곤에서 건물명 획득: ${buildingName}`);
      } else {
        console.log('⚠️ 폴리곤 체크: 건물 외부 또는 매칭 실패');
      }
    } catch (error) {
      console.log('⚠️ 폴리곤 체크 실패, 기본 건물명 사용:', error.message);
    }

    // 주제별 프롬프트 생성
    const topicPrompts = {
      philosophy: `"${buildingName}"의 건축 철학과 사상에 대해 구체적으로 설명해주세요. 
이 건물만의 고유한 건축 철학과 원리, 공간 배치와 구조에 담긴 의미를 중심으로 3-4개 포인트로 설명해주세요.`,
      
      history: `"${buildingName}"의 역사적 맥락과 배경에 대해 구체적으로 설명해주세요.
이 건물의 건립 당시 역사적 배경과 목적, 관련된 주요 역사적 사건과 인물들을 중심으로 3-4개 포인트로 설명해주세요.`,
      
      culture: `"${buildingName}"의 문화적 가치와 특징에 대해 구체적으로 설명해주세요.
이 건물만의 문화적 특징, 예술적 가치, 문화적 영향과 의미를 중심으로 3-4개 포인트로 설명해주세요.`,
      
      modern: `"${buildingName}"의 현대적 해석과 의미에 대해 구체적으로 설명해주세요.
이 건물이 현재 우리에게 주는 교훈과 의미, 전통과 현대의 연결점을 중심으로 3-4개 포인트로 설명해주세요.`
    };

    const prompt = topicPrompts[selectedTopic] || topicPrompts.philosophy;

    try {
      // 베드락 서비스 호출
      const BedrockService = require('./services/bedrockService');
      const bedrockService = new BedrockService();
      const analysis = await bedrockService.analyzeBuilding(prompt);

      console.log('✅ 베드락 분석 성공');
      res.json({
        success: true,
        topic: selectedTopic,
        buildingName: buildingName,
        analysis: analysis,
        timestamp: new Date().toISOString()
      });
    } catch (bedrockError) {
      console.error('❌ 베드락 호출 실패:', bedrockError.message);
      
      // 베드락 실패 시 임시 응답
      const mockAnalysis = `${selectedTopic} 주제에 대한 분석입니다.

1. **첫 번째 포인트**: ${buildingName}의 ${selectedTopic} 관련 특징을 설명합니다.

2. **두 번째 포인트**: 역사적 맥락과 의미를 다룹니다.

3. **세 번째 포인트**: 현재적 가치와 의미를 설명합니다.

(베드락 서비스 일시 중단으로 임시 응답을 제공합니다)`;

      res.json({
        success: true,
        topic: selectedTopic,
        buildingName: buildingName,
        analysis: mockAnalysis,
        message: '임시 분석 완료'
      });
    }

  } catch (error) {
    console.error('❌ API 오류:', error);
    res.status(500).json({
      success: false,
      message: '서버 오류가 발생했습니다.',
      error: error.message
    });
  }
});

// 헬스 체크
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Simple Backend connected successfully', timestamp: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 간단한 베드락 서버가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`🤖 베드락 분석 API: POST /api/analyze-photo-topic`);
  console.log(`❤️ 헬스 체크: GET /api/health`);
});
