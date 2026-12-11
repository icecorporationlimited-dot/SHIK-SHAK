/* eslint-disable @typescript-eslint/no-explicit-any */
import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
export async function me(): Promise<{ id: string; name: string; role: string } | null> {
  const s = await getServerSession(authOptions);
  return (s?.user as any)?.id ? (s!.user as any) : null;
}
