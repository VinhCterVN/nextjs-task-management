'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { useQuery } from '@tanstack/react-query';

export interface StaffTask {
  id: number;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate?: Date;
  project?: { 
    id: number;
    name: string;
  };
}

interface Staff {
  id: number;
  userId: string;
  name: string;
  email: string;
  imageUrl?: string;
  role: 'admin' | 'manager' | 'employee';
  createdAt: Date;
  updatedAt: Date;
  teamId?: number;
  user: {
    id: string;
    name?: string;
    email?: string;
    image?: string;
  };
  team?: {
    id: number;
    name: string;
  };
  projects: Array<{
    id: number;
    name: string;
    description: string;
  }>;
  tasks: Array<StaffTask>;
  notes: Array<{
    id: number;
    content: string;
    createdAt: Date;
  }>;
}

interface StaffContextType {
  staff: Staff | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

const StaffContext = createContext<StaffContextType | null>(null);

export function StaffProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();

  const {
    data: staff,
    error,
    isLoading,
    refetch,
  } = useQuery<Staff | null, Error>({
    queryKey: ['currentStaff', session?.user?.email],
    queryFn: async () => {
      if (status === 'loading') return null;
      if (!session?.user?.email) return null;

      const response = await fetch('/api/staff');

      if (!response.ok) {
        if (response.status === 401) throw new Error('Unauthorized');
        if (response.status === 404) throw new Error('Staff profile not found');
        throw new Error('Failed to fetch staff data');
      }

      return await response.json();
    },
    enabled: status === 'authenticated',
    refetchOnWindowFocus: false,
    retry: false,
  });

  return (
    <StaffContext.Provider
      value={{
        staff: staff ?? null,
        loading: isLoading,
        error: error ? error.message : null,
        refetch,
      }}
    >
      {children}
    </StaffContext.Provider>
  );
}

export function useStaff() {
  const context = useContext(StaffContext);
  if (!context) {
    throw new Error('useStaff must be used within a StaffProvider');
  }
  return context;
}
