import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { GET as authOptions } from '@/app/api/auth/[...nextauth]/route';
import { Role, Staff } from '@prisma/client';
import { Session } from 'next-auth';

export const PUT = async (req: NextRequest) => {
  try {
    const session: Session | null = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { staffId, updates } = await req.json();

    if (!staffId) {
      return NextResponse.json({ error: 'Staff ID is required' }, { status: 400 });
    }

    // Get current staff to check permissions
    const currentStaff = await prisma.staff.findUnique({
      where: { email: session.user.email },
    });

    if (!currentStaff) {
      return NextResponse.json({ error: 'Staff not found' }, { status: 404 });
    }

    // Check if user can update this staff record
    const canUpdate =
      currentStaff.role === 'admin' ||
      currentStaff.id === staffId ||
      (currentStaff.role === 'manager' && updates.role !== 'admin');

    if (!canUpdate) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Validate role if being updated
    if (updates.role) {
      const validRoles: Role[] = ['admin', 'manager', 'employee'];
      if (!validRoles.includes(updates.role)) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      }
    }

    // Prepare update data
    const updateData: Partial<Staff> = {};

    if (updates.name) updateData.name = updates.name;
    if (updates.email) updateData.email = updates.email;
    if (updates.role) updateData.role = updates.role;
    if (updates.teamId !== undefined) updateData.teamId = updates.teamId;
    if (updates.imageUrl !== undefined) updateData.imageUrl = updates.imageUrl;

    // Update staff record
    const updatedStaff = await prisma.staff.update({
      where: { id: staffId },
      data: updateData,
      include: {
        user: true
      },
    });

    return NextResponse.json({
      message: 'Staff updated successfully',
      staff: {
        id: updatedStaff.id,
        name: updatedStaff.name,
        email: updatedStaff.email,
        role: updatedStaff.role,
        teamId: updatedStaff.teamId,
        teamName: updatedStaff.teamId ? (await prisma.team.findUnique({ where: { id: updatedStaff.teamId } }))?.name : null,
        imageUrl: updatedStaff.imageUrl,
        createdAt: updatedStaff.createdAt,
        updatedAt: updatedStaff.updatedAt,
      },
    });
  } catch (error) {
    console.error('Error updating staff:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
};
