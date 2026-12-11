import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { Teacher } from "@/models/Teacher";
import { Vote } from "@/models/Vote";
import { me } from "@/lib/session";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid teacher ID" },
        { status: 400 }
      );
    }

    await db();

    const teacher = await Teacher.findById(id).select("-createdBy").lean();

    if (!teacher) {
      return NextResponse.json(
        { error: "Teacher not found" },
        { status: 404 }
      );
    }

    const user = await me();
    let myVote = 0;

    if (user) {
      const vote = await Vote.findOne({
        teacher: id,
        user: user.id,
      }).lean();

      myVote = vote?.value ?? 0;
    }

    return NextResponse.json({
      ...teacher,
      _id: String(teacher._id),
      myVote,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load teacher profile" },
      { status: 500 }
    );
  }
}
