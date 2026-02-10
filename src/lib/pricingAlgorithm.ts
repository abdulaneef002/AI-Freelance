interface PricingAnalysis {
  suggestedMin: number;
  suggestedMax: number;
  marketAverage: number;
  rationale: string;
}

// Market rate data for Indian job market (INR/hour)
// Based on skill seniority and demand
const SKILL_RATES: Record<string, { min: number; max: number; weight: number }> =
  {
    // Frontend
    react: { min: 400, max: 1200, weight: 0.8 },
    vue: { min: 350, max: 1000, weight: 0.7 },
    angular: { min: 400, max: 1100, weight: 0.8 },
    javascript: { min: 300, max: 900, weight: 0.7 },
    typescript: { min: 350, max: 1000, weight: 0.8 },
    "next.js": { min: 500, max: 1300, weight: 0.9 },
    tailwind: { min: 300, max: 800, weight: 0.6 },

    // Backend
    nodejs: { min: 400, max: 1100, weight: 0.8 },
    python: { min: 400, max: 1200, weight: 0.8 },
    java: { min: 450, max: 1300, weight: 0.9 },
    go: { min: 500, max: 1400, weight: 0.9 },
    rust: { min: 600, max: 1500, weight: 0.9 },
    "asp.net": { min: 450, max: 1200, weight: 0.8 },

    // Databases
    sql: { min: 350, max: 1000, weight: 0.7 },
    mongodb: { min: 400, max: 1100, weight: 0.8 },
    postgresql: { min: 400, max: 1100, weight: 0.8 },
    redis: { min: 450, max: 1200, weight: 0.8 },

    // DevOps & Cloud
    docker: { min: 500, max: 1300, weight: 0.9 },
    kubernetes: { min: 600, max: 1500, weight: 0.95 },
    aws: { min: 550, max: 1400, weight: 0.95 },
    gcp: { min: 550, max: 1400, weight: 0.9 },
    azure: { min: 550, max: 1400, weight: 0.9 },

    // AI/ML
    "machine learning": { min: 650, max: 2000, weight: 1.0 },
    tensorflow: { min: 600, max: 1800, weight: 1.0 },
    pytorch: { min: 600, max: 1800, weight: 1.0 },
    nlp: { min: 650, max: 2000, weight: 1.0 },

    // Mobile
    react_native: { min: 450, max: 1200, weight: 0.8 },
    flutter: { min: 400, max: 1200, weight: 0.8 },
    swift: { min: 500, max: 1400, weight: 0.9 },
    kotlin: { min: 450, max: 1300, weight: 0.8 },

    // Other
    design: { min: 300, max: 1000, weight: 0.7 },
    leadership: { min: 800, max: 2500, weight: 1.0 },
    architecture: { min: 750, max: 2500, weight: 1.0 },
  };

// Experience level multipliers (applied to base rate)
const EXPERIENCE_MULTIPLIERS: Record<string, number> = {
  fresher: 0.6, // 0-1 year
  junior: 0.85, // 1-3 years
  mid: 1.0, // 3-6 years
  senior: 1.4, // 6-10 years
  expert: 1.8, // 10+ years
};

/**
 * Get experience level from years of experience
 */
function getExperienceLevel(
  experienceYears: number
): "fresher" | "junior" | "mid" | "senior" | "expert" {
  if (experienceYears < 1) return "fresher";
  if (experienceYears < 3) return "junior";
  if (experienceYears < 6) return "mid";
  if (experienceYears < 10) return "senior";
  return "expert";
}

/**
 * Normalize skill name for matching with skill database
 */
function normalizeSkill(skill: string): string {
  return skill.toLowerCase().replace(/[\s\-_]/g, "");
}

/**
 * Find matching skill rates
 */
function getSkillRates(skills: string[]): Array<{ skill: string; rate: { min: number; max: number; weight: number } }> {
  return skills
    .map((skill) => {
      const normalized = normalizeSkill(skill);
      for (const [key, value] of Object.entries(SKILL_RATES)) {
        if (normalizeSkill(key) === normalized) {
          return { skill, rate: value };
        }
      }
      // Default rate for unknown skills
      return {
        skill,
        rate: { min: 300, max: 800, weight: 0.5 },
      };
    });
}

