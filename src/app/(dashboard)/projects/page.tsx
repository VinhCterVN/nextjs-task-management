'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Search,
  FolderPlus,
  Grid3X3,
  List,
  Filter,
  ChevronDown,
  Users,
  Calendar,
  CheckSquare,
  Clock,
  Plus,
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';
import { format } from 'date-fns';
import CreateProjectForm from '@/components/create-project-form';
import ProjectDetailDialog from '@/components/project-detail-dialog';
import { useCurrentStaff } from '@/hooks/use-current-staff';

type ViewMode = 'list' | 'grid';

type ProjectStaff = {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'employee';
  imageUrl?: string | null;
};

type ProjectTask = {
  id: number;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string | null;
  assignedTo?: number | null;
  staff?: {
    id: number;
    name: string;
    email: string;
    imageUrl?: string | null;
  } | null;
};

type Project = {
  id: number;
  name: string;
  description: string;
  startDate: string;
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
  staff: ProjectStaff[];
  tasks: ProjectTask[];
  hasJoined: boolean;
  canManage: boolean;
  taskStats: {
    todo: number;
    in_progress: number;
    done: number;
  };
  _count: {
    staff: number;
    tasks: number;
  };
};

export default function ProjectsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filterBy, setFilterBy] = useState<'all' | 'joined' | 'available'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'createdAt' | 'memberCount'>('createdAt');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showProjectDetail, setShowProjectDetail] = useState(false);

  const { isAdmin, isManager } = useCurrentStaff();
  const canCreateProject = isAdmin || isManager;

  const {
    data: projects = [],
    isLoading: loading,
    error,
    refetch,
  } = useQuery<Project[], Error>({
    queryKey: ['projects-list'],
    queryFn: async () => {
      const res = await axios.get('/api/project/list');
      return res.data;
    },
    refetchOnWindowFocus: false,
    retry: false,
  });

  const handleProjectUpdate = () => {
    refetch();
  };

  const handleProjectClick = (project: Project) => {
    setSelectedProject(project);
    setShowProjectDetail(true);
  };

  const handleProjectDeleted = () => {
    refetch();
    setShowProjectDetail(false);
    setSelectedProject(null);
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesSearch =
        !q ||
        project.name.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q);
      const matchesFilter =
        filterBy === 'all' ||
        (filterBy === 'joined' && project.hasJoined) ||
        (filterBy === 'available' && !project.hasJoined);
      return matchesSearch && matchesFilter;
    });
  }, [projects, searchQuery, filterBy]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sortBy === 'name') {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'createdAt') {
      copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === 'memberCount') {
      copy.sort((a, b) => b._count.staff - a._count.staff);
    }
    return copy;
  }, [filtered, sortBy]);

  const getProjectProgress = (project: Project) => {
    const total = project.taskStats.todo + project.taskStats.in_progress + project.taskStats.done;
    if (total === 0) return 0;
    return Math.round((project.taskStats.done / total) * 100);
  };

  if (error) {
    toast.error('Failed to load projects');
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-red-600">Error loading projects. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-5 py-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50 ">Projects</h1>
          <p className="text-gray-600 dark:text-gray-100  mt-1">
            Manage and track all your projects and their progress
          </p>
        </div>
        {canCreateProject && (
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-1 gap-3 items-center w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Filter className="w-4 h-4 mr-2" />
                {filterBy === 'all'
                  ? 'All Projects'
                  : filterBy === 'joined'
                    ? 'Joined'
                    : 'Available'}
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => setFilterBy('all')}>All Projects</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterBy('joined')}>
                Joined Projects
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterBy('available')}>
                Available Projects
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Sort */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                Sort: {sortBy === 'name' ? 'Name' : sortBy === 'createdAt' ? 'Recent' : 'Members'}
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => setSortBy('createdAt')}>
                Most Recent
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortBy('name')}>Name</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortBy('memberCount')}>
                Member Count
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className="px-3"
          >
            <List className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className="px-3"
          >
            <Grid3X3 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-100 ">
        <div className="flex items-center gap-2">
          <FolderPlus className="w-4 h-4" />
          <span>
            {sorted.length} project{sorted.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span>{sorted.filter((p) => p.hasJoined).length} joined</span>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      )}

      {/* Content */}
      {!loading && sorted.length === 0 && (
        <div className="text-center py-12">
          <FolderPlus className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-50 mb-2">
            No projects found
          </h3>
          <p className="text-gray-600 dark:text-gray-100 ">
            {searchQuery || filterBy !== 'all'
              ? 'Try adjusting your search or filters'
              : 'No projects are available yet'}
          </p>
        </div>
      )}

      {!loading && sorted.length > 0 && (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
              : 'space-y-4'
          }
        >
          {sorted.map((project) => (
            <Card
              key={project.id}
              className="h-full hover:shadow-lg transition-shadow duration-200 cursor-pointer"
              onClick={() => handleProjectClick(project)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-1">
                      {project.name}
                    </CardTitle>
                    <p className="text-sm text-gray-600 dark:text-gray-100  mb-2 line-clamp-2">
                      {project.description}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-200">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{format(new Date(project.startDate), 'MMM dd, yyyy')}</span>
                      </div>
                      {project.endDate && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{format(new Date(project.endDate), 'MMM dd, yyyy')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  {project.hasJoined && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Joined
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-0">
                {/* Progress Bar */}
                {project._count.tasks > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-600 dark:text-gray-100 ">Progress</span>
                      <span className="font-medium">{getProjectProgress(project)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${getProjectProgress(project)}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Task Stats */}
                {project._count.tasks > 0 && (
                  <div className="flex items-center gap-3 mb-4 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                      <span>{project.taskStats.todo} To Do</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                      <span>{project.taskStats.in_progress} In Progress</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-green-400"></div>
                      <span>{project.taskStats.done} Done</span>
                    </div>
                  </div>
                )}

                {/* Team Members */}
                {project.staff.length > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-gray-600 dark:text-gray-100  flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        Team ({project._count.staff})
                      </span>
                    </div>
                    <div className="flex -space-x-2">
                      {project.staff.slice(0, 5).map((member) => (
                        <Avatar key={member.id} className="w-8 h-8 border-2 border-white">
                          <AvatarImage src={member.imageUrl || undefined} />
                          <AvatarFallback className="text-xs">
                            {member.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                      {project.staff.length > 5 && (
                        <div className="w-8 h-8 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center">
                          <span className="text-xs text-gray-600 dark:text-gray-100 ">
                            +{project.staff.length - 5}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Stats */}
                <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-200 pt-2 border-t">
                  <div className="flex items-center gap-1">
                    <CheckSquare className="w-3 h-3" />
                    <span>
                      {project._count.tasks} task{project._count.tasks !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span>Created {format(new Date(project.createdAt), 'MMM dd')}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Project Form */}
      <CreateProjectForm
        open={showCreateForm}
        onOpenChange={setShowCreateForm}
        onSuccess={handleProjectUpdate}
      />

      {/* Project Detail Dialog */}
      <ProjectDetailDialog
        project={selectedProject}
        open={showProjectDetail}
        onOpenChange={setShowProjectDetail}
        onProjectDeleted={handleProjectDeleted}
      />
    </div>
  );
}
