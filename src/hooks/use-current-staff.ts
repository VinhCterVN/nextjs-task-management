'use client';

import { StaffTask, useStaff } from '@/contexts/staff-context';

export function useCurrentStaff() {
  const { staff, loading, error, refetch } = useStaff();

  const setStaffTasks = (tasks: StaffTask[]) => {
    if (staff) {
      staff.tasks = tasks
    }
  };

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
    setStaffTasks,
  };
}
