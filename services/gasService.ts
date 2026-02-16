
import { GAS_WEBAPP_URL } from "../constants";
import { Student, SavedRecord } from "../types";

export const getStudentData = async (studentId: string): Promise<Student | null> => {
  try {
    const response = await fetch(`${GAS_WEBAPP_URL}?action=getStudent&id=${studentId}`);
    const data = await response.json();
    if (data.status === 'success') {
      return data.student;
    }
    return null;
  } catch (error) {
    console.error("Fetch Student Error:", error);
    return null;
  }
};

export const saveAnalysisResult = async (payload: SavedRecord & { videoBase64: string; fileName: string }): Promise<string> => {
  try {
    const response = await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'saveResult',
        ...payload
      })
    });
    const data = await response.json();
    if (data.status === 'success') {
      return data.videoLink;
    }
    throw new Error(data.message || "Failed to save data");
  } catch (error) {
    console.error("Save Result Error:", error);
    throw error;
  }
};