/**
 * Calculate pricing based on skills and experience
 */
export function analyzePricing(
  skills: string[],
  experienceYears: number,
  currentRate?: number
): PricingAnalysis {
  if (skills.length === 0) {
    return {
      suggestedMin: 250,
      suggestedMax: 500,
      marketAverage: 350,
      rationale: "No skills specified. Please add skills to get better pricing insights.",
    };
  }

  // Get skill rates
  const skillRates = getSkillRates(skills);

  // Calculate weighted average rate
  let totalWeight = 0;
  let weightedMin = 0;
  let weightedMax = 0;

  for (const { rate } of skillRates) {
    totalWeight += rate.weight;
    weightedMin += rate.min * rate.weight;
    weightedMax += rate.max * rate.weight;
  }

  const baseMin = totalWeight > 0 ? weightedMin / totalWeight : 300;
  const baseMax = totalWeight > 0 ? weightedMax / totalWeight : 800;
  const baseAverage = (baseMin + baseMax) / 2;

  // Apply experience multiplier
  const expLevel = getExperienceLevel(experienceYears);
  const multiplier = EXPERIENCE_MULTIPLIERS[expLevel];

  const suggestedMin = Math.round(baseMin * multiplier);
  const suggestedMax = Math.round(baseMax * multiplier);
  const marketAverage = Math.round(baseAverage * multiplier);

  // Generate rationale
  let rationale = `Based on ${skills.length} skill(s) and ${experienceYears} years of experience (${expLevel} level). `;

  // Add high demand skills note
  const highDemandSkills = skills.filter(
    (skill) =>
      SKILL_RATES[normalizeSkill(skill)]?.weight >= 0.9
  );

  if (highDemandSkills.length > 0) {
    rationale += `Your ${highDemandSkills.join(", ")} skill(s) are in high demand. `;
  }

  if (currentRate) {
    if (currentRate < suggestedMin) {
      rationale += `Consider increasing your rate to ${suggestedMin}/hour to match market standards.`;
    } else if (currentRate > suggestedMax) {
      rationale += `Your rate is above market average, which may reduce job opportunities.`;
    } else {
      rationale += `Your current rate is competitive.`;
    }
  }

  return {
    suggestedMin,
    suggestedMax,
    marketAverage,
    rationale,
  };
}

/**
 * Calculate job budget analysis
 */
export function analyzeJobBudget(
  requiredSkills: string[],
  durationDays: number
): {
  estimatedBudget: number;
  budgetRange: { min: number; max: number };
  rationale: string;
} {
  const skillRates = getSkillRates(requiredSkills);

  // Calculate weighted average
  let totalWeight = 0;
  let weightedRate = 0;

  for (const { rate } of skillRates) {
    totalWeight += rate.weight;
    weightedRate += ((rate.min + rate.max) / 2) * rate.weight;
  }

  const avgRate = totalWeight > 0 ? weightedRate / totalWeight : 500;

  // Estimate hours: ~8 hours per day
  const estimatedHours = durationDays * 8;
  const estimatedBudget = Math.round(avgRate * estimatedHours);

  // Budget range: ±20%
  const minBudget = Math.round(estimatedBudget * 0.8);
  const maxBudget = Math.round(estimatedBudget * 1.2);

  const rationale = `For ${durationDays} days with ${requiredSkills.length} required skill(s), estimated ${estimatedHours} hours of work. Budget should accommodate freelancer rates of approximately ${Math.round(avgRate)}/hour.`;

  return {
    estimatedBudget,
    budgetRange: { min: minBudget, max: maxBudget },
    rationale,
  };
}

/**
 * Get suggested rate for a freelancer based on profile
 */
export function getSuggestedRate(
  skills: string[],
  experienceYears: number
): number {
  const pricing = analyzePricing(skills, experienceYears);
  return Math.round((pricing.suggestedMin + pricing.suggestedMax) / 2);
}
