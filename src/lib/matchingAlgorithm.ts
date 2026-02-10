interface MatchingResult {
  skillMatchScore: number; // 0-100
  budgetMatchScore: number; // 0-100
  overallScore: number; // 0-100
  matchedSkills: string[];
  missingSkills: string[];
  reason: string;
}

/**
 * Calculate similarity between two skills
 * Uses keyword matching and common synonyms
 */
function calculateSkillSimilarity(skill1: string, skill2: string): number {
  const s1 = skill1.toLowerCase().trim();
  const s2 = skill2.toLowerCase().trim();

  if (s1 === s2) return 1.0;

  // Create word-level comparison
  const words1 = s1.split(/[\s\-_]/);
  const words2 = s2.split(/[\s\-_]/);

  let matchCount = 0;
  for (const word1 of words1) {
    if (words2.some((word2) => word2.startsWith(word1) || word1.startsWith(word2))) {
      matchCount++;
    }
  }

  const similarity = matchCount / Math.max(words1.length, words2.length);
  return similarity;
}

/**
 * Match freelancer skills with job requirements
 * Returns match score and detailed analysis
 */
export function matchSkills(
  freelancerSkills: string[],
  requiredSkills: string[]
): {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
} {
  if (requiredSkills.length === 0) {
    return {
      score: 100,
      matchedSkills: [],
      missingSkills: [],
    };
  }

  const freelancerSkillsLower = freelancerSkills.map((s) =>
    s.toLowerCase().trim()
  );

  let matchedCount = 0;
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const requiredSkill of requiredSkills) {
    let bestMatch = 0;
    let bestMatchedSkill = "";

    for (const freelancerSkill of freelancerSkillsLower) {
      const similarity = calculateSkillSimilarity(requiredSkill, freelancerSkill);
      if (similarity > bestMatch) {
        bestMatch = similarity;
        bestMatchedSkill = freelancerSkill;
      }
    }

    if (bestMatch >= 0.6) {
      matchedCount++;
      matchedSkills.push(bestMatchedSkill);
    } else {
      missingSkills.push(requiredSkill);
    }
  }

  const score = (matchedCount / requiredSkills.length) * 100;

  return {
    score,
    matchedSkills,
    missingSkills,
  };
}

/**
 * Calculate budget match score
 * Freelancer's expected rate vs job budget
 */
export function calculateBudgetMatch(
  freelancerHourlyRate: number | null,
  jobBudget: number,
  jobDuration: string
): {
  score: number;
  isAffordable: boolean;
} {
  // If freelancer hasn't set a rate, assume moderate rate (500 INR/hour)
  const rate = freelancerHourlyRate || 500;

  // Estimate hours needed based on job duration
  let estimatedHours = 160; // Default: 1 month = ~160 hours

  if (jobDuration.includes("week")) {
    const weeks = parseInt(jobDuration);
    estimatedHours = weeks * 40;
  } else if (jobDuration.includes("month")) {
    const months = parseInt(jobDuration);
    estimatedHours = months * 160;
  }

  const estimatedCost = rate * estimatedHours;

  if (estimatedCost <= jobBudget) {
    // Job budget is sufficient
    const affordabilityRatio = jobBudget / estimatedCost;
    const score = Math.min(100, affordabilityRatio * 80 + 20); // 20-100 range
    return { score, isAffordable: true };
  } else {
    // Job budget is insufficient
    const affordabilityRatio = jobBudget / estimatedCost;
    const score = affordabilityRatio * 100; // 0-100 range
    return { score, isAffordable: false };
  }
}

/**
 * Calculate experience match
 * Check if freelancer's experience is suitable for the job
 */
export function calculateExperienceMatch(
  freelancerExperienceYears: number,
  requiredSkills: string[]
): number {
  // Different skill levels require different experience
  const advancedSkills = [
    "system design",
    "machine learning",
    "devops",
    "cloud architecture",
    "leadership",
  ];

  const hasAdvancedSkills = requiredSkills.some((skill) =>
    advancedSkills.some((advanced) => skill.toLowerCase().includes(advanced))
  );

  if (hasAdvancedSkills) {
    // Advanced skills require at least 3 years of experience
    if (freelancerExperienceYears >= 3) return 100;
    if (freelancerExperienceYears >= 2) return 70;
    if (freelancerExperienceYears >= 1) return 40;
    return 20;
  } else {
    // General skills
    if (freelancerExperienceYears >= 1) return 95;
    if (freelancerExperienceYears > 0) return 60;
    return 40;
  }
}

/**
 * Main matching function
 * Combines all scoring factors into overall match
 */
export function calculateOverallMatch(
  freelancerSkills: string[],
  freelancerExperienceYears: number,
  freelancerHourlyRate: number | null,
  requiredSkills: string[],
  jobBudget: number,
  jobDuration: string
): MatchingResult {
  const skillMatch = matchSkills(freelancerSkills, requiredSkills);
  const budgetMatch = calculateBudgetMatch(
    freelancerHourlyRate,
    jobBudget,
    jobDuration
  );
  const experienceMatch = calculateExperienceMatch(
    freelancerExperienceYears,
    requiredSkills
  );

  // Weighted scoring
  const weights = {
    skill: 0.5,
    budget: 0.3,
    experience: 0.2,
  };

  const overallScore =
    skillMatch.score * weights.skill +
    budgetMatch.score * weights.budget +
    experienceMatch * weights.experience;

  // Create reason message
  let reason = "";
  if (skillMatch.score >= 80) {
    reason += "Strong skill match. ";
  } else if (skillMatch.score >= 60) {
    reason += "Good skill match with some gaps. ";
  } else {
    reason += `Skill match is low (${Math.round(skillMatch.score)}%). `;
  }

  if (budgetMatch.isAffordable) {
    reason += "Budget is suitable. ";
  } else {
    reason += "Budget might be tight. ";
  }

  if (experienceMatch >= 80) {
    reason += "Experience level is appropriate.";
  } else if (experienceMatch >= 50) {
    reason += "Some experience gaps detected.";
  }

  return {
    skillMatchScore: skillMatch.score,
    budgetMatchScore: budgetMatch.score,
    overallScore: Math.round(overallScore),
    matchedSkills: skillMatch.matchedSkills,
    missingSkills: skillMatch.missingSkills,
    reason: reason.trim(),
  };
}

/**
 * Find all matching freelancers for a job
 */
export async function findMatchesForJob(
  jobRequiredSkills: string[],
  jobBudget: number,
  jobDuration: string,
  freelancers: Array<{
    id: string;
    skills: string[];
    experienceYears: number;
    hourlyRate: number | null;
  }>
): Promise<
  Array<{
    freelancerId: string;
    matchScore: MatchingResult;
  }>
> {
  const matches = freelancers.map((freelancer) => ({
    freelancerId: freelancer.id,
    matchScore: calculateOverallMatch(
      freelancer.skills,
      freelancer.experienceYears,
      freelancer.hourlyRate,
      jobRequiredSkills,
      jobBudget,
      jobDuration
    ),
  }));

  // Sort by overall score descending
  matches.sort((a, b) => b.matchScore.overallScore - a.matchScore.overallScore);

  return matches;
}
