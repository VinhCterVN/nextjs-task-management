import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export const POST = async (req: NextRequest) => {
  const data = await req.json()
  console.log(data);

  const {name} = data
  if (!name) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }

  const team = await prisma.team.create({
    data: { name },
  })

  return NextResponse.json({ team }, { status: 201 });
}