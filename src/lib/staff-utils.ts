import { prisma } from '@/lib/db';
import { Role } from '@prisma/client';

export interface CreateStaffData {
  name: string;
  email: string;
  userId: string;
  role?: Role;
  teamId?: number | null;
  imageUrl?: string | null;
}

export interface StaffDefaults {
  role: Role;
  teamId: number | null;
  imageUrl: string | null;
}

/**
 * Get default values for a new staff member
 */
export function getStaffDefaults(): StaffDefaults {
  return {
    role: 'employee', // Default role for new staff
    teamId: null, // Not assigned to any team initially
    imageUrl: null, // No profile image initially
  };
}

/**
 * Create a new staff member with default values
 */
export async function createStaffWithDefaults(data: CreateStaffData) {
  const defaults = getStaffDefaults();

  return await prisma.staff.create({
    data: {
      name: data.name,
      email: data.email,
      userId: data.userId,
      role: data.role || defaults.role,
      teamId: data.teamId !== undefined ? data.teamId : defaults.teamId,
      imageUrl: data.imageUrl !== undefined ? data.imageUrl : defaults.imageUrl,
    },
  });
}

/**
 * Create user and staff in a single transaction
 */
export async function createUserWithStaff(
  userData: {
    name: string;
    email: string;
    passwordHash: string;
    imageUrl?: string | null;
  },
  staffData?: Partial<CreateStaffData>
) {
  return await prisma.$transaction(async (tx) => {
    // Create the user
    const user = await tx.user.create({
      data: {
        name: userData.name,
        email: userData.email,
        passwordHash: userData.passwordHash,
        image: userData.imageUrl !== undefined ? userData.imageUrl : null,
      },
    });

    // Create the staff record with defaults
    const defaults = getStaffDefaults();
    const staff = await tx.staff.create({
      data: {
        name: userData.name,
        email: userData.email,
        userId: user.id,
        role: staffData?.role || defaults.role,
        teamId: staffData?.teamId !== undefined ? staffData.teamId : defaults.teamId,
        imageUrl: staffData?.imageUrl !== undefined ? staffData.imageUrl : defaults.imageUrl,
      },
    });

    return { user, staff };
  });
}

/**
 * Update staff role (for admin use)
 */
export async function updateStaffRole(staffId: number, newRole: Role) {
  return await prisma.staff.update({
    where: { id: staffId },
    data: { role: newRole },
  });
}

/**
 * Assign staff to a team
 */
export async function assignStaffToTeam(staffId: number, teamId: number) {
  return await prisma.staff.update({
    where: { id: staffId },
    data: { teamId },
  });
}

/**
 * Remove staff from team
 */
export async function removeStaffFromTeam(staffId: number) {
  return await prisma.staff.update({
    where: { id: staffId },
    data: { teamId: null },
  });
}
