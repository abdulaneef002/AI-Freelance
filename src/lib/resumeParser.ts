import Anthropic from "@anthropic-ai/sdk";

interface SkillExtractionResult {
  skills: string[];
  experienceYears: number;
  experience: Array<{
    title: string;
    company: string;
    duration: string;
    description: string;
  }>;
  education: Array<{
    degree: string;
    field: string;
    institution: string;
  }>;
  projects: Array<{
    title: string;
    description: string;
    technologies: string[];
  }>;
}

const client = new Anthropic();

export async function parseResumeFromText(
  resumeText: string
): Promise<SkillExtractionResult> {
  const prompt = `You are an expert resume parser. Extract and analyze the following resume. Return a JSON object with this exact structure:
{
  "skills": ["skill1", "skill2", ...],
  "experienceYears": <number>,
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "duration": "2020-2022",
      "description": "Brief description"
    }
  ],
  "education": [
    {
      "degree": "Bachelor's",
      "field": "Computer Science",
      "institution": "University Name"
    }
  ],
  "projects": [
    {
      "title": "Project Name",
      "description": "Description",
      "technologies": ["tech1", "tech2"]
    }
  ]
}

Resume Text:
${resumeText}

Return ONLY the JSON object, no other text.`;

  try {
    const response = await client.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 2000,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    // Extract JSON from the response
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }

    const result = JSON.parse(jsonMatch[0]) as SkillExtractionResult;

    // Validate and sanitize the result
    return {
      skills: Array.isArray(result.skills) ? result.skills : [],
      experienceYears: Number(result.experienceYears) || 0,
      experience: Array.isArray(result.experience) ? result.experience : [],
      education: Array.isArray(result.education) ? result.education : [],
      projects: Array.isArray(result.projects) ? result.projects : [],
    };
  } catch (error) {
    console.error("Resume parsing error:", error);
    throw new Error(
      "Failed to parse resume. Please ensure the file contains valid resume content."
    );
  }
}

export async function extractTextFromPDF(
  arrayBuffer: ArrayBuffer
): Promise<string> {
  try {
    const pdf = require("pdf-parse");
    const data = await pdf(Buffer.from(arrayBuffer));
    const text = (data.text || "").trim();
    
    if (text.length > 10) {
      return text;
    }
    
    console.warn("PDF extracted but text was too short");
    throw new Error("PDF appears to be empty or corrupted");
  } catch (error) {
    console.error("PDF extraction failed:", error);
    throw new Error("❌ PDF parsing not supported. Please use DOCX or TXT files instead.");
  }
}

export async function extractTextFromDOCX(
  arrayBuffer: ArrayBuffer
): Promise<string> {
  try {
    const mammoth = require("mammoth");
    
    try {
      const result = await mammoth.extractRawText({
        arrayBuffer: arrayBuffer,
      });
      const text = (result.value || "").trim();
      
      if (text.length > 10) {
        return text;
      }
      console.warn("DOCX extraction returned empty text");
    } catch (e) {
      console.error("Mammoth extraction failed:", e);
    }

    // Fallback: try UTF-8 decode
    const fallbackText = Buffer.from(arrayBuffer).toString("utf-8").trim();
    if (fallbackText.length > 10) {
      return fallbackText;
    }

    throw new Error("Could not extract readable text");
  } catch (error) {
    console.error("DOCX extraction error:", error);
    throw new Error("Failed to extract text from DOCX file");
  }
}

export async function extractTextFromFile(
  arrayBuffer: ArrayBuffer,
  fileType: string
): Promise<string> {
  if (fileType === "application/pdf") {
    return extractTextFromPDF(arrayBuffer);
  } else if (
    fileType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return extractTextFromDOCX(arrayBuffer);
  } else if (fileType === "text/plain") {
    const text = new TextDecoder().decode(arrayBuffer).trim();
    if (text.length > 0) return text;
    throw new Error("TXT file is empty");
  } else {
    throw new Error(`Unsupported file type: ${fileType}`);
  }
}
