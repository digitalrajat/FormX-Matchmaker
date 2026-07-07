export interface FormDocument {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  bannerImageUrl: string;
  backgroundMusicUrl: string;
  allowChangeAnswers: boolean;
  createdAt: string;
  categories: Array<{
    id: string;
    title: string;
    description?: string;
    candidates: Array<{
      id: string;
      name: string;
      imageUrl?: string;
    }>;
  }>;
}

export interface ResponseDocument {
  id: string; // formId_responderEmail
  formId: string;
  responderName: string;
  responderEmail: string;
  completedAnswers: Record<string, string>; // categoryId -> candidateId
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

