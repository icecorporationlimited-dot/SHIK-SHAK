import { z } from "zod";
import { SUBJECTS, EXAMS } from "@/models/Teacher";
const text = (max: number) => z.string().trim().max(max);
const stringList = (items: number, length: number) => z.array(z.string().trim().min(1).max(length)).max(items);
const institute = z.object({
  name: text(100).min(2), designation: text(80).optional().default(""),
  subject: text(80).optional().default(""), fromYear: z.number().int().min(1950).max(2100).optional(),
  toYear: z.number().int().min(1950).max(2100).optional(), currentlyWorking: z.boolean().optional().default(false),
}).strict().superRefine((v, ctx) => { if (v.fromYear && v.toYear && v.toYear < v.fromYear) ctx.addIssue({code:"custom",message:"End year cannot be earlier than start year.",path:["toYear"]}); });
const air = z.object({
  exam: text(80).min(2), rank: z.number().int().min(1).max(1000000),
  year: z.number().int().min(1950).max(2100), studentName: text(80).optional().default(""), note: text(180).optional().default(""),
}).strict();
export const profileSuggestionChanges = z.object({
  name: text(60).min(2).optional(), subject: z.enum(SUBJECTS).optional(), exam: z.enum(EXAMS).optional(),
  institute: text(80).min(2).optional(), bio: text(500).optional(), qualification: text(300).optional(),
  experienceYears: z.number().int().min(0).max(60).optional(),
  specializations: stringList(10,60).optional(), languages: stringList(8,40).optional(),
  classLevels: stringList(8,40).optional(), teachingMode: z.enum(["Online","Offline","Both"]).optional(),
  achievements: text(600).optional(), previousInstitutes: z.array(institute).max(12).optional(),
  airProduced: z.array(air).max(30).optional(), city: text(60).optional(), state: text(60).optional(),
  batchInfo: text(300).optional(), feeInfo: text(120).optional(),
  demoUrl: z.union([z.literal(""), z.string().url().max(300).refine(v => /^https?:\\/\\//i.test(v))]).optional(),
}).strict().refine(v => Object.keys(v).length > 0, { message: "At least one field is required." });
