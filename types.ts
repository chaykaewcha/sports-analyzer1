
export enum Sport {
  VOLLEYBALL = 'วอลเลย์บอล',
  FUTSAL = 'ฟุตซอล',
  TAKRAW = 'ตะกร้อ',
  BADMINTON = 'แบดมินตัน',
  ATHLETICS = 'กรีฑา',
  TABLE_TENNIS = 'เทเบิลเทนนิส'
  Basketball='บาสเกตบอล'
}

export enum TestType {
  PRE_TEST = 'ก่อนเรียน',
  POST_TEST = 'หลังเรียน'
}

export interface Student {
  studentId: string;
  name: string;
  lastName: string;
  room: string;
  no: string;
}

export interface AnalysisResult {
  posture: number;
  technique: number;
  agility: number;
  consistency: number;
  efficiency: number;
  totalScore: number;
  averageScore: number;
  strengths: string;
  improvements: string;
  recommendations: string;
  // Added groundingSources to store search results as required by guidelines
  groundingSources?: { title: string; uri: string }[];
}

export interface SavedRecord extends AnalysisResult {
  dateTime: string;
  studentId: string;
  fullName: string;
  classNo: string;
  sport: Sport;
  testType: TestType;
  // Made optional to fix "Property 'videoLink' is missing" error in App.tsx
  videoLink?: string;
}
