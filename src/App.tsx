
import React, { useState, useEffect, useRef } from 'react';
import { Search, Trophy, Video, FileCheck, BrainCircuit, Loader2, AlertCircle, ExternalLink } from 'lucide-react';
import { Sport, TestType, Student, AnalysisResult } from './types';
import { SPORTS_LIST, MAX_VIDEO_SIZE_MB } from './constants';
import { getStudentData, saveAnalysisResult } from './services/gasService';
import { analyzeSportsVideo } from './services/geminiService';
import Swal from 'sweetalert2';

const App: React.FC = () => {
  const [studentId, setStudentId] = useState('');
  const [student, setStudent] = useState<Student | null>(null);
  const [selectedSport, setSelectedSport] = useState<Sport>(Sport.VOLLEYBALL);
  const [testType, setTestType] = useState<TestType>(TestType.PRE_TEST);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let timer: any;
    if (isAnalyzing && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isAnalyzing, countdown]);

  const handleSearchStudent = async () => {
    if (!studentId) return;
    
    Swal.fire({
      title: 'กำลังค้นหาข้อมูลนักเรียน...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading()
    });

    const data = await getStudentData(studentId);
    Swal.close();

    if (data) {
      setStudent(data);
      Swal.fire({
        icon: 'success',
        title: 'พบข้อมูลนักเรียน',
        html: `
          <div class="text-left p-4 bg-blue-50 rounded-lg">
            <p><b>ชื่อ-สกุล:</b> ${data.name} ${data.lastName}</p>
            <p><b>ชั้น/เลขที่:</b> ${data.room} / ${data.no}</p>
            <p><b>เลขประจำตัว:</b> ${data.studentId}</p>
          </div>
        `,
        confirmButtonColor: '#1e40af'
      });
    } else {
      Swal.fire({
        icon: 'error',
        title: 'ไม่พบข้อมูล',
        text: 'กรุณาตรวจสอบเลขประจำตัวนักเรียนอีกครั้ง',
        confirmButtonColor: '#1e40af'
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > MAX_VIDEO_SIZE_MB * 1024 * 1024) {
        Swal.fire('ขนาดไฟล์เกินกำหนด', `กรุณาอัพโหลดไฟล์ขนาดไม่เกิน ${MAX_VIDEO_SIZE_MB}MB`, 'warning');
        return;
      }
      setVideoFile(file);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleAnalyze = async () => {
    if (!student || !videoFile) {
      Swal.fire('ข้อมูลไม่ครบ', 'กรุณาเลือกข้อมูลนักเรียนและอัพโหลดวิดีโอ', 'warning');
      return;
    }

    try {
      setIsAnalyzing(true);
      setCountdown(45); // Estimated time

      const videoBase64 = await fileToBase64(videoFile);
      const aiResult = await analyzeSportsVideo(videoBase64, selectedSport, testType);
      
      setResult(aiResult);

      // Save to Google Sheet - videoLink is now optional to fix the TS error
      const savePayload = {
        ...aiResult,
        dateTime: new Date().toLocaleString('th-TH'),
        studentId: student.studentId,
        fullName: `${student.name} ${student.lastName}`,
        classNo: `${student.room}/${student.no}`,
        sport: selectedSport,
        testType: testType,
        videoBase64: videoBase64,
        fileName: `${student.studentId}_${selectedSport}_${Date.now()}.mp4`
      };

      await saveAnalysisResult(savePayload);
      
      setIsAnalyzing(false);
      setCountdown(0);

      Swal.fire({
        icon: 'success',
        title: 'วิเคราะห์สำเร็จ!',
        text: 'ข้อมูลถูกบันทึกลงในระบบเรียบร้อยแล้ว',
        confirmButtonColor: '#1e40af'
      });

    } catch (error: any) {
      setIsAnalyzing(false);
      setCountdown(0);
      Swal.fire('เกิดข้อผิดพลาด', error.message || 'ไม่สามารถวิเคราะห์ข้อมูลได้', 'error');
    }
  };

  return (
    <div className="min-h-screen pb-12">
      {/* Header */}
      <header className="gradient-bg text-white py-8 px-4 shadow-lg mb-8">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-white p-3 rounded-2xl shadow-inner">
              <Trophy className="w-10 h-10 text-blue-700" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">TunSports AI</h1>
              <p className="text-blue-100 opacity-90">ระบบวิเคราะห์ทักษะกีฬา - เตรียมอุดมศึกษาน้อมเกล้า</p>
              <p className="text-blue-100 opacity-90">พัฒนาระบบโดย นายชุมพร แก้วชา </p>
            </div>
          </div>
          <div className="text-sm bg-white/10 px-4 py-2 rounded-full border border-white/20">
            กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 space-y-8">
        
        {/* Step 1: Search Student */}
        <section className="bg-white rounded-3xl p-6 shadow-xl border border-blue-50 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-2 h-full bg-blue-600"></div>
          <div className="flex items-center gap-2 mb-6">
            <Search className="text-blue-600" />
            <h2 className="text-xl font-bold text-gray-800">ค้นหาข้อมูลนักเรียน</h2>
          </div>
          
          <div className="flex flex-col md:flex-row gap-4">
            <input 
              type="text" 
              placeholder="กรอกเลขประจำตัวนักเรียน (5 หลัก)"
              className="flex-1 border-2 border-gray-100 rounded-2xl px-6 py-4 focus:ring-4 focus:ring-blue-100 focus:border-blue-600 outline-none transition-all text-lg font-medium"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearchStudent()}
            />
            <button 
              onClick={handleSearchStudent}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-200 active:scale-95"
            >
              <Search size={20} />
              ตรวจสอบ
            </button>
          </div>

          {student && (
            <div className="mt-6 p-6 bg-blue-50/50 rounded-2xl border border-blue-100 animate-in fade-in slide-in-from-top-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-blue-600 font-semibold uppercase tracking-wider mb-1">ชื่อ-นามสกุล</p>
                  <p className="text-xl font-bold text-gray-800">{student.name} {student.lastName}</p>
                </div>
                <div>
                  <p className="text-sm text-blue-600 font-semibold uppercase tracking-wider mb-1">ชั้น / เลขที่</p>
                  <p className="text-xl font-bold text-gray-800">{student.room} / {student.no}</p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Step 2: Form & Upload */}
        {student && (
          <section className="bg-white rounded-3xl p-6 shadow-xl border border-blue-50 overflow-hidden relative">
            <div className="absolute top-0 left-0 w-2 h-full bg-indigo-600"></div>
            <div className="flex items-center gap-2 mb-8">
              <Video className="text-indigo-600" />
              <h2 className="text-xl font-bold text-gray-800">บันทึกผลการประเมินทักษะ</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-500 ml-2">เลือกวิชา / กีฬา</label>
                <select 
                  className="w-full border-2 border-gray-100 rounded-2xl px-5 py-4 bg-gray-50 focus:bg-white outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 transition-all font-semibold"
                  value={selectedSport}
                  onChange={(e) => setSelectedSport(e.target.value as Sport)}
                >
                  {SPORTS_LIST.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-500 ml-2">ประเภทการทดสอบ</label>
                <div className="flex p-1 bg-gray-100 rounded-2xl">
                  <button 
                    onClick={() => setTestType(TestType.PRE_TEST)}
                    className={`flex-1 py-3 rounded-xl font-bold transition-all ${testType === TestType.PRE_TEST ? 'bg-white text-indigo-600 shadow-md' : 'text-gray-500'}`}
                  >
                    ก่อนเรียน
                  </button>
                  <button 
                    onClick={() => setTestType(TestType.POST_TEST)}
                    className={`flex-1 py-3 rounded-xl font-bold transition-all ${testType === TestType.POST_TEST ? 'bg-white text-indigo-600 shadow-md' : 'text-gray-500'}`}
                  >
                    หลังเรียน
                  </button>
                </div>
              </div>
            </div>

            <div className="mb-8">
              <label className="text-sm font-bold text-gray-500 ml-2 mb-2 block">อัพโหลดวิดีโอ (ไม่เกิน 30MB)</label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`border-4 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all ${videoFile ? 'border-green-200 bg-green-50' : 'border-gray-100 bg-gray-50 hover:bg-white hover:border-indigo-300'}`}
              >
                <input 
                  type="file" 
                  accept="video/*" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                />
                {videoFile ? (
                  <>
                    <div className="bg-green-500 text-white p-3 rounded-full">
                      <FileCheck size={32} />
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-green-700">{videoFile.name}</p>
                      <p className="text-sm text-green-600">{(videoFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                    <button 
                      className="text-xs text-red-500 font-bold hover:underline"
                      onClick={(e) => { e.stopPropagation(); setVideoFile(null); }}
                    >
                      เปลี่ยนไฟล์
                    </button>
                  </>
                ) : (
                  <>
                    <div className="bg-gray-200 text-gray-500 p-4 rounded-full">
                      <Video size={40} />
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-gray-700">คลิกเพื่อเลือกวิดีโอ</p>
                      <p className="text-sm text-gray-400">รองรับไฟล์ MP4, MOV ความยาวแนะนำ 30-60 วินาที</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            <button 
              onClick={handleAnalyze}
              disabled={isAnalyzing || !videoFile}
              className={`w-full py-5 rounded-3xl font-bold text-xl flex items-center justify-center gap-3 shadow-2xl transition-all ${isAnalyzing || !videoFile ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white hover:scale-[1.02] active:scale-95 shadow-indigo-200'}`}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="animate-spin" />
                  กำลังวิเคราะห์ด้วย Gemini AI ({countdown}วิ)
                </>
              ) : (
                <>
                  <BrainCircuit />
                  เริ่มการวิเคราะห์ทักษะ
                </>
              )}
            </button>
          </section>
        )}

        {/* Step 3: Analysis Results */}
        {result && (
          <section className="bg-white rounded-3xl p-6 shadow-xl border border-blue-50 overflow-hidden relative animate-in fade-in zoom-in duration-500">
             <div className="absolute top-0 left-0 w-2 h-full bg-green-500"></div>
             <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-2">
                 <Trophy className="text-green-500" />
                 <h2 className="text-xl font-bold text-gray-800">ผลการประเมินโดย AI</h2>
               </div>
               <div className="bg-green-100 text-green-700 px-4 py-1 rounded-full font-bold">
                 คะแนนรวม {result.totalScore}/50
               </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
               {[
                 { label: 'ท่าทาง', val: result.posture },
                 { label: 'เทคนิค', val: result.technique },
                 { label: 'ความคล่องแคล่ว', val: result.agility },
                 { label: 'สม่ำเสมอ', val: result.consistency },
                 { label: 'ประสิทธิภาพ', val: result.efficiency }
               ].map((item, idx) => (
                 <div key={idx} className="bg-gray-50 p-4 rounded-2xl text-center border border-gray-100 hover:border-green-200 transition-all group">
                   <p className="text-xs font-bold text-gray-400 mb-2 uppercase">{item.label}</p>
                   <p className="text-3xl font-black text-gray-800 group-hover:text-green-600">{item.val}</p>
                   <p className="text-[10px] font-bold text-gray-400">เต็ม 10</p>
                 </div>
               ))}
             </div>

             <div className="space-y-6">
                <div className="p-5 bg-green-50 rounded-2xl border border-green-100">
                  <h3 className="font-bold text-green-800 mb-2 flex items-center gap-2">
                    <Trophy size={18} />
                    จุดเด่น (Strengths)
                  </h3>
                  <p className="text-gray-700 leading-relaxed">{result.strengths}</p>
                </div>

                <div className="p-5 bg-orange-50 rounded-2xl border border-orange-100">
                  <h3 className="font-bold text-orange-800 mb-2 flex items-center gap-2">
                    <AlertCircle size={18} />
                    จุดที่ควรปรับปรุง (Improvements)
                  </h3>
                  <p className="text-gray-700 leading-relaxed">{result.improvements}</p>
                </div>

                <div className="p-5 bg-blue-50 rounded-2xl border border-blue-100">
                  <h3 className="font-bold text-blue-800 mb-2 flex items-center gap-2">
                    <BrainCircuit size={18} />
                    คำแนะนำจาก AI
                  </h3>
                  <p className="text-gray-700 leading-relaxed italic">{result.recommendations}</p>
                </div>

                {/* Always extract website URLs from groundingChunks and list them when googleSearch is used */}
                {result.groundingSources && result.groundingSources.length > 0 && (
                  <div className="p-5 bg-purple-50 rounded-2xl border border-purple-100">
                    <h3 className="font-bold text-purple-800 mb-4 flex items-center gap-2">
                      <Search size={18} />
                      ข้อมูลอ้างอิงจากการค้นหา (Grounding Sources)
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {result.groundingSources.map((source, i) => (
                        <a 
                          key={i} 
                          href={source.uri} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="bg-white px-3 py-1.5 rounded-lg border border-purple-200 text-purple-600 text-xs font-semibold hover:bg-purple-600 hover:text-white transition-all flex items-center gap-1.5"
                        >
                          <ExternalLink size={12} />
                          {source.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
             </div>

             <div className="mt-8 pt-6 border-t border-gray-100 flex justify-center">
                <button 
                  onClick={() => window.location.reload()}
                  className="text-blue-600 font-bold hover:underline"
                >
                  ทำรายการใหม่
                </button>
             </div>
          </section>
        )}
      </main>

      <footer className="mt-12 text-center text-gray-400 text-sm">
        <p>© 2024 โรงเรียนเตรียมอุดมศึกษาน้อมเกล้า - AI Sports Skill Analyzer</p>
      </footer>
    </div>
  );
};

export default App;
