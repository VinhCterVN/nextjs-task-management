'use client';

import { useCurrentStaff } from '@/hooks/use-current-staff';
import { CreateStaffCard } from '@/components/admin/create-staff-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Users, Shield, UserCheck, User, Mail, Calendar, AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

interface StaffMember {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'employee';
  imageUrl?: string;
  teamId?: number;
  team?: {
    id: number;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

export default function StaffManagementPage() {
  const { isAdmin, staffName } = useCurrentStaff();

  const {
    data: allStaff,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['all-staff'],
    queryFn: async () => {
      const response = await fetch('/api/staff/all');
      if (!response.ok) {
        throw new Error('Failed to fetch staff');
      }
      return response.json();
    },
    enabled: isAdmin,
  });

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-red-600 mb-2">Access Denied</h2>
          <p className="text-gray-600">You need admin privileges to access this page.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Users className="w-8 h-8 animate-spin mx-auto mb-2" />
          <p>Loading staff members...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-red-600 mb-2">Error Loading Staff</h2>
          <p className="text-gray-600 mb-4">Failed to load staff members.</p>
          <Button onClick={() => refetch()} variant="outline">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const staffMembers: StaffMember[] = allStaff || [];
  const adminCount = staffMembers.filter((s) => s.role === 'admin').length;
  const managerCount = staffMembers.filter((s) => s.role === 'manager').length;
  const employeeCount = staffMembers.filter((s) => s.role === 'employee').length;

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return <Shield className="w-4 h-4" />;
      case 'manager':
        return <UserCheck className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getRoleVariant = (role: string) => {
    switch (role) {
      case 'admin':
        return 'destructive' as const;
      case 'manager':
        return 'default' as const;
      default:
        return 'secondary' as const;
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Staff Management</h1>
          <p className="text-gray-600 mt-1">Manage your team members and their roles</p>
        </div>
        <CreateStaffCard />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Users className="w-8 h-8 mx-auto mb-2 text-blue-600" />
            <div className="text-2xl font-bold">{staffMembers.length}</div>
            <div className="text-sm text-gray-600">Total Staff</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <Shield className="w-8 h-8 mx-auto mb-2 text-red-600" />
            <div className="text-2xl font-bold">{adminCount}</div>
            <div className="text-sm text-gray-600">Admins</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <UserCheck className="w-8 h-8 mx-auto mb-2 text-green-600" />
            <div className="text-2xl font-bold">{managerCount}</div>
            <div className="text-sm text-gray-600">Managers</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <User className="w-8 h-8 mx-auto mb-2 text-gray-600" />
            <div className="text-2xl font-bold">{employeeCount}</div>
            <div className="text-sm text-gray-600">Employees</div>
          </CardContent>
        </Card>
      </div>

      {/* Staff List */}
      <Card>
        <CardHeader>
          <CardTitle>All Staff Members</CardTitle>
        </CardHeader>
        <CardContent>
          {staffMembers.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No Staff Members</h3>
              <p className="text-gray-500">Get started by creating your first staff member.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {staffMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <div className="flex items-center space-x-4">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={member.imageUrl || '/placeholder.svg'} />
                      <AvatarFallback>
                        {member.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </AvatarFallback>
                    </Avatar>

                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold">{member.name}</h3>
                        <Badge
                          variant={getRoleVariant(member.role)}
                          className="flex items-center space-x-1"
                        >
                          {getRoleIcon(member.role)}
                          <span>{member.role.toUpperCase()}</span>
                        </Badge>
                      </div>

                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <div className="flex items-center space-x-1">
                          <Mail className="w-3 h-3" />
                          <span>{member.email}</span>
                        </div>

                        {member.team && (
                          <div className="flex items-center space-x-1">
                            <Users className="w-3 h-3" />
                            <span>{member.team.name}</span>
                          </div>
                        )}

                        <div className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3" />
                          <span>Joined {new Date(member.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
