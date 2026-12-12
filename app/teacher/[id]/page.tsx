import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { Teacher } from "@/models/Teacher";
import { Vote } from "@/models/Vote";
import { Review } from "@/models/Review";
import { me } from "@/lib/session";
import ProfileClient from "./profile-client";
import CareerAchievements from "./CareerAchievements";

export const instant = false;
type TeacherProfilePageProps = { params: Promise<{ id: string }> };

function ProfileLoading() {
  return <div className="shell" aria-live="polite"><p>Loading teacher profile...</p></div>;
}

export default function TeacherProfilePage({ params }: TeacherProfilePageProps) {
  return <Suspense fallback={<ProfileLoading />}><TeacherProfileContent params={params} /></Suspense>;
}

async function TeacherProfileContent({ params }: TeacherProfilePageProps) {
  await connection();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  try {
    await db();
    const t = await Teacher.findOne({ _id: id, isHidden: { $ne: true } }).lean();
    if (!t) notFound();
    const user = await me();
    let myVote = 0;
    if (user) {
      const vote = await Vote.findOne({ teacher: id, user: user.id }).lean();
      myVote = vote?.value ?? 0;
    }
    const fiveStarCount = await Review.countDocuments({ teacher: id, stars: 5, isHidden: { $ne: true } });
    const teacher = {
      _id: String(t._id), name: t.name, subject: t.subject, institute: t.institute, exam: t.exam,
      bio: t.bio || "", photoUrl: t.photoUrl || "", verified: Boolean(t.verified),
      isGuru: fiveStarCount >= 20, fiveStarCount,
      up: t.up || 0, down: t.down || 0, score: t.score || 0, total: t.total || 0,
      avg: t.avg || 0, ratingCount: t.ratingCount || 0, myVote,
      canEdit: Boolean(user && (String(t.createdBy) === String(user.id) || user.role === "admin")),
      previousInstitutes: (t.previousInstitutes || []).map((x:any) => ({ ...x, _id: String(x._id || "") })),
      airProduced: (t.airProduced || []).map((x:any) => ({ ...x, _id: String(x._id || "") })),
      details: {
        qualification: t.qualification || "", experienceYears: t.experienceYears || 0,
        specializations: t.specializations || [], languages: t.languages || [],
        classLevels: t.classLevels || [], teachingMode: t.teachingMode || "Both",
        achievements: t.achievements || "", city: t.city || "", state: t.state || "",
        batchInfo: t.batchInfo || "", feeInfo: t.feeInfo || "", demoUrl: t.demoUrl || "",
      },
    };
    return <><ProfileClient teacher={teacher} /><CareerAchievements teacherId={teacher._id} canEdit={teacher.canEdit} initialInstitutes={teacher.previousInstitutes} initialAIR={teacher.airProduced} /></>;
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return <div className="shell"><h2>Unable to load profile. Please try again.</h2></div>;
  }
}
