export type TeacherDetails = {
  qualification: string; experienceYears: number; specializations: string[];
  languages: string[]; classLevels: string[]; teachingMode: "Online" | "Offline" | "Both";
  achievements: string; city: string; state: string; batchInfo: string; feeInfo: string; demoUrl: string;
};
export type T = { _id: string; name: string; subject: string; institute: string; exam: string; bio: string; photoUrl?: string; verified?: boolean; isGuru?: boolean; fiveStarCount?: number;
  up: number; down: number; score: number; total: number; avg: number; ratingCount: number; myVote: number } & Partial<TeacherDetails>;
export type R = { id: string; name: string; stars: number; text: string; createdAt: string; mine: boolean };
