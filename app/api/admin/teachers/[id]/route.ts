import {NextResponse} from "next/server";
import {isValidObjectId} from "mongoose";
import {z} from "zod";
import {db} from "@/lib/db";
import {me} from "@/lib/session";
import {Teacher} from "@/models/Teacher";
const photo=z.string().max(850000).refine(v=>v===""||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v));
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){
 const user=await me();if(!user||user.role!=="admin")return NextResponse.json({error:"Admin access required."},{status:403});
 const {id}=await params;if(!isValidObjectId(id))return NextResponse.json({error:"Invalid teacher ID."},{status:400});
 const body=z.object({verified:z.boolean().optional(),photoUrl:photo.optional()}).strict().refine(v=>v.verified!==undefined||v.photoUrl!==undefined).safeParse(await req.json().catch(()=>null));
 if(!body.success)return NextResponse.json({error:"Invalid teacher update. Photo must be JPG, PNG or WebP."},{status:400});
 await db();const set:Record<string,unknown>={};
 if(body.data.verified!==undefined){set.verified=body.data.verified;set.verifiedAt=body.data.verified?new Date():null;set.verifiedBy=body.data.verified?user.id:null;}
 if(body.data.photoUrl!==undefined)set.photoUrl=body.data.photoUrl;
 const teacher=await Teacher.findByIdAndUpdate(id,{$set:set},{new:true,runValidators:true}).select("_id verified verifiedAt photoUrl").lean();
 if(!teacher)return NextResponse.json({error:"Teacher not found."},{status:404});
 return NextResponse.json({ok:true,teacher:{_id:String(teacher._id),verified:teacher.verified,verifiedAt:teacher.verifiedAt,photoUrl:teacher.photoUrl}});
}