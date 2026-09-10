export interface FormTheme {
  primaryColor: string; // e.g. "#6366f1"
  secondaryColor: string; // e.g. "#ec4899"
  backgroundColor?: string; // e.g. "#0f172a"
  presetId?: string;
}

export interface ThankYouPopupConfig {
  enabled: boolean;
  title: string;
  message: string;
  showCtaButton: boolean;
  ctaText: string;
  ctaLink: string;
  openInNewTab?: boolean;
}

export interface FormCategory {
  id: string;
  title: string;
  description?: string;
  type?: "vote" | "mcq" | "checkbox" | "short" | "long" | "rating";
  imageUrl?: string;
  youtubeUrl?: string;
  points?: number; // e.g. 100 points
  correctCandidateId?: string; // right answer candidate id
  explanation?: string; // Did you know / explanation note
  candidates: Array<{
    id: string;
    name: string;
    imageUrl?: string;
  }>;
}

export interface FormDocument {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  bannerImageUrl: string;
  backgroundMusicUrl: string;
  allowChangeAnswers: boolean;
  createdAt: string;
  theme?: FormTheme;
  thankYouPopup?: ThankYouPopupConfig;
  isQuizMode?: boolean; // When true, enables points, right answers, instant reveal, and scorecards
  categories: FormCategory[];
}

export interface QuizQuestionResult {
  isCorrect: boolean;
  pointsAwarded: number;
  correctCandidateId?: string;
  explanation?: string;
}

export interface ResponseDocument {
  id: string; // formId_responderEmail
  formId: string;
  responderName: string;
  responderEmail: string;
  completedAnswers: Record<string, string>; // categoryId -> candidateId
  score?: number; // Total points earned in Quiz Mode
  maxScore?: number; // Max possible points in Quiz Mode
  quizBreakdown?: Record<string, QuizQuestionResult>;
  updatedAt: string;
}

export interface B2BMeetingSheetDocument {
  id: string;
  userId: string;
  spreadsheetId: string;
  title: string;
  sheetUrl: string;
  customColumns: string[];
  mappings: {
    companyName: string;
    meetingNumber: string;
    targetPartner: string;
    timeSlot: string;
    tableLocation: string;
    role: string; // Seller/Buyer/Exhibitor/etc.
  };
  createdAt: string;
  rows?: B2BMeetingRow[];
}

export interface B2BMeetingRow {
  companyName: string;
  meetingNumber: string;
  targetPartner: string;
  timeSlot: string;
  tableLocation: string;
  role: string;
  notes?: string;
}

export type TemperatureRating = "HOT" | "WARM" | "COLD";

export interface LeadDocument {
  id: string;
  name: string;
  email: string;
  company: string;
  role: string;
  scanned_by: string; // Booth staff ID or email
  scanned_at: string; // Timestamp
  crm_sync_status: "pending" | "synced" | "failed";
  temperature_rating?: TemperatureRating;
  interaction_notes?: string;
  assigned_sales_agent?: string;
}

