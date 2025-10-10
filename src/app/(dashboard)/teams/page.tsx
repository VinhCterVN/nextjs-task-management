'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { Search, Users, Grid3X3, List, Filter, ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import axios from 'axios';
import TeamCard from '@/components/team-card';
import { toast } from 'sonner';

type ViewMode = 'list' | 'grid';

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
  _count: {
    staff: number;
  };
};

export default function TeamsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filterBy, setFilterBy] = useState<'all' | 'joined' | 'available'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'memberCount'>('name');

  const {
    data: teams = [],
    isLoading: loading,
    error,
    refetch,
  } = useQuery<Team[], Error>({
    queryKey: ['teams-list'],
    queryFn: async () => {
      const res = await axios.get('/api/team/list');
      return res.data;
    },
    refetchOnWindowFocus: false,
    retry: false,
  });

  const handleTeamUpdate = () => {
    refetch();
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teams.filter((team) => {
      const matchesSearch = !q || team.name.toLowerCase().includes(q);
      const matchesFilter =
        filterBy === 'all' ||
        (filterBy === 'joined' && team.hasJoined) ||
        (filterBy === 'available' && !team.hasJoined);
      return matchesSearch && matchesFilter;
    });
  }, [teams, searchQuery, filterBy]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sortBy === 'name') {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'memberCount') {
      copy.sort((a, b) => b.memberCount - a.memberCount);
    }
    return copy;
  }, [filtered, sortBy]);

  if (error) {
    toast.error('Failed to load teams');
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-red-600">Error loading teams. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-5 py-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">Teams</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Discover and join teams to collaborate with your colleagues
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-1 gap-3 items-center w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search teams..."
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
                {filterBy === 'all' ? 'All Teams' : filterBy === 'joined' ? 'Joined' : 'Available'}
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => setFilterBy('all')}>All Teams</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterBy('joined')}>
                Joined Teams
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterBy('available')}>
                Available Teams
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Sort */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                Sort: {sortBy === 'name' ? 'Name' : 'Members'}
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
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
      <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-400">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4" />
          <span>
            {sorted.length} team{sorted.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span>{sorted.filter((t) => t.hasJoined).length} joined</span>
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
          <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-50 mb-2">No teams found</h3>
          <p className="text-gray-600 dark:text-gray-400">
            {searchQuery || filterBy !== 'all'
              ? 'Try adjusting your search or filters'
              : 'No teams are available yet'}
          </p>
        </div>
      )}

      {!loading && sorted.length > 0 && (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
              : 'space-y-4'
          }
        >
          {sorted.map((team) => (
            <TeamCard key={team.id} team={team} onTeamUpdate={handleTeamUpdate} />
          ))}
        </div>
      )}
    </div>
  );
}
