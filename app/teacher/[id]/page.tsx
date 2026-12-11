import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { Teacher } from "@/models/Teacher";
import { Vote } from "@/models/Vote";
import { me } from "@/lib/session";
import ProfileClient from "./profile-client";

export const instant = false;

type TeacherProfilePageProps = {
  params: Promise<{ id: string }>;
};

function ProfileLoading() {
  return (
    <div className="shell" aria-live="polite">
      <p>Loading teacher profile...</p>
    </div>
  );
}

export default function TeacherProfilePage({ params }: TeacherProfilePageProps) {
  return (
    <Suspense fallback={<ProfileLoading />}>
      <TeacherProfileContent params={params} />
    </Suspense>
  );
}

async function TeacherProfileContent({ params }: TeacherProfilePageProps) {
  await connection();
  const { id } = await params;

  if (!isValidObjectId(id)) notFound();

  try {
    await db();

    const t = await Teacher.findById(id).select("-createdBy").lean();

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

    const teacher = {
      _id: String(t._id),
      name: t.name,
      subject: t.subject,
      institute: t.institute,
      exam: t.exam,
      bio: t.bio || "",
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
    return (
      <div className="shell">
        <h2>Unable to load profile. Please try again.</h2>
      </div>
    );
  }
}
