'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useDirectChat, useTeamChat, useProjectChat } from '@/hooks/use-chat';
import { useCurrentStaff } from '@/hooks/use-current-staff';
import { Staff, Team, Project } from '@/lib/interfaces';
import { Search, Users, User, FolderOpen } from 'lucide-react';
import axios from 'axios';

interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConversationCreated: (conversationId: number) => void;
}

export function NewChatModal({ isOpen, onClose, onConversationCreated }: NewChatModalProps) {
  const [activeTab, setActiveTab] = useState<'direct' | 'team' | 'project'>('direct');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [teamList, setTeamList] = useState<Team[]>([]);
  const [projectList, setProjectList] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);

  const { staff: currentStaff } = useCurrentStaff();
  const { createDirectChat, loading: directChatLoading } = useDirectChat();
  const { getTeamChat, loading: teamChatLoading } = useTeamChat();
  const { getProjectChat, loading: projectChatLoading } = useProjectChat();

  // Fetch staff list
  const fetchStaff = async () => {
    try {
      const response = await axios.get('/api/staff/list');
      if (response.status === 200) {
        console.log(response.data);
        setStaffList(response.data);
      }

    } catch (error) {
      console.error('Error fetching staff:', error);
    }
  };

  // Fetch teams (mock data for now)
  const fetchTeams = async () => {
    try {
      const teams = await axios.get('/api/team/chat_list');
      if (teams.status === 200) {
        console.log(teams.data);
        setTeamList(teams.data);
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
    }
  };

  // Fetch projects (mock data for now)
  const fetchProjects = async () => {
    try {
      // In a real app, this would be an API call
      const projects = await axios.get('/api/project/list')
      if (projects.status === 200) {
        setProjectList(projects.data.projects) ;
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStaff();
      fetchTeams();
      fetchProjects();
    }
  }, [isOpen]);

  const handleCreateDirectChat = async () => {
    if (!selectedStaff || !currentStaff) return;

    try {
      setLoading(true);
      const conversation = await createDirectChat(selectedStaff.id);
      onConversationCreated(conversation.id);
      onClose();
    } catch (error) {
      console.error('Error creating direct chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeamChat = async () => {
    if (!selectedTeam) return;

    try {
      setLoading(true);
      const conversation = await getTeamChat(selectedTeam.id);
      onConversationCreated(conversation.id);
      onClose();
    } catch (error) {
      console.error('Error creating team chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProjectChat = async () => {
    if (!selectedProject) return;

    try {
      setLoading(true);
      const conversation = await getProjectChat(selectedProject.id);
      onConversationCreated(conversation.id);
      onClose();
    } catch (error) {
      console.error('Error creating project chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredStaff = staffList.filter(
    (staff) =>
      staff.id !== currentStaff?.id && staff.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredTeams = teamList?.filter((team) =>
    team.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredProjects = projectList?.filter((project) =>
    project.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isCreating = loading || directChatLoading || teamChatLoading || projectChatLoading;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Start New Chat</DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
          <Button
            variant={activeTab === 'direct' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('direct')}
            className="flex-1"
          >
            <User className="w-4 h-4 mr-2" />
            Direct Chat
          </Button>
          <Button
            variant={activeTab === 'team' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('team')}
            className="flex-1"
          >
            <Users className="w-4 h-4 mr-2" />
            Team Chat
          </Button>
          <Button
            variant={activeTab === 'project' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('project')}
            className="flex-1"
          >
            <FolderOpen className="w-4 h-4 mr-2" />
            Project Chat
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder={`Search ${activeTab === 'direct' ? 'people' : activeTab === 'team' ? 'teams' : 'projects'}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'direct' && (
            <div className="space-y-2">
              {filteredStaff?.map((staff) => (
                <div
                  key={staff.id}
                  onClick={() => setSelectedStaff(staff)}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedStaff?.id === staff.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={staff.imageUrl || '/placeholder.svg'} />
                      <AvatarFallback className="bg-gray-200 dark:bg-gray-600">
                        {staff.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 dark:text-white">{staff.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{staff.email}</p>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {staff.role}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'team' && (
            <div className="space-y-2">
              {filteredTeams?.map((team) => (
                <div
                  key={team.id}
                  onClick={() => setSelectedTeam(team)}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedTeam?.id === team.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                      <Users className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 dark:text-white">{team.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Team chat</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'project' && (
            <div className="space-y-2">
              {filteredProjects?.map((project) => (
                <div
                  key={project.id}
                  onClick={() => setSelectedProject(project)}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedProject?.id === project.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                      <FolderOpen className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 dark:text-white">{project.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {project.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose} disabled={isCreating}>
            Cancel
          </Button>
          <Button
            onClick={
              activeTab === 'direct'
                ? handleCreateDirectChat
                : activeTab === 'team'
                  ? handleCreateTeamChat
                  : handleCreateProjectChat
            }
            disabled={
              isCreating ||
              (activeTab === 'direct' && !selectedStaff) ||
              (activeTab === 'team' && !selectedTeam) ||
              (activeTab === 'project' && !selectedProject)
            }
          >
            {isCreating ? 'Creating...' : 'Start Chat'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
