'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, X, Users, Calendar, CheckSquare } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';

type Staff = {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'employee';
  imageUrl?: string | null;
};

type Task = {
  title: string;
  description: string;
  assignedTo?: number;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in_progress' | 'done';
  dueDate?: string;
};

interface CreateProjectFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', color: 'bg-green-100 text-green-800' },
  { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'high', label: 'High', color: 'bg-red-100 text-red-800' },
];

export default function CreateProjectForm({
  open,
  onOpenChange,
  onSuccess,
}: CreateProjectFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
  });
  const [selectedStaff, setSelectedStaff] = useState<Staff[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState<Task>({
    title: '',
    description: '',
    priority: 'medium',
    status: 'todo',
  });

  // Fetch staff list
  const { data: staffList = [] } = useQuery<Staff[], Error>({
    queryKey: ['staff-list'],
    queryFn: async () => {
      const res = await axios.get('/api/staff/list');
      return res.data;
    },
    enabled: open,
    refetchOnWindowFocus: false,
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleStaffSelect = (staff: Staff) => {
    if (!selectedStaff.find((s) => s.id === staff.id)) {
      setSelectedStaff((prev) => [...prev, staff]);
    }
  };

  const handleStaffRemove = (staffId: number) => {
    setSelectedStaff((prev) => prev.filter((s) => s.id !== staffId));
  };

  const handleTaskChange = (field: keyof Task, value: string | number) => {
    setNewTask((prev) => ({ ...prev, [field]: value }));
  };

  const addTask = () => {
    if (!newTask.title.trim()) {
      toast.error('Task title is required');
      return;
    }

    setTasks((prev) => [...prev, { ...newTask }]);
    setNewTask({
      title: '',
      description: '',
      priority: 'medium',
      status: 'todo',
    });
  };

  const removeTask = (index: number) => {
    setTasks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.description.trim() || !formData.startDate) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    try {
      await axios.post('/api/project', {
        ...formData,
        staffIds: selectedStaff.map((s) => s.id),
        tasks: tasks,
      });

      toast.success('Project created successfully!');
      onSuccess();
      handleReset();
      onOpenChange(false);
    } catch (error) {
      let message = 'Failed to create project';
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        message = error.response.data.error;
      }
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      name: '',
      description: '',
      startDate: '',
      endDate: '',
    });
    setSelectedStaff([]);
    setTasks([]);
    setNewTask({
      title: '',
      description: '',
      priority: 'medium',
      status: 'todo',
    });
  };

  const availableStaff = staffList.filter((staff) => !selectedStaff.find((s) => s.id === staff.id));

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen) handleReset();
        onOpenChange(newOpen);
      }}
    >
      <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Create New Project
          </DialogTitle>
          <DialogDescription>
            Create a new project and assign team members and tasks
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Project Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter project name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate}
                onChange={(e) => handleInputChange('startDate', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Describe the project"
                className="min-h-[100px]"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date (Optional)</Label>
              <Input
                id="endDate"
                type="date"
                value={formData.endDate}
                onChange={(e) => handleInputChange('endDate', e.target.value)}
              />
            </div>
          </div>

          {/* Staff Assignment */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="w-4 h-4" />
                Team Members
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Staff Selection */}
              <div>
                <Label>Add Staff Members</Label>
                <Select
                  onValueChange={(value) => {
                    const staff = staffList.find((s) => s.id === parseInt(value));
                    if (staff) handleStaffSelect(staff);
                  }}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select staff member" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableStaff.map((staff) => (
                      <SelectItem key={staff.id} value={staff.id.toString()}>
                        <div className="flex items-center gap-2">
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={staff.imageUrl || undefined} />
                            <AvatarFallback className="text-xs">
                              {staff.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span>{staff.name}</span>
                          <Badge variant="secondary" className="text-xs">
                            {staff.role}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Selected Staff */}
              {selectedStaff.length > 0 && (
                <div>
                  <Label>Selected Members ({selectedStaff.length})</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedStaff.map((staff) => (
                      <Badge
                        key={staff.id}
                        variant="secondary"
                        className="flex items-center gap-2 pr-1"
                      >
                        <Avatar className="w-4 h-4">
                          <AvatarImage src={staff.imageUrl || undefined} />
                          <AvatarFallback className="text-xs">
                            {staff.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        {staff.name}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 hover:bg-red-100"
                          onClick={() => handleStaffRemove(staff.id)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tasks */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckSquare className="w-4 h-4" />
                Initial Tasks
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Add Task Form */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg bg-gray-50">
                <div className="space-y-2">
                  <Label htmlFor="taskTitle">Task Title</Label>
                  <Input
                    id="taskTitle"
                    value={newTask.title}
                    onChange={(e) => handleTaskChange('title', e.target.value)}
                    placeholder="Enter task title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taskDueDate">Due Date</Label>
                  <Input
                    id="taskDueDate"
                    type="date"
                    value={newTask.dueDate || ''}
                    onChange={(e) => handleTaskChange('dueDate', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taskDescription">Description</Label>
                  <Textarea
                    id="taskDescription"
                    value={newTask.description}
                    onChange={(e) => handleTaskChange('description', e.target.value)}
                    placeholder="Task description"
                    className="min-h-[80px]"
                  />
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Select
                      value={newTask.priority}
                      onValueChange={(value) => handleTaskChange('priority', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PRIORITY_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <Badge className={option.color}>{option.label}</Badge>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Assign To</Label>
                    <Select
                      value={newTask.assignedTo?.toString() || ''}
                      onValueChange={(value) => handleTaskChange('assignedTo', parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        {selectedStaff.map((staff) => (
                          <SelectItem key={staff.id} value={staff.id.toString()}>
                            {staff.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <Button type="button" onClick={addTask} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Task
                  </Button>
                </div>
              </div>

              {/* Task List */}
              {tasks.length > 0 && (
                <div>
                  <Label>Tasks ({tasks.length})</Label>
                  <div className="space-y-2 mt-2">
                    {tasks.map((task, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 border rounded-lg bg-white"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">{task.title}</span>
                            <Badge
                              className={
                                PRIORITY_OPTIONS.find((p) => p.value === task.priority)?.color
                              }
                            >
                              {PRIORITY_OPTIONS.find((p) => p.value === task.priority)?.label}
                            </Badge>
                            {task.assignedTo && (
                              <Badge variant="outline">
                                {selectedStaff.find((s) => s.id === task.assignedTo)?.name ||
                                  'Unknown'}
                              </Badge>
                            )}
                          </div>
                          {task.description && (
                            <p className="text-sm text-gray-600">{task.description}</p>
                          )}
                          {task.dueDate && (
                            <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                              <Calendar className="w-3 h-3" />
                              Due: {new Date(task.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTask(index)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create Project'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
