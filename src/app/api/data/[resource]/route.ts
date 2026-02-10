import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { extractTokenFromHeader, verifyToken } from "@/lib/auth";

// GET /api/data/:resource - View stored data in database
export async function GET(
  request: NextRequest,
  { params }: { params: { resource: string } }
) {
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

    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");
    const resource = params.resource.toLowerCase();

    switch (resource) {
      case "users":
        return await getUsers(payload.userId, limit, offset);

      case "freelancers":
        return await getFreelancers(payload.userId, limit, offset);

      case "jobs":
        return await getJobs(payload.userId, limit, offset);

      case "resumes":
        return await getResumes(payload.userId, limit, offset);

      case "matches":
        return await getMatches(payload.userId, limit, offset);

      case "messages":
        return await getMessages(payload.userId, limit, offset);

      case "jobhistory":
      case "job-history":
        return await getJobHistory(payload.userId, limit, offset);

      default:
        return NextResponse.json(
          { error: "Invalid resource type" },
          { status: 404 }
        );
    }
  } catch (error) {
    console.error("Data retrieval error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve data" },
      { status: 500 }
    );
  }
}

async function getUsers(userId: string, limit: number, offset: number) {
  try {
    // Only allow users to view their own data (unless they're admin)
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // For now, users can only view their own profile
    return NextResponse.json({
      resource: "users",
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        location: user.location,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      total: 1,
    });
  } catch (error) {
    console.error("Get users error:", error);
    throw error;
  }
}

async function getFreelancers(userId: string, limit: number, offset: number) {
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.role !== "FREELANCER") {
      return NextResponse.json(
        { error: "Only freelancers can view freelancer data" },
        { status: 403 }
      );
    }

    const freelancer = await db.freelancer.findUnique({
      where: { userId },
      include: {
        user: true,
      },
    });

    if (!freelancer) {
      return NextResponse.json(
        { error: "Freelancer profile not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      resource: "freelancers",
      data: {
        id: freelancer.id,
        userId: freelancer.userId,
        email: freelancer.user.email,
        name: freelancer.user.name,
        skills: JSON.parse(freelancer.skills || "[]"),
        experienceYears: freelancer.experienceYears,
        education: JSON.parse(freelancer.education || "[]"),
        projects: JSON.parse(freelancer.projects || "[]"),
        hourlyRate: freelancer.hourlyRate,
        bio: freelancer.bio,
        completedJobs: freelancer.completedJobs,
        totalEarnings: freelancer.totalEarnings,
        aiExtractedAt: freelancer.aiExtractedAt,
        createdAt: freelancer.createdAt,
        updatedAt: freelancer.updatedAt,
      },
      total: 1,
    });
  } catch (error) {
    console.error("Get freelancers error:", error);
    throw error;
  }
}

