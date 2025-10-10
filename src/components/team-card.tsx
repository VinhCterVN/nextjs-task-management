'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, UserPlus, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

type TeamMember = {
  id: number;
  name: string;
  imageUrl?: string | null;
  role: 'admin' | 'manager' | 'employee';
};

type Team = {
  id: number;
  name: string;
  staff: TeamMember[];
  hasJoined: boolean;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
};

interface TeamCardProps {
  team: Team;
  onTeamUpdate: () => void;
}

const ROLE_COLORS = {
  admin: 'bg-red-100 text-red-800',
  manager: 'bg-blue-100 text-blue-800',
  employee: 'bg-green-100 text-green-800',
} as const;

export default function TeamCard({ team, onTeamUpdate }: TeamCardProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleJoinTeam = async () => {
    setIsLoading(true);
    try {
      const response = await axios.post('/api/team/join', { teamId: team.id });
			if (response.status === 200) {
        toast.success('Successfully joined the team!');
        onTeamUpdate();
      }
    } catch (error) {
      let message = 'Failed to join team';
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        message = error.response.data.error;
      }
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLeaveTeam = async () => {
    setIsLoading(true);
    try {
      const response = await axios.post('/api/team/leave');
      if (response.status === 200) {
        toast.success('Successfully left the team!');
        onTeamUpdate();
      }
    } catch (error) {
      let message = 'Failed to leave team';
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        message = error.response.data.error;
      }
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="h-full hover:shadow-lg transition-shadow duration-200 dark:bg-slate-800">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-1">{team.name}</CardTitle>
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-300">
              <Users className="w-4 h-4" />
              <span>
                {team.memberCount} member{team.memberCount !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Members Preview */}
        {team.staff.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300	 mb-2">Members</h4>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {team.staff.slice(0, 3).map((member) => (
                <div key={member.id} className="flex items-center gap-2">
                  <Avatar className="w-6 h-6">
                    <AvatarImage src={member.imageUrl || undefined} />
                    <AvatarFallback className="text-xs">
                      {member.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm text-gray-700 dark:text-gray-300 flex-1 truncate">{member.name}</span>
                  <Badge variant="secondary" className={`text-xs ${ROLE_COLORS[member.role]}`}>
                    {member.role}
                  </Badge>
                </div>
              ))}
              {team.staff.length > 3 && (
                <div className="text-xs text-gray-500 dark:text-gray-300 pl-8">
                  +{team.staff.length - 3} more member{team.staff.length - 3 !== 1 ? 's' : ''}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="flex justify-end pt-2 border-t">
          {team.hasJoined ? (
            <Button
              onClick={handleLeaveTeam}
              disabled={isLoading}
              variant="outline"
              size="sm"
              className="text-red-600 hover:text-red-700 hover:bg-red-50 "
            >
              <UserMinus className="w-4 h-4 mr-1" />
              {isLoading ? 'Leaving...' : 'Leave'}
            </Button>
          ) : (
            <Button
              onClick={handleJoinTeam}
              disabled={isLoading}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 dark:text-white"  
            >
              <UserPlus className="w-4 h-4 mr-1" />
              {isLoading ? 'Joining...' : 'Join'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
