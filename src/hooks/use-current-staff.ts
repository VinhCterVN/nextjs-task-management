'use client';

import { useStaff } from '@/contexts/staff-context';

export function useCurrentStaff() {
  const { staff, loading, error, refetch } = useStaff();

  return {
    staff,
    loading,
    error,
    refetch,
    isAdmin: staff?.role === 'admin',
    isManager: staff?.role === 'manager',
    isEmployee: staff?.role === 'employee',
    staffName: staff?.name,
    staffEmail: staff?.email,
    staffImage: staff?.imageUrl || staff?.user.image,
    staffId: staff?.id,
    teamId: staff?.teamId,
    teamName: staff?.team?.name,
    projects: staff?.projects || [],
    tasks: staff?.tasks || [],
    notes: staff?.notes || [],
  };
}
