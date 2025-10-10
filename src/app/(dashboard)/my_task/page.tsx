'use client';

import { useState } from 'react';
import NotesSection from '@/components/notes-section';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { people } from '@/lib/people';
import {
  Share,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle,
  BarChart3,
  Calendar,
  MessageSquare,
  Plus,
  MoreHorizontal,
  Edit3,
  Users,
  Zap,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useCurrentStaff } from '@/hooks/use-current-staff';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

interface Note {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

interface Task {
  id: number;
  name: string;
  comments: number;
  likes: number;
  assigneeId: string;
  status: string;
  statusColor: string;
}

export default function MyTaskPage() {
  
  const { staffName, staffId, tasks: staffTasks, projects: staffProjects } = useCurrentStaff();
  const [addingTask, setAddingTask] = useState(false);
  const queryClient = useQueryClient();
  const { data: tasksData } = useQuery({
    queryKey: ['tasks', staffId],
    queryFn: async () => {
      if (!staffId) return { tasks: [], total: 0 };
      const res = await axios.get(`api/task/all?staffId=${staffId}&pageSize=1000`);
      if (res.status !== 200) return { tasks: [], total: 0 };
      return res.data;
    },
    enabled: !!staffId,
    refetchOnWindowFocus: false,
  });

  const [notes, setNotes] = useState<Note[]>([
    {
      id: '1',
      title: 'Landing Page For Website',
      description:
        'To get started on a landing page, could you provide a bit more detail about its purpose?',
      completed: false,
    },
    {
      id: '2',
      title: 'Fixing icons with dark backgrounds',
      description:
        'Use icons that are easily recognizable and straightforward. Avoid overly complex designs that might confuse users',
      completed: false,
    },
    {
      id: '3',
      title: 'Discussion regarding userflow improvement',
      description: "What's the main goal of the landing page? (e.g., lead generation, product)",
      completed: true,
    },
  ]);

  const [selectedTimePeriod, setSelectedTimePeriod] = useState('This Week');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1); 
    const monday = new Date(today.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  });

  const [tasks] = useState<Task[]>();

  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDueDate, setNewDueDate] = useState<string>('');
  const [newPriority, setNewPriority] = useState<'low' | 'medium' | 'high'>('medium');

  const handleAddTasks = async () => {
    setAddingTask(true);
  };

  const handleCreateTask = async () => {
    if (!staffId || !newTitle.trim()) return;
    await axios.post('/api/task/all', {
      title: newTitle.trim(),
      description: newDescription.trim(),
      dueDate: newDueDate ? new Date(newDueDate).toISOString() : null,
      priority: newPriority,
      assignedTo: staffId,
    });
    setAddingTask(false);
    setNewTitle('');
    setNewDescription('');
    setNewDueDate('');
    setNewPriority('medium');
    await queryClient.invalidateQueries({ queryKey: ['tasks', staffId] });
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextSevenDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return d;
  });

  const formatDateKey = (d: Date) => d.toISOString().split('T')[0];

  interface ApiTask {
    id: number;
    title: string;
    status: string;
    dueDate: string | null;
  }
  const allTasks: Array<{ id: number; title: string; status: string; dueDate: string | null }> = (
    tasksData?.tasks || []
  ).map((t: ApiTask) => ({ id: t.id, title: t.title, status: t.status, dueDate: t.dueDate }));

  const groupedByDay: Record<string, Array<{ id: number; title: string; status: string }>> = {};
  for (const day of nextSevenDays) {
    const key = formatDateKey(day);
    const dayTasks: Array<{ id: number; title: string; status: string }> = [];

    for (const t of allTasks) {
      const due = t.dueDate ? new Date(t.dueDate) : null;
      if (due) due.setHours(0, 0, 0, 0);
      const isDone = t.status === 'done';
      const isFuture = due ? due.getTime() > today.getTime() : false;
      if (isDone && due && formatDateKey(due) === key) {
        dayTasks.push({ id: t.id, title: t.title, status: t.status });
      } else if (!isDone && isFuture) {
        dayTasks.push({ id: t.id, title: t.title, status: t.status });
      }
    }

    groupedByDay[key] = dayTasks;
  }

  const handleAddNote = (note: Omit<Note, 'id'>) => {
    const newNote = {
      ...note,
      id: Date.now().toString(),
    };
    setNotes([...notes, newNote]);
  };

  const handleUpdateNote = (id: string, updates: Partial<Note>) => {
    setNotes(notes.map((note) => (note.id === id ? { ...note, ...updates } : note)));
  };

  const handleDeleteNote = (id: string) => {
    setNotes(notes.filter((note) => note.id !== id));
  };

  const handleToggleTask = async (taskId: number) => {
    try {
      const response = await axios.post('/api/task/submit', { taskId });

      if (response.data.task.status === 'done') {
        toast.success('Task completed! 🎉', {
          description: 'Great job on finishing this task!',
        });
      } else {
        toast.success('Task reopened', {
          description: 'Task has been marked as todo',
        });
      }

      await queryClient.invalidateQueries({ queryKey: ['tasks', staffId] });
    } catch (error) {
      console.error('Error toggling task status:', error);
      toast.error('Failed to update task', {
        description: 'Something went wrong. Please try again.',
      });
    }
  };

  const handleChangeAssignee = () => {};

  const getCurrentWeekDays = () => {
    const days = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
    return days.map((day, index) => {
      const date = new Date(currentWeekStart);
      date.setDate(currentWeekStart.getDate() + index);
      return {
        day,
        date,
        dateNumber: date.getDate(),
      };
    });
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    setCurrentWeekStart((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() + (direction === 'next' ? 7 : -7));
      return newDate;
    });
  };

  const currentTasks = (tasks && tasks[selectedTimePeriod as keyof typeof tasks]) || [];

  
  const tasksAfterSelectedDate = allTasks.filter((task) => {
    if (!task.dueDate) return false;
    const taskDueDate = new Date(task.dueDate);
    taskDueDate.setHours(0, 0, 0, 0);
    const compareDate = new Date(selectedDate);
    compareDate.setHours(0, 0, 0, 0);
    return taskDueDate.getTime() > compareDate.getTime();
  });

  const currentScheduleItems = tasksAfterSelectedDate;

  return (
    <div className="p-6">
      <div className="mb-6">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
          {format(new Date(), 'PPPP', {})}
        </p>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          {new Date().getHours() < 12
            ? 'Good Morning'
            : new Date().getHours() < 18
              ? 'Good Afternoon'
              : 'Good Evening'}
          ! {staffName || 'User'},
        </h2>

        <div className="flex items-center space-x-6 mb-6">
          <Button
            variant="outline"
            size="sm"
            className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 bg-transparent"
          >
            <Share className="w-4 h-4 mr-2" />
            Share
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleAddTasks}
            className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 bg-transparent"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Task
          </Button>
        </div>

        {/* Stats */}
        <div className="flex items-center space-x-8 mb-8">
          <div className="flex items-center">
            <Clock className="w-4 h-4 mr-2 text-gray-500 dark:text-gray-400" />
            <span className="font-semibold text-gray-900 dark:text-white">12hrs</span>
            <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">Time Saved</span>
          </div>
          <div className="flex items-center">
            <CheckCircle className="w-4 h-4 mr-2 text-gray-500 dark:text-gray-400" />
            <span className="font-semibold text-gray-900 dark:text-white">
              {staffTasks.filter((task) => task.status === 'done').length}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">Tasks Completed</span>
          </div>
          <div className="flex items-center">
            <Zap className="w-4 h-4 mr-2 text-gray-500 dark:text-gray-400" />
            <span className="font-semibold text-gray-900 dark:text-white">
              {staffTasks.filter((task) => task.status === 'in_progress').length}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">Tasks In-progress</span>
          </div>
          <div className="flex items-center">
            <BarChart3 className="w-4 h-4 mr-2 text-gray-500 dark:text-gray-400" />
            <span className="font-semibold text-gray-900 dark:text-white">
              {staffProjects.length}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">Active Projects</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-y-6">
        <Dialog open={addingTask} onOpenChange={setAddingTask}>
          <DialogContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-gray-900 dark:text-white">Add Task</DialogTitle>
              <DialogDescription className="text-gray-500 dark:text-gray-400">
                Create a new task assigned to you
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Input
                placeholder="Title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <Textarea
                placeholder="Description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                />
                <select
                  className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as 'low' | 'medium' | 'high')}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" size="sm" onClick={() => setAddingTask(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleCreateTask} disabled={!newTitle.trim()}>
                Create
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        <div className="lg:col-span-3">
          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center text-gray-900 dark:text-white">
                  <BarChart3 className="w-5 h-5 mr-2" />
                  My Projects
                </CardTitle>
                <div className="flex items-center space-x-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-transparent"
                      >
                        {selectedTimePeriod}
                        <ChevronDown className="w-4 h-4 ml-2" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                      <DropdownMenuItem
                        onClick={() => setSelectedTimePeriod('This Week')}
                        className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        This Week
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setSelectedTimePeriod('Last Week')}
                        className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        Last Week
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setSelectedTimePeriod('This Month')}
                        className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        This Month
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button variant="ghost" size="sm" className="text-gray-600 dark:text-gray-300">
                    See All
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Table Header */}
                <div className="grid grid-cols-12 gap-4 text-sm font-medium text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700 pb-2">
                  <div className="col-span-6 flex items-center">
                    <Edit3 className="w-4 h-4 mr-2" />
                    Task Name
                  </div>
                  <div className="col-span-3 flex items-center">
                    <Users className="w-4 h-4 mr-2" />
                    Assign
                  </div>
                  <div className="col-span-3 flex items-center">
                    <Zap className="w-4 h-4 mr-2" />
                    Status
                  </div>
                </div>

                {/* Task Rows */}
                {currentTasks &&
                  (currentTasks as Task[]).map((task: Task) => {
                    const assignee = people.find((p) => p.id === task.assigneeId) || people[0];
                    return (
                      <div
                        key={task.id}
                        className="grid grid-cols-12 gap-4 items-center py-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                      >
                        <div className="col-span-6">
                          <div className="flex items-center">
                            <CheckCircle className="w-4 h-4 mr-3 text-gray-400 dark:text-gray-500" />
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {task.name}
                            </span>
                            <div className="flex items-center ml-4 space-x-2">
                              <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                                <MessageSquare className="w-3 h-3 mr-1" />
                                {task.comments}
                              </span>
                              <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                                ♥ {task.likes}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="col-span-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <div className="flex items-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 rounded p-1">
                                <Avatar className="w-6 h-6 mr-2">
                                  <AvatarImage src={assignee.imageURL || '/placeholder.svg'} />
                                  <AvatarFallback className="bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white">
                                    {assignee.name
                                      .split(' ')
                                      .map((n) => n[0])
                                      .join('')}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                  {assignee.name}
                                </span>
                                <ChevronDown className="w-3 h-3 ml-1" />
                              </div>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                              {people.map((person) => (
                                <DropdownMenuItem
                                  key={person.id}
                                  onClick={handleChangeAssignee}
                                  className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                                >
                                  <Avatar className="w-5 h-5 mr-2">
                                    <AvatarImage src={person.imageURL || '/placeholder.svg'} />
                                    <AvatarFallback className="bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white">
                                      {person.name
                                        .split(' ')
                                        .map((n) => n[0])
                                        .join('')}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex flex-col">
                                    <span className="text-sm">{person.name}</span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                      {person.email}
                                    </span>
                                  </div>
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <div className="col-span-3">
                          <Badge className={task.statusColor}>{task.status}</Badge>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Schedule: tasks grouped by date */}
          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center text-gray-900 dark:text-white">
                  <Calendar className="w-5 h-5 mr-2" />
                  Schedule
                </CardTitle>
                <Button variant="ghost" size="icon">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Calendar Week View with Navigation */}
              <div className="flex items-center justify-between mb-4">
                <Button variant="ghost" size="icon" onClick={() => navigateWeek('prev')}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <div className="grid grid-cols-7 gap-1 text-center text-xs flex-1 mx-2">
                  {getCurrentWeekDays().map(({ day, date, dateNumber }) => (
                    <div key={day} className="py-2">
                      <div className="text-gray-500 dark:text-gray-400">{day}</div>
                      <button
                        onClick={() => setSelectedDate(date)}
                        className={`mt-1 w-6 h-6 mx-auto rounded-full flex items-center justify-center text-xs transition-colors ${
                          selectedDate.toDateString() === date.toDateString()
                            ? 'bg-purple-500 text-white'
                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                        }`}
                      >
                        {dateNumber}
                      </button>
                    </div>
                  ))}
                </div>
                <Button variant="ghost" size="icon" onClick={() => navigateWeek('next')}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>

              {/* Tasks after selected date */}
              <div className="space-y-3 min-h-[192px]">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Tasks due after {format(selectedDate, 'MMM dd, yyyy')}:
                </div>
                {currentScheduleItems.length > 0 ? (
                  currentScheduleItems.map((item) => {
                    const done = item.status === 'done';
                    const dueDate = item.dueDate ? new Date(item.dueDate) : null;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        <button
                          onClick={() => handleToggleTask(item.id)}
                          className={`transition-colors hover:scale-110 ${done ? 'text-green-600 dark:text-green-400' : 'text-gray-400 dark:text-gray-500 hover:text-green-500'}`}
                        >
                          {done ? (
                            <CheckCircle className="w-4 h-4" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-current" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-medium text-gray-900 dark:text-white truncate ${done ? 'line-through' : ''}`}
                          >
                            {item.title}
                          </p>
                          {dueDate && (
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Due: {format(dueDate, 'MMM dd, yyyy')}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No tasks due after the selected date</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <NotesSection
            notes={notes}
            onAddNote={handleAddNote}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote}
          />
        </div>
      </div>
    </div>
  );
}
