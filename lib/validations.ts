import { z } from "zod";

export const STUDENT_EMAIL_DOMAIN = "@ucp.edu.pk";

const studentEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .refine((email) => email.endsWith(STUDENT_EMAIL_DOMAIN), {
    message: `Student accounts require a ${STUDENT_EMAIL_DOMAIN} email address`,
  });

const password = z.string().min(8, "Password must be at least 8 characters");

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const studentSignupSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  email: studentEmail,
  password,
  facultyId: z.coerce.number().int().positive("Select a faculty"),
});

export const employerSignupSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required"),
  website: z
    .string()
    .trim()
    .url("Enter a valid URL, e.g. https://example.com")
    .optional()
    .or(z.literal("")),
  contactPerson: z.string().trim().min(1, "Contact person is required"),
  contactPhone: z.string().trim().min(1, "Contact phone is required"),
  email: z.string().trim().toLowerCase().email("Enter a valid work email address"),
  password,
});

export const jobPostingSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required"),
    description: z.string().trim().min(1, "Description is required"),
    eligibilityCriteria: z.string().trim().optional().or(z.literal("")),
    jobType: z.enum(["job", "internship"]),
    location: z.string().trim().optional().or(z.literal("")),
    facultyId: z.coerce.number().int().positive().optional().nullable(),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date (application deadline) is required"),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after the start date",
    path: ["endDate"],
  });

export const createAdminSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password,
});
