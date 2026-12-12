import { z } from "zod";
import { SUBJECTS, EXAMS } from "@/models/Teacher";
const text = (max: number) => z.string().trim().max(max);
const photo = z.string().max(850000).refine(v => v === "" || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v), "Use JPG, PNG or WebP image.");
const institute = z.object({
 name: text(100).min(2), designation: text(80).optional().default(""), subject: text(80).optional().default(""),
 fromYear: z.number().int().min(1950).max(2100).optional(), toYear: z.number().int().min(1950).max(2100).optional(),
 currentlyWorking: z.boolean().optional().default(false)
}).strict();
const air = z.object({ exam: text(80).min(2), rank: z.number().int().min(1).max(1000000), year: z.number().int().min(1950).max(2100), studentName: text(80).optional().default(""), note: text(180).optional().default("") }).strict();
export const teacherSubmissionSchema = z.object({
 name: text(60).min(2), subject: z.enum(SUBJECTS), exam: z.enum(EXAMS), institute: text(80).min(2),
 bio: text(500).optional().default(""), photoUrl: photo.optional().default(""),
 qualification: text(300).optional().default(""), experienceYears: z.number().int().min(0).max(60).optional().default(0),
 specializations: z.array(text(60).min(1)).max(10).optional().default([]), languages: z.array(text(40).min(1)).max(8).optional().default([]),
 classLevels: z.array(text(40).min(1)).max(8).optional().default([]), teachingMode: z.enum(["Online","Offline","Both"]).optional().default("Both"),
 achievements: text(600).optional().default(""), previousInstitutes: z.array(institute).max(12).optional().default([]),
 airProduced: z.array(air).max(30).optional().default([]), city: text(60).optional().default(""), state: text(60).optional().default(""),
 batchInfo: text(300).optional().default(""), feeInfo: text(120).optional().default(""),
 demoUrl: z.union([z.literal(""), z.string().url().max(300).refine(v => /^https?:\/\//i.test(v))]).optional().default("")
}).strict();
