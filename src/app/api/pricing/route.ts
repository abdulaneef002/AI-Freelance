import { NextRequest, NextResponse } from "next/server";
import { analyzePricing, analyzeJobBudget } from "@/lib/pricingAlgorithm";
import { extractTokenFromHeader, verifyToken } from "@/lib/auth";
import { db } from "@/lib/db";

// GET /api/pricing/freelancer - Get pricing analysis for freelancer
export async function GET(request: NextRequest) {
  try {
    const token = extractTokenFromHeader(request.headers.get("authorization"));
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get("type") || "freelancer";

    if (type === "freelancer") {
      // Get freelancer's pricing analysis
      const freelancer = await db.freelancer.findUnique({
        where: { userId: payload.userId },
      });

      if (!freelancer) {
        return NextResponse.json(
          { error: "Freelancer profile not found" },
          { status: 404 }
        );
      }

      const skills = JSON.parse(freelancer.skills || "[]");
      const pricing = analyzePricing(
        skills,
        freelancer.experienceYears,
        freelancer.hourlyRate || undefined
      );

      return NextResponse.json({
        type: "freelancer",
        skills,
        experienceYears: freelancer.experienceYears,
        currentRate: freelancer.hourlyRate,
        ...pricing,
      });
    } else if (type === "job") {
      // Analyze budget for a job
      const jobId = searchParams.get("jobId");
      if (!jobId) {
        return NextResponse.json(
          { error: "jobId is required for job budget analysis" },
          { status: 400 }
        );
      }

      const job = await db.job.findUnique({
        where: { id: jobId },
      });

      if (!job) {
        return NextResponse.json({ error: "Job not found" }, { status: 404 });
      }

      const skills = JSON.parse(job.skills || "[]");
      // Extract days from duration string (e.g., "30 days", "1 month")
      let durationDays = 30;
      if (job.duration.includes("day")) {
        durationDays = parseInt(job.duration);
      } else if (job.duration.includes("week")) {
        durationDays = parseInt(job.duration) * 7;
      } else if (job.duration.includes("month")) {
        durationDays = parseInt(job.duration) * 30;
      }

      const budgetAnalysis = analyzeJobBudget(skills, durationDays);

      return NextResponse.json({
        type: "job",
        jobId: job.id,
        jobTitle: job.title,
        requiredSkills: skills,
        currentBudget: job.budget,
        durationDays,
        ...budgetAnalysis,
      });
    } else {
      return NextResponse.json(
        { error: 'type must be either "freelancer" or "job"' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Pricing analysis error:", error);
    return NextResponse.json(
      { error: "Failed to analyze pricing" },
      { status: 500 }
    );
  }
}

// POST /api/pricing/suggest - Get pricing suggestions
export async function POST(request: NextRequest) {
  try {
    const token = extractTokenFromHeader(request.headers.get("authorization"));
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const body = await request.json();
    const { skills, experienceYears, type } = body;

    if (!skills || !Array.isArray(skills)) {
      return NextResponse.json(
        { error: "skills array is required" },
        { status: 400 }
      );
    }

    if (type === "freelancer") {
      if (experienceYears === undefined || experienceYears === null) {
        return NextResponse.json(
          { error: "experienceYears is required" },
          { status: 400 }
        );
      }

      const pricing = analyzePricing(
        skills,
        parseInt(experienceYears),
        undefined
      );

      return NextResponse.json({
        type: "freelancer",
        ...pricing,
      });
    } else if (type === "job") {
      const { durationDays } = body;
      if (!durationDays) {
        return NextResponse.json(
          { error: "durationDays is required" },
          { status: 400 }
        );
      }

      const budgetAnalysis = analyzeJobBudget(skills, parseInt(durationDays));

      return NextResponse.json({
        type: "job",
        ...budgetAnalysis,
      });
    } else {
      return NextResponse.json(
        { error: 'type must be either "freelancer" or "job"' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Pricing suggestion error:", error);
    return NextResponse.json(
      { error: "Failed to generate pricing suggestions" },
      { status: 500 }
    );
  }
}
