
import { GoogleGenAI, Type } from "@google/genai";
import { Sport, TestType, AnalysisResult } from "../types";

// Complex Reasoning tasks should use gemini-3-pro-preview for best results
const MODEL_NAME = 'gemini-3-pro-preview';

export const analyzeSportsVideo = async (
  videoBase64: string,
  sport: Sport,
  testType: TestType
): Promise<AnalysisResult> => {
  // Use process.env.API_KEY exclusively as per guidelines
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    คุณคือผู้เชี่ยวชาญด้านวิทยาศาสตร์การกีฬาและพลศึกษา
    ภารกิจ: วิเคราะห์วิดีโอการฝึกทักษะพื้นฐานกีฬา "${sport}" ของนักเรียนระดับมัธยมศึกษา (ประเภทการทดสอบ: ${testType})
    
    โปรดวิเคราะห์วิดีโอที่แนบมานี้โดยละเอียดตามเกณฑ์ 5 ด้าน (ด้านละ 10 คะแนน):
    1. ท่าทาง (Posture): ความถูกต้องของท่าทางพื้นฐาน
    2. เทคนิค (Technique): วิธีการปฏิบัติทักษะเฉพาะทาง
    3. ความคล่องแคล่ว (Agility): ความรวดเร็วและการประสานงานของร่างกาย
    4. ความสม่ำเสมอต่อเนื่อง (Consistency): ความนิ่งและความต่อเนื่องในการทำซ้ำ
    5. ประสิทธิภาพ (Efficiency): ผลลัพธ์ที่ได้จากการปฏิบัติ
    
    ข้อมูลอ้างอิง: ค้นหาเกณฑ์มาตรฐานทักษะพื้นฐานกีฬา ${sport} สำหรับนักเรียนมัธยมจาก Google Search เพื่อความแม่นยำ
    
    ตอบกลับในรูปแบบ JSON ภาษาไทยเท่านั้น:
    {
      "posture": number (0-10),
      "technique": number (0-10),
      "agility": number (0-10),
      "consistency": number (0-10),
      "efficiency": number (0-10),
      "totalScore": number,
      "averageScore": number,
      "strengths": "จุดเด่นที่พบ",
      "improvements": "จุดที่ควรปรับปรุง",
      "recommendations": "คำแนะนำสั้นๆ ในการฝึกฝน"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          { inlineData: { data: videoBase64, mimeType: "video/mp4" } },
          { text: prompt }
        ]
      },
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            posture: { type: Type.NUMBER },
            technique: { type: Type.NUMBER },
            agility: { type: Type.NUMBER },
            consistency: { type: Type.NUMBER },
            efficiency: { type: Type.NUMBER },
            totalScore: { type: Type.NUMBER },
            averageScore: { type: Type.NUMBER },
            strengths: { type: Type.STRING },
            improvements: { type: Type.STRING },
            recommendations: { type: Type.STRING }
          },
          required: ["posture", "technique", "agility", "consistency", "efficiency", "totalScore", "averageScore", "strengths", "improvements", "recommendations"]
        }
      }
    });

    // Directly access the text property as per guidelines
    const result: AnalysisResult = JSON.parse(response.text || "{}");
    
    // Always extract website URLs from groundingChunks when googleSearch is used
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
      result.groundingSources = chunks
        .filter((chunk: any) => chunk.web)
        .map((chunk: any) => ({
          title: chunk.web.title || 'อ้างอิงข้อมูลภายนอก',
          uri: chunk.web.uri
        }));
    }

    return result;
  } catch (error: any) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};