async function getJobs(userId: string, limit: number, offset: number) {
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let whereClause: any = {};

    // Employers see their own jobs, freelancers see all open jobs
    if (user.role === "EMPLOYER") {
      whereClause.employerId = userId;
    } else {
      whereClause.status = "OPEN";
    }

    const jobs = await db.job.findMany({
      where: whereClause,
      include: {
        employer: {
          select: { name: true, email: true },
        },
      },
      take: limit,
      skip: offset,
      orderBy: { createdAt: "desc" },
    });

    const total = await db.job.count({
      where: whereClause,
    });

    return NextResponse.json({
      resource: "jobs",
      data: jobs.map((job) => ({
        id: job.id,
        title: job.title,
        status: job.status,
        skills: JSON.parse(job.skills),
        budget: job.budget,
        duration: job.duration,
        jobType: job.jobType,
        location: job.location,
        employer: job.employer,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
      })),
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Get jobs error:", error);
    throw error;
  }
}

async function getResumes(userId: string, limit: number, offset: number) {
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.role !== "FREELANCER") {
      return NextResponse.json(
        { error: "Only freelancers can view resumes" },
        { status: 403 }
      );
    }

    const freelancer = await db.freelancer.findUnique({
      where: { userId },
    });

    if (!freelancer) {
      return NextResponse.json(
        { error: "Freelancer profile not found" },
        { status: 404 }
      );
    }

    const resumes = await db.resume.findMany({
      where: { freelancerId: freelancer.id },
      take: limit,
      skip: offset,
      orderBy: { uploadedAt: "desc" },
    });

    const total = await db.resume.count({
      where: { freelancerId: freelancer.id },
    });

    return NextResponse.json({
      resource: "resumes",
      data: resumes.map((resume) => ({
        id: resume.id,
        fileName: resume.fileName,
        fileUrl: resume.fileUrl,
        fileSize: resume.fileSize,
        fileType: resume.fileType,
        skills: JSON.parse(resume.skills || "[]"),
        experience: JSON.parse(resume.experience || "[]"),
        education: JSON.parse(resume.education || "[]"),
        projects: JSON.parse(resume.projects || "[]"),
        uploadedAt: resume.uploadedAt,
      })),
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Get resumes error:", error);
    throw error;
  }
}

async function getMatches(userId: string, limit: number, offset: number) {
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let whereClause: any = {};

    if (user.role === "EMPLOYER") {
      whereClause.employerId = userId;
    } else {
      const freelancer = await db.freelancer.findUnique({
        where: { userId },
      });

      if (!freelancer) {
        return NextResponse.json(
          { error: "Freelancer profile not found" },
          { status: 404 }
        );
      }

      whereClause.freelancerId = freelancer.id;
    }

    const matches = await db.match.findMany({
      where: whereClause,
      include: {
        job: { select: { title: true, budget: true } },
        freelancer: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
        employer: {
          select: { name: true, email: true },
        },
      },
      take: limit,
      skip: offset,
      orderBy: { createdAt: "desc" },
    });

    const total = await db.match.count({
      where: whereClause,
    });

    return NextResponse.json({
      resource: "matches",
      data: matches.map((match) => ({
        id: match.id,
        jobTitle: match.job.title,
        jobBudget: match.job.budget,
        freelancerName: match.freelancer.user.name,
        freelancerEmail: match.freelancer.user.email,
        employerName: match.employer.name,
        employerEmail: match.employer.email,
        skillMatchScore: match.skillMatchScore,
        budgetMatchScore: match.budgetMatchScore,
        overallScore: match.overallScore,
        status: match.status,
        createdAt: match.createdAt,
        updatedAt: match.updatedAt,
      })),
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Get matches error:", error);
    throw error;
  }
}

async function getMessages(userId: string, limit: number, offset: number) {
  try {
    const messages = await db.message.findMany({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      include: {
        sender: { select: { name: true, email: true } },
        receiver: { select: { name: true, email: true } },
      },
      take: limit,
      skip: offset,
      orderBy: { createdAt: "desc" },
    });

    const total = await db.message.count({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
    });

    return NextResponse.json({
      resource: "messages",
      data: messages.map((msg) => ({
        id: msg.id,
        content: msg.content,
        sender: msg.sender,
        receiver: msg.receiver,
        matchId: msg.matchId,
        read: msg.read,
        createdAt: msg.createdAt,
      })),
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Get messages error:", error);
    throw error;
  }
}

async function getJobHistory(userId: string, limit: number, offset: number) {
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.role !== "FREELANCER") {
      return NextResponse.json(
        { error: "Only freelancers have job history" },
        { status: 403 }
      );
    }

    const freelancer = await db.freelancer.findUnique({
      where: { userId },
    });

    if (!freelancer) {
      return NextResponse.json(
        { error: "Freelancer profile not found" },
        { status: 404 }
      );
    }

    const jobHistory = await db.jobHistory.findMany({
      where: { freelancerId: freelancer.id },
      include: {
        job: { select: { title: true } },
      },
      take: limit,
      skip: offset,
      orderBy: { completedAt: "desc" },
    });

    const total = await db.jobHistory.count({
      where: { freelancerId: freelancer.id },
    });

    return NextResponse.json({
      resource: "job-history",
      data: jobHistory.map((history) => ({
        id: history.id,
        jobTitle: history.job.title,
        actualRate: history.actualRate,
        actualDuration: history.actualDuration,
        rating: history.rating,
        review: history.review,
        completedAt: history.completedAt,
      })),
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Get job history error:", error);
    throw error;
  }
}
