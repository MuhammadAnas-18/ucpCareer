export type Role = "student" | "employer" | "admin";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type JobType = "job" | "internship";

export type Faculty = {
  id: number;
  name: string;
};

export type Profile = {
  id: string;
  role: Role;
  full_name: string | null;
  faculty_id: number | null;
  created_at: string;
};

export type Employer = {
  id: number;
  user_id: string;
  company_name: string;
  website: string | null;
  contact_person: string | null;
  contact_phone: string | null;
  status: ApprovalStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type JobPosting = {
  id: number;
  employer_id: number;
  title: string;
  description: string;
  eligibility_criteria: string | null;
  job_type: JobType;
  location: string | null;
  faculty_id: number | null;
  start_date: string;
  end_date: string;
  status: ApprovalStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type Application = {
  id: number;
  student_id: string;
  job_posting_id: number;
  resume_path: string;
  ats_score: number | null;
  matched_keywords: string[] | null;
  missing_keywords: string[] | null;
  ats_suggestions: string[] | null;
  applied_at: string;
};

export type AtsResult = {
  ats_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  suggestions: string[];
};
