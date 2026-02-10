import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseResumeFromText, extractTextFromFile } from "@/lib/resumeParser";
import { verifyToken, extractTokenFromHeader } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";

// POST /api/resumes - Upload and parse resume
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const token = extractTokenFromHeader(request.headers.get("authorization"));
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Get user and verify they have a freelancer profile
    const user = await db.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user || user.role !== "FREELANCER") {
      return NextResponse.json(
        { error: "Only freelancers can upload resumes" },
        { status: 403 }
      );
    }

    const freelancer = await db.freelancer.findUnique({
      where: { userId: user.id },
    });

    if (!freelancer) {
      return NextResponse.json(
        { error: "Freelancer profile not found" },
        { status: 404 }
      );
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only PDF, DOCX, and TXT files are allowed" },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size must be less than 5MB" },
        { status: 400 }
      );
    }

    // Save file to disk
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const uploadDir = join(process.cwd(), "public", "resumes");
    const fileName = `${payload.userId}-${Date.now()}-${file.name}`;
    const filePath = join(uploadDir, fileName);

    await mkdir(uploadDir, { recursive: true });
    await writeFile(filePath, buffer);

    const fileUrl = `/resumes/${fileName}`;

    // Extract text from file
    const resumeText = await extractTextFromFile(bytes, file.type);

    if (!resumeText || resumeText.trim().length === 0) {
      return NextResponse.json(
        { error: "Could not extract text from file. Please use DOCX or TXT format." },
        { status: 400 }
      );
    }

    // Parse resume using AI (with fallback if it fails)
    let parsedData = {
      skills: [] as string[],
      experienceYears: 0,
      experience: [] as any[],
      education: [] as any[],
      projects: [] as any[],
    };

    try {
      parsedData = await parseResumeFromText(resumeText);
    } catch (parseError) {
      console.error("AI parsing failed, using fallback:", parseError);
      // If AI parsing fails, extract basic info from text
      const skillKeywords = [
        "React", "Node.js", "Python", "JavaScript", "TypeScript", "SQL", "MongoDB",
        "AWS", "Docker", "Kubernetes", "Java", "C++", "HTML", "CSS", "Git",
        "Vue.js", "Angular", "Express", "Fastapi", "Django", "PostgreSQL"
      ];
      
      parsedData.skills = skillKeywords.filter(skill => 
        resumeText.toLowerCase().includes(skill.toLowerCase())
      );
      
      // Try to extract years of experience
      const expMatch = resumeText.match(/(\d+)\s*(?:years?|yrs?)/i);
      if (expMatch) {
        parsedData.experienceYears = parseInt(expMatch[1]);
      }
    }

    // Save resume to database
    const resume = await db.resume.create({
      data: {
        freelancerId: freelancer.id,
        fileName: file.name,
        fileUrl,
        fileSize: file.size,
        fileType: file.type,
        rawText: resumeText,
        skills: JSON.stringify(parsedData.skills),
        experience: JSON.stringify(parsedData.experience),
        education: JSON.stringify(parsedData.education),
        projects: JSON.stringify(parsedData.projects),
      },
    });

    // Update freelancer profile with extracted data
    await db.freelancer.update({
      where: { id: freelancer.id },
      data: {
        skills: JSON.stringify(parsedData.skills),
        experienceYears: parsedData.experienceYears,
        education: JSON.stringify(parsedData.education),
        projects: JSON.stringify(parsedData.projects),
        resumeUrl: fileUrl,
        aiExtractedAt: new Date(),
      },
    });

    return NextResponse.json({
      message: "Resume uploaded successfully",
      resume: {
        id: resume.id,
        fileName: resume.fileName,
        uploadedAt: resume.uploadedAt,
      },
      extractedData: {
        skills: parsedData.skills,
        experienceYears: parsedData.experienceYears,
        experience: parsedData.experience,
        education: parsedData.education,
        projects: parsedData.projects,
      },
    });
  } catch (error) {
    console.error("Resume upload error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to upload resume",
      },
      { status: 500 }
    );
  }
}

// GET /api/resumes - Get user's resumes
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const token = extractTokenFromHeader(request.headers.get("authorization"));
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Get user's resumes
    const freelancer = await db.freelancer.findUnique({
      where: { userId: payload.userId },
      include: {
        resumes: {
          orderBy: { uploadedAt: "desc" },
        },
      },
    });

    if (!freelancer) {
      return NextResponse.json(
        { error: "Freelancer profile not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      resumes: freelancer.resumes.map((resume) => ({
        id: resume.id,
        fileName: resume.fileName,
        uploadedAt: resume.uploadedAt,
        skills: JSON.parse(resume.skills || "[]"),
        experience: JSON.parse(resume.experience || "[]"),
      })),
    });
  } catch (error) {
    console.error("Get resumes error:", error);
    return NextResponse.json(
      { error: "Failed to fetch resumes" },
      { status: 500 }
    );
  }
}
