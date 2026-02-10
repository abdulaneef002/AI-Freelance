import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { extractTokenFromHeader, verifyToken } from "@/lib/auth";

// GET /api/dashboard - Get dashboard data for current user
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

    const user = await db.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.role === "EMPLOYER") {
      return await getEmployerDashboard(payload.userId);
    } else {
      return await getFreelancerDashboard(payload.userId);
    }
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}

async function getEmployerDashboard(employerId: string) {
  try {
    // Get employer's jobs
    const jobs = await db.job.findMany({
      where: { employerId },
      include: {
        applications: true,
        matches: {
          include: {
            freelancer: {
              include: {
                user: {
                  select: { name: true, email: true },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Get statistics
    const totalJobs = jobs.length;
    const openJobs = jobs.filter((j) => j.status === "OPEN").length;
    const completedJobs = jobs.filter((j) => j.status === "COMPLETED").length;

    const allMatches = jobs.flatMap((j) => j.matches);
    const totalMatches = allMatches.length;
    const mutualMatches = allMatches.filter(
      (m) => m.status === "MUTUALLY_ACCEPTED"
    ).length;

    // Calculate total budget posted
    const totalBudget = jobs.reduce((sum, job) => sum + job.budget, 0);

    // Get recent matches
    const recentMatches = await db.match.findMany({
      where: { employerId },
      include: {
        job: { select: { title: true } },
        freelancer: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    // Get conversations (messages)
    const conversations = await db.match.findMany({
      where: {
        employerId,
        status: "MUTUALLY_ACCEPTED",
      },
      include: {
        job: { select: { title: true } },
        freelancer: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
      },
    });

    // Get employer details
    const employer = await db.user.findUnique({
      where: { id: employerId },
      select: { name: true, email: true }
    });

    return NextResponse.json({
      user: {
        name: employer?.name,
        email: employer?.email,
        role: "EMPLOYER",
      },
      stats: {
        totalJobs,
        openJobs,
        completedJobs,
        totalMatches,
        mutualMatches,
        totalBudget,
      },
      jobs: jobs.map((job) => ({
        id: job.id,
        title: job.title,
        status: job.status,
        budget: job.budget,
        duration: job.duration,
        skills: JSON.parse(job.skills),
        matchCount: job.matches.length,
        createdAt: job.createdAt,
      })),
      recentMatches: recentMatches.map((match) => ({
        id: match.id,
        jobTitle: match.job.title,
        freelancerName: match.freelancer.user.name,
        freelancerEmail: match.freelancer.user.email,
        status: match.status,
        matchScore: match.overallScore,
        createdAt: match.createdAt,
      })),
      activeConversations: conversations.length,
      conversations: conversations.map((match) => ({
        matchId: match.id,
        jobTitle: match.job.title,
        freelancerName: match.freelancer.user.name,
        freelancerEmail: match.freelancer.user.email,
      })),
    });
  } catch (error) {
    console.error("Employer dashboard error:", error);
    throw error;
  }
}

async function getFreelancerDashboard(userId: string) {
  try {
    const freelancer = await db.freelancer.findUnique({
      where: { userId },
      include: {
        resumes: true,
        jobApplications: {
          include: {
            job: true,
          },
        },
        matchesAsFreelancer: {
          include: {
            job: { select: { title: true, budget: true } },
            employer: {
              select: { name: true, email: true },
            },
          },
        },
        jobHistory: {
          include: {
            job: { select: { title: true } },
          },
        },
      },
    });

    if (!freelancer) {
      return NextResponse.json(
        { error: "Freelancer profile not found" },
        { status: 404 }
      );
    }

    const user = await db.user.findUnique({
      where: { id: userId },
    });

    // Calculate statistics
    const totalMatches = freelancer.matchesAsFreelancer.length;
    const acceptedMatches = freelancer.matchesAsFreelancer.filter(
      (m) => m.status === "MUTUALLY_ACCEPTED"
    ).length;

    const totalEarnings = freelancer.jobHistory.reduce(
      (sum, job) => sum + job.actualRate,
      0
    );

    // Parse skills
    const skills = JSON.parse(freelancer.skills || "[]");
    const education = JSON.parse(freelancer.education || "[]");
    const projects = JSON.parse(freelancer.projects || "[]");

    // Get active conversations
    const conversations = await db.match.findMany({
      where: {
        freelancerId: freelancer.id,
        status: "MUTUALLY_ACCEPTED",
      },
      include: {
        job: { select: { title: true } },
        employer: {
          select: { name: true, email: true },
        },
      },
    });

    return NextResponse.json({
      user: {
        name: user?.name,
        email: user?.email,
        role: "FREELANCER",
      },
      profile: {
        skills,
        experienceYears: freelancer.experienceYears,
        hourlyRate: freelancer.hourlyRate,
        bio: freelancer.bio,
        location: user?.location,
        resumesUploaded: freelancer.resumes.length,
        lastResumeUpdate: freelancer.aiExtractedAt,
        education,
        projects,
      },
      stats: {
        totalMatches,
        acceptedMatches,
        completedJobs: freelancer.completedJobs,
        totalEarnings,
        avgRating:
          freelancer.jobHistory.length > 0
            ? freelancer.jobHistory.reduce(
                (sum, job) => sum + (job.rating || 0),
                0
              ) / freelancer.jobHistory.length
            : 0,
      },
      matches: freelancer.matchesAsFreelancer.map((match) => ({
        id: match.id,
        jobTitle: match.job.title,
        jobBudget: match.job.budget,
        employerName: match.employer.name,
        status: match.status,
        matchScore: match.overallScore,
        skillMatchScore: match.skillMatchScore,
        budgetMatchScore: match.budgetMatchScore,
        createdAt: match.createdAt,
      })),
      jobHistory: freelancer.jobHistory.map((job) => ({
        id: job.id,
        jobTitle: job.job.title,
        rate: job.actualRate,
        duration: job.actualDuration,
        rating: job.rating,
        review: job.review,
        completedAt: job.completedAt,
      })),
      resumes: freelancer.resumes.map((resume) => ({
        id: resume.id,
        fileName: resume.fileName,
        uploadedAt: resume.uploadedAt,
        skills: JSON.parse(resume.skills || "[]"),
      })),
      activeConversations: conversations.length,
      conversations: conversations.map((match) => ({
        matchId: match.id,
        jobTitle: match.job.title,
        employerName: match.employer.name,
        employerEmail: match.employer.email,
      })),
    });
  } catch (error) {
    console.error("Freelancer dashboard error:", error);
    throw error;
  }
}
