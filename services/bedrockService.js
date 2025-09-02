const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');

class BedrockService {
  constructor() {
    const config = {
      region: process.env.AWS_REGION || 'us-east-1'
    };

    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      config.credentials = {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
      };

      if (process.env.AWS_SESSION_TOKEN) {
        config.credentials.sessionToken = process.env.AWS_SESSION_TOKEN;
      }
    }

    this.client = new BedrockRuntimeClient(config);
    this.modelId = 'anthropic.claude-3-haiku-20240307-v1:0';

    console.log(`🤖 Bedrock 클라이언트 초기화: ${config.region}`);
  }

  async analyzePhotoWithTopic(buildingInfo, locationInfo, selectedTopic) {
    try {
      console.log(`🤖 베드락 주제별 분석 시작: ${selectedTopic}`);
      
      const topicPrompts = {
        philosophy: `"${buildingInfo.name}"의 건축 철학과 사상에 대해 구체적으로 설명해주세요. 
이 건물만의 고유한 건축 철학과 원리, 공간 배치와 구조에 담긴 의미, 건축적 상징성과 철학적 배경을 중심으로 설명해주세요. 
일반적인 경복궁 설명이 아닌 "${buildingInfo.name}"만의 특별한 특징을 중심으로 답변해주세요.`,
        
        history: `"${buildingInfo.name}"의 역사적 맥락과 배경에 대해 구체적으로 설명해주세요.
이 건물의 건립 당시 역사적 배경과 목적, 관련된 주요 역사적 사건과 인물들, 시대적 변천사와 의미를 중심으로 설명해주세요.
일반적인 경복궁 설명이 아닌 "${buildingInfo.name}"만의 특별한 역사를 중심으로 답변해주세요.`,
        
        culture: `"${buildingInfo.name}"의 문화적 가치와 특징에 대해 구체적으로 설명해주세요.
이 건물만의 문화적 특징, 예술적 가치, 문화적 영향과 의미를 중심으로 설명해주세요.
일반적인 경복궁 설명이 아닌 "${buildingInfo.name}"만의 특별한 문화적 가치를 중심으로 답변해주세요.`,
        
        modern: `"${buildingInfo.name}"의 현대적 해석과 의미에 대해 구체적으로 설명해주세요.
이 건물이 현재 우리에게 주는 교훈과 의미, 전통과 현대의 연결점을 중심으로 설명해주세요.
일반적인 경복궁 설명이 아닌 "${buildingInfo.name}"만의 특별한 현대적 의미를 중심으로 답변해주세요.`
      };

      const topicPrompt = topicPrompts[selectedTopic] || topicPrompts.philosophy;
      
      const fullPrompt = `당신은 한국의 전통 건축과 역사에 대한 전문가입니다.

## 건물 정보
- 건물명: ${buildingInfo.name} (${buildingInfo.nameEn || 'Unknown'})
- 건립연도: ${buildingInfo.buildYear || '조선시대'}
- 문화재: ${buildingInfo.culturalProperty || '문화재'}
- 특징: ${buildingInfo.features?.join(', ') || '전통 건축'}
- 설명: ${buildingInfo.detailedDescription || '경복궁의 중요한 건물입니다.'}

## 위치 정보
- 주소: ${locationInfo.address || '경복궁 내부'}
- GPS: ${locationInfo.latitude?.toFixed(6)}, ${locationInfo.longitude?.toFixed(6)}

${topicPrompt}

다음 형식으로 한국어로 응답해주세요:
- 간결하고 이해하기 쉽게 설명
- 3-4개의 주요 포인트로 구성
- 각 포인트는 2-3문장으로 설명
- 전문적이지만 일반인도 이해할 수 있는 수준`;

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 1000,
          temperature: 0.7,
          messages: [
            {
              role: 'user',
              content: fullPrompt
            }
          ]
        })
      });

      const response = await this.client.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      if (responseBody.content && responseBody.content[0] && responseBody.content[0].text) {
        const analysis = responseBody.content[0].text;
        console.log('✅ 베드락 주제별 분석 완료');
        
        return {
          success: true,
          topic: selectedTopic,
          buildingName: buildingInfo.name,
          analysis: analysis,
          timestamp: new Date().toISOString()
        };
      } else {
        throw new Error('베드락 응답 형식 오류');
      }

    } catch (error) {
      console.error('❌ 베드락 주제별 분석 오류:', error);
      return {
        success: false,
        topic: selectedTopic,
        buildingName: buildingInfo.name,
        analysis: `${buildingInfo.name}에 대한 ${selectedTopic} 분석을 수행하는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.`,
        error: error.message
      };
    }
  }

  async analyzeBuilding(prompt) {
    try {
      console.log('🤖 베드락 분석 시작');
      
      const fullPrompt = `당신은 한국의 전통 건축과 역사에 대한 전문가입니다. 경복궁의 건축물에 대해 깊이 있는 해석을 제공해주세요.

${prompt}

다음 형식으로 한국어로 응답해주세요:
- 간결하고 이해하기 쉽게 설명
- 3-4개의 주요 포인트로 구성
- 각 포인트는 2-3문장으로 설명
- 전문적이지만 일반인도 이해할 수 있는 수준`;

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 1000,
          temperature: 0.7,
          messages: [
            {
              role: 'user',
              content: fullPrompt
            }
          ]
        })
      });

      const response = await this.client.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      
      console.log('✅ 베드락 응답 완료');
      return responseBody.content[0].text;

    } catch (error) {
      console.error('❌ 베드락 분석 오류:', error);
      throw error;
    }
  }

  async generateBuildingPhilosophy(buildingInfo, locationInfo, userContext = {}) {
    try {
      const prompt = this.createPrompt(buildingInfo, locationInfo, userContext);

      const command = new InvokeModelCommand({
        modelId: this.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 2000,
          temperature: 0.7,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      console.log('🤖 Bedrock 요청 시작:', buildingInfo.name);
      const response = await this.client.send(command);

      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      const generatedContent = responseBody.content[0].text;

      console.log('✅ Bedrock 응답 완료');

      return this.parseResponse(generatedContent, buildingInfo);

    } catch (error) {
      console.error('❌ Bedrock 서비스 오류:', error);
      return this.getFallbackResponse(buildingInfo);
    }
  }

  createPrompt(buildingInfo, locationInfo, userContext) {
    const currentTime = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });

    return `당신은 한국의 전통 건축과 역사에 대한 전문가입니다. 경복궁의 건축물에 대해 깊이 있는 철학적 해석과 역사적 맥락을 제공해주세요.

## 📍 현재 상황
- **건물명**: ${buildingInfo.name} (${buildingInfo.nameEn || 'Unknown'})
- **현재 위치**: ${locationInfo.address || '경복궁 내부'}
- **GPS 좌표**: ${locationInfo.latitude?.toFixed(6)}, ${locationInfo.longitude?.toFixed(6)}
- **건물과의 거리**: ${locationInfo.distanceToBuilding || 0}m
- **촬영 시간**: ${currentTime}

## 🏛️ 건물 기본 정보
- **건립 연도**: ${buildingInfo.buildYear || '미상'}
- **문화재 지정**: ${buildingInfo.culturalProperty || '문화재'}
- **주요 특징**: ${buildingInfo.features?.join(', ') || '경복궁 건물'}
- **기본 설명**: ${buildingInfo.detailedDescription || '경복궁의 대표적인 건물입니다.'}

## 📝 요청사항
다음 형식으로 **한국어**로 응답해주세요:

### 🏛️ 건축 철학
- 이 건물이 담고 있는 조선시대의 건축 철학과 사상
- 공간 배치와 구조에 담긴 의미
- 왕실 건축으로서의 상징성

### 📚 역사적 맥락
- 건립 당시의 역사적 배경과 목적
- 주요 역사적 사건과 인물들
- 시대별 변화와 의미

### 🎨 문화적 가치
- 조선시대 문화와 예술적 특징
- 현재까지 이어지는 문화적 영향
- 보존의 의미와 가치

### 💭 현대적 해석
- 현재 우리에게 주는 교훈과 의미
- 전통과 현대의 연결점
- 방문자에게 전하고 싶은 메시지

**응답 길이**: 각 섹션당 2-3문단, 총 400-600자
**톤**: 교육적이면서도 흥미롭게, 전문적이지만 이해하기 쉽게`;
  }

  parseResponse(generatedContent, buildingInfo) {
    try {
      const sections = {
        philosophy: this.extractSection(generatedContent, '🏛️ 건축 철학', '📚 역사적 맥락'),
        history: this.extractSection(generatedContent, '📚 역사적 맥락', '🎨 문화적 가치'),
        culture: this.extractSection(generatedContent, '🎨 문화적 가치', '💭 현대적 해석'),
        modern: this.extractSection(generatedContent, '💭 현대적 해석', null)
      };

      return {
        success: true,
        buildingName: buildingInfo.name,
        buildingNameEn: buildingInfo.nameEn,
        generatedAt: new Date().toISOString(),
        content: {
          philosophy: sections.philosophy || '이 건물은 조선시대의 건축 철학을 담고 있습니다.',
          history: sections.history || '역사적으로 중요한 의미를 가진 건물입니다.',
          culture: sections.culture || '조선시대 문화의 정수를 보여주는 건축물입니다.',
          modern: sections.modern || '현재에도 우리에게 많은 교훈을 주는 소중한 문화유산입니다.'
        },
        fullContent: generatedContent,
        metadata: {
          model: this.modelId,
          tokens: generatedContent.length,
          processingTime: Date.now()
        }
      };

    } catch (error) {
      console.error('응답 파싱 오류:', error);

      return {
        success: true,
        buildingName: buildingInfo.name,
        content: {
          philosophy: generatedContent.substring(0, 300) + '...',
          history: '역사적 맥락을 분석 중입니다.',
          culture: '문화적 가치를 해석 중입니다.',
          modern: '현대적 의미를 탐구 중입니다.'
        },
        fullContent: generatedContent
      };
    }
  }

  extractSection(text, startMarker, endMarker) {
    const startIndex = text.indexOf(startMarker);
    if (startIndex === -1) return null;

    const contentStart = startIndex + startMarker.length;
    const endIndex = endMarker ? text.indexOf(endMarker, contentStart) : text.length;

    if (endIndex === -1) {
      return text.substring(contentStart).trim();
    }

    return text.substring(contentStart, endIndex).trim();
  }

  getFallbackResponse(buildingInfo) {
    return {
      success: false,
      buildingName: buildingInfo.name,
      content: {
        philosophy: `${buildingInfo.name}은 조선시대의 건축 철학과 왕실의 권위를 상징하는 건물입니다.`,
        history: `${buildingInfo.buildYear || '조선시대'}에 건립된 이 건물은 경복궁의 중요한 구성 요소입니다.`,
        culture: `${buildingInfo.culturalProperty || '문화재'}로 지정된 이 건축물은 조선시대의 뛰어난 건축 기술을 보여줍니다.`,
        modern: `현재 우리에게 ${buildingInfo.name}은 전통과 현대를 잇는 다리 역할을 합니다.`
      },
      fallback: true,
      error: 'Bedrock 서비스 일시적 오류'
    };
  }

  async chatWithBot(message, conversationHistory = []) {
    try {
      console.log(`🤖 챗봇 요청 처리: ${message}`);

      // 대화 히스토리를 포함한 프롬프트 구성
      let conversationContext = '';
      if (conversationHistory.length > 0) {
        conversationContext = conversationHistory.map(msg => 
          `${msg.role === 'user' ? '사용자' : '챗봇'}: ${msg.content}`
        ).join('\n');
      }

      const prompt = `당신은 경복궁과 한국 전통 문화에 대한 전문 가이드입니다. 
친근하고 정확한 정보를 제공해주세요.

${conversationContext ? `이전 대화:\n${conversationContext}\n\n` : ''}

사용자 질문: ${message}

답변:`;

      const params = {
        modelId: this.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify({
          anthropic_version: 'bedrock-2023-05-31',
          max_tokens: 1000,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      };

      const command = new InvokeModelCommand(params);
      const response = await this.client.send(command);
      
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      const botResponse = responseBody.content[0].text;

      console.log(`✅ 챗봇 응답 생성 완료`);

      return {
        success: true,
        response: botResponse,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('❌ 챗봇 서비스 오류:', error);
      
      return {
        success: false,
        error: error.message,
        response: "죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
        timestamp: new Date().toISOString()
      };
    }
  }
}

module.exports = BedrockService;
