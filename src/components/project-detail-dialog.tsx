'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users,
  Calendar,
  CheckSquare,
  Clock,
  Trash2,
  AlertTriangle,
  User,
  Target,
  CalendarDays,
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { format } from 'date-fns';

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

interface ProjectDetailDialogProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectDeleted: () => void;
}

const PRIORITY_COLORS = {
  low: 'bg-green-100 text-green-800',
  medium: 'bg-yellow-100 text-yellow-800',
  high: 'bg-red-100 text-red-800',
} as const;

const STATUS_COLORS = {
  todo: 'bg-gray-100 text-gray-800',
  in_progress: 'bg-blue-100 text-blue-800',
  done: 'bg-green-100 text-green-800',
} as const;

const ROLE_COLORS = {
  admin: 'bg-red-100 text-red-800',
  manager: 'bg-blue-100 text-blue-800',
  employee: 'bg-green-100 text-green-800',
} as const;

export default function ProjectDetailDialog({
  project,
  open,
  onOpenChange,
  onProjectDeleted,
}: ProjectDetailDialogProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!project) return null;

  const getProjectProgress = () => {
    const total = project.taskStats.todo + project.taskStats.in_progress + project.taskStats.done;
    if (total === 0) return 0;
    return Math.round((project.taskStats.done / total) * 100);
  };

  const handleDeleteProject = async () => {
    setIsDeleting(true);
    try {
      await axios.delete(`/api/project/${project.id}`);
      toast.success('Project deleted successfully!');
      onProjectDeleted();
      onOpenChange(false);
      setShowDeleteDialog(false);
    } catch (error) {
      let message = 'Failed to delete project';
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        message = error.response.data.error;
      }
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <DialogTitle className="text-xl font-semibold text-gray-900 mb-2">
                  {project.name}
                </DialogTitle>
                <DialogDescription className="text-gray-600">
                  {project.description}
                </DialogDescription>
              </div>
              {project.canManage && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDeleteDialog(true)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
              )}
            </div>
          </DialogHeader>

          <div className="space-y-6">
            {/* Project Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <CalendarDays className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Start Date</p>
                      <p className="font-medium">
                        {format(new Date(project.startDate), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {project.endDate && (
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <Clock className="w-4 h-4 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">End Date</p>
                        <p className="font-medium">
                          {format(new Date(project.endDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Target className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Progress</p>
                      <p className="font-medium">{getProjectProgress()}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Progress Bar */}
            {project._count.tasks > 0 && (
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-medium">Overall Progress</span>
                  <span className="text-gray-600">
                    {project.taskStats.done} of {project._count.tasks} tasks completed
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${getProjectProgress()}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-2">
                  <span>{project.taskStats.todo} To Do</span>
                  <span>{project.taskStats.in_progress} In Progress</span>
                  <span>{project.taskStats.done} Done</span>
                </div>
              </div>
            )}

            {/* Team Members */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="w-5 h-5" />
                  Team Members ({project._count.staff})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {project.staff.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {project.staff.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center gap-3 p-3 border rounded-lg"
                      >
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={member.imageUrl || undefined} />
                          <AvatarFallback>{member.name.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate text-gray-900">{member.name}</p>
                          <p className="text-sm truncate text-gray-600">{member.email}</p>
                        </div>
                        <Badge className={ROLE_COLORS[member.role] + " flex-shrink-0"}>{member.role}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No team members assigned yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tasks */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CheckSquare className="w-5 h-5" />
                  Tasks ({project._count.tasks})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {project.tasks.length > 0 ? (
                  <div className="space-y-3">
                    {project.tasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900 mb-1">{task.title}</h4>
                            {task.description && (
                              <p className="text-sm text-gray-600 mb-2">{task.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <Badge className={STATUS_COLORS[task.status]}>
                              {task.status.replace('_', ' ')}
                            </Badge>
                            <Badge className={PRIORITY_COLORS[task.priority]}>
                              {task.priority}
                            </Badge>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-4">
                            {task.staff ? (
                              <div className="flex items-center gap-2">
                                <Avatar className="w-6 h-6">
                                  <AvatarImage src={task.staff.imageUrl || undefined} />
                                  <AvatarFallback className="text-xs">
                                    {task.staff.name.charAt(0).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-gray-600">{task.staff.name}</span>
                              </div>
                            ) : (
                              <span className="text-gray-400">Unassigned</span>
                            )}
                          </div>

                          {task.dueDate && (
                            <div className="flex items-center gap-1 text-gray-500">
                              <Calendar className="w-3 h-3" />
                              <span>Due: {format(new Date(task.dueDate), 'MMM dd, yyyy')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <CheckSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No tasks created yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Project Metadata */}
            <div className="text-sm text-gray-500 border-t pt-4">
              <div className="flex justify-between">
                <span>Created: {format(new Date(project.createdAt), 'MMM dd, yyyy HH:mm')}</span>
                <span>
                  Last updated: {format(new Date(project.updatedAt), 'MMM dd, yyyy HH:mm')}
                </span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Delete Project
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{project.name}</strong>? This action cannot be
              undone and will also delete:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>
                  All {project._count.tasks} task{project._count.tasks !== 1 ? 's' : ''} in this
                  project
                </li>
                <li>All conversations related to this project</li>
                <li>All project associations with team members</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProject}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? 'Deleting...' : 'Delete Project'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
