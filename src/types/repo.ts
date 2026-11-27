export interface CategoryDTO {
  id: string;
  slug: string;
  nameTr: string;
  nameEn: string;
  descriptionTr: string;
  icon: string;
  subcategories: string[];
  _count?: { repositories: number };
}

export interface ProjectScoreDTO {
  id: string;
  repositoryId: string;
  overallScore: number;
  codeQualityScore: number;
  documentationScore: number;
  communityScore: number;
  maintenanceScore: number;
  usefulnessScore: number;
  securityReliabilityScore: number;
  measurableMetricsJson: {
    stars: number;
    forks: number;
    openIssues: number;
    watchers: number;
    contributorsCount: number | null;
    license: string | null;
    language: string | null;
    daysSinceLastPush: number;
    repoAgeDays: number;
    readmeLengthChars: number;
    hasHomepage: boolean;
    hasTopics: boolean;
    topicCount: number;
    isArchived: boolean;
    isAbandoned: boolean;
    sizeKb: number;
  };
  aiEstimatesJson: {
    engine: string;
    modelName: string;
    rationale: {
      codeQuality: string;
      documentation: string;
      community: string;
      maintenance: string;
      usefulness: string;
      securityReliability: string;
    };
    disclaimer: string;
  };
  calculatedAt: string;
}

export interface AiAnalysisDTO {
  id: string;
  repositoryId: string;
  engine: string;
  modelName: string;
  purpose: string;
  problemSolved: string;
  usefulness: string;
  mainFeatures: string[];
  technologies: string[];
  installationDifficulty: string;
  installationSteps: string[];
  documentationQuality: string;
  codeQualityIndicators: string;
  maintenanceStatus: string;
  communityActivity: string;
  useCases: string[];
  advantages: string[];
  disadvantages: string[];
  potentialRisks: string[];
  recommendedAlternatives: string[];
  audienceFit: string[];
  commercialPotential: string;
  aiDisclaimer: string;
  generatedAt: string;
  expiresAt: string;
}

export interface RepositoryDTO {
  id: string;
  githubId: number;
  fullName: string;
  owner: string;
  name: string;
  ownerAvatarUrl: string | null;
  description: string | null;
  homepageUrl: string | null;
  htmlUrl: string;
  language: string | null;
  languagesJson: Record<string, number> | null;
  stars: number;
  forks: number;
  openIssues: number;
  watchers: number;
  contributorsCount: number | null;
  license: string | null;
  topics: string[];
  defaultBranch: string;
  sizeKb: number;
  isArchived: boolean;
  isFork: boolean;
  readmeContent?: string | null;
  createdAtGithub: string;
  updatedAtGithub: string;
  pushedAtGithub: string;
  lastSyncedAt: string;
  isAbandoned: boolean;
  abandonmentReason: string | null;
  primaryCategory: CategoryDTO | null;
  subCategory: string | null;
  secondaryTags: string[];
  scores?: ProjectScoreDTO[];
  analyses?: AiAnalysisDTO[];
}

export interface RateLimitDTO {
  limit: number;
  remaining: number;
  resetAt: string | null;
  authenticated: boolean;
  lastCheckedAt: string | null;
}

export interface AnalysisJobDTO {
  id: string;
  repositoryFullName: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  progress: number;
  forceRefresh: boolean;
  error: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}
