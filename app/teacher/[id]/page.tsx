import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { Teacher } from "@/models/Teacher";
import { Vote } from "@/models/Vote";
import { me } from "@/lib/session";
import ProfileClient from "./profile-client";


export default async function TeacherProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isValidObjectId(id)) notFound();

  try {
    await db();

    const t = await Teacher.findById(id).lean();

    if (!t) notFound();

    const user = await me();

    let myVote = 0;

    if (user) {
      const vote = await Vote.findOne({
        teacher: id,
        user: user.id,
      }).lean();

      myVote = vote?.value ?? 0;
    }

    const userCanEdit = Boolean(user && (user.role === "admin" || String(t.createdBy) === user.id));

    const teacher = {
      _id: String(t._id),
      name: t.name,
      subject: t.subject,
      institute: t.institute,
      exam: t.exam,
      bio: t.bio || "",
      profilePhotoUrl: t.profilePhotoUrl || "",
      coverPhotoUrl: t.coverPhotoUrl || "",
      gallery: t.gallery || [],
      qualifications: t.qualifications || [],
      experienceYears: t.experienceYears || 0,
      experienceSummary: t.experienceSummary || "",
      batches: t.batches || [],
      languages: t.languages || [],
      achievements: t.achievements || [],
      canEdit: userCanEdit,
      up: t.up || 0,
      down: t.down || 0,
      score: t.score || 0,
      total: t.total || 0,
      avg: t.avg || 0,
      ratingCount: t.ratingCount || 0,
      myVote,
    };

    return <ProfileClient teacher={teacher} />;
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) {
      throw error;
    }
    return <div className="shell"><h2>Unable to load profile. Please try again.</h2></div>;
  }
}
