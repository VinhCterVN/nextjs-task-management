'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Search,
  Users,
  Grid3X3,
  List,
  Filter,
  Mail,
  ChevronDown,
  Columns,
  MessageCircle,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

type ViewMode = 'list' | 'grid' | 'columns';

type StaffLite = {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'employee';
  imageUrl?: string | null;
  teamId?: number | null;
  team: { id: number; name: string } | null;
};

const ROLE_ORDER: Record<StaffLite['role'], number> = { admin: 0, manager: 1, employee: 2 };

export default function PeoplePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedTeam, setSelectedTeam] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'role_team' | 'name'>('role_team');

  const router = useRouter();

  const {
    data: staff = [],
    isLoading: loading,
    error,
  } = useQuery<StaffLite[], Error>({
    queryKey: ['staff-list'],
    queryFn: async () => {
      const res = await axios.get('/api/staff/list');
      return res.data;
    },
    refetchOnWindowFocus: false,
    retry: false,
  });

  const teams = useMemo(() => {
    const map = new Map<number, string>();
    staff.forEach((s) => {
      if (s.team) map.set(s.team.id, s.team.name);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [staff]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staff.filter((s) => {
      const matchesSearch =
        !q || s.name.toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q);
      const matchesTeam =
        selectedTeam === 'all' ||
        (selectedTeam === 'none' ? !s.teamId : String(s.teamId) === String(selectedTeam));
      return matchesSearch && matchesTeam;
    });
  }, [staff, searchQuery, selectedTeam]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sortBy === 'role_team') {
      copy.sort((a, b) => {
        const r = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
        if (r !== 0) return r;
        const ta = a.team?.name || '';
        const tb = b.team?.name || '';
        if (ta !== tb) return ta.localeCompare(tb);
        return a.name.localeCompare(b.name);
      });
    } else {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    }
    return copy;
  }, [filtered, sortBy]);

  const handleSendMessage = (userId: number) => {
    router.push(`/chats?userId=${userId}`);
  };

  const PersonCard = ({ s, compact = false }: { s: StaffLite; compact?: boolean }) => {
    return (
      <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow break-inside-avoid">
        <CardContent className={`${compact ? 'p-4' : 'p-6'}`}>
          <div className="flex items-start space-x-4">
            <div className="relative">
              <Avatar className={`${compact ? 'w-10 h-10' : 'w-12 h-12'}`}>
                <AvatarImage src={s.imageUrl || '/placeholder.svg'} />
                <AvatarFallback className="bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white">
                  {s.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3
                  className={`${compact ? 'text-sm' : 'text-base'} font-semibold text-gray-900 dark:text-white truncate`}
                >
                  {s.name}
                </h3>
                <div className="flex items-center gap-2">
                  {s.team && <Badge className="text-xs">{s.team.name}</Badge>}
                  <Badge variant="secondary" className="text-xs capitalize">
                    {s.role}
                  </Badge>
                </div>
              </div>
              <div className="mt-1 space-y-1">
                <div className="flex items-center justify-between w-full space-x-2">
                  <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 min-w-0 flex-1">
                    <Mail className="w-3 h-3 mr-1 flex-shrink-0" />
                    <span className="truncate">{s.email}</span>
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSendMessage(s.id)}
                    className="h-6 px-2 text-xs hover:bg-gray-100 dark:hover:bg-gray-700 flex-shrink-0"
                  >
                    <MessageCircle className="w-3 h-3 mr-1" />
                    Message
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const ListView = () => (
    <div className="space-y-4">
      {sorted.map((s) => (
        <PersonCard key={s.id} s={s} />
      ))}
    </div>
  );

  const GridView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {sorted.map((s) => (
        <PersonCard key={s.id} s={s} compact />
      ))}
    </div>
  );

  const ColumnsView = () => (
    <div className="columns-1 md:columns-2 lg:columns-3 gap-4 space-y-4">
      {sorted.map((s) => (
        <div key={s.id} className="break-inside-avoid">
          <PersonCard s={s} compact />
        </div>
      ))}
    </div>
  );

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">People</h1>
        <p className="text-gray-600 dark:text-gray-400">All staff in your workspace</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-4 h-4" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Team Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 bg-transparent"
              >
                <Filter className="w-4 h-4 mr-2" />
                {selectedTeam === 'all'
                  ? 'All Teams'
                  : selectedTeam === 'none'
                    ? 'No Team'
                    : teams.find((t) => String(t.id) === String(selectedTeam))?.name}
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <DropdownMenuItem
                onClick={() => setSelectedTeam('all')}
                className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                All Teams
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setSelectedTeam('none')}
                className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                No Team
              </DropdownMenuItem>
              {teams.map((team) => (
                <DropdownMenuItem
                  key={team.id}
                  onClick={() => setSelectedTeam(String(team.id))}
                  className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  {team.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Sort Toggle */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-gray-300 dark:border-gray-600">
                Sort: {sortBy === 'role_team' ? 'Role, Team, Name' : 'Name A→Z'}
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <DropdownMenuItem
                onClick={() => setSortBy('role_team')}
                className="text-gray-900 dark:text-white"
              >
                Role, Team, Name
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setSortBy('name')}
                className="text-gray-900 dark:text-white"
              >
                Name A→Z
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex items-center border border-gray-300 dark:border-gray-600 rounded-lg p-1 bg-white dark:bg-gray-800">
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              className="h-8 px-3"
            >
              <List className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className="h-8 px-3"
            >
              <Grid3X3 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'columns' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('columns')}
              className="h-8 px-3"
            >
              <Columns className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="mb-4">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {loading
            ? 'Loading…'
            : error
              ? 'Failed to load staff'
              : `Showing ${sorted.length} of ${staff.length} ${staff.length === 1 ? 'person' : 'people'}`}
          {selectedTeam !== 'all' &&
            !loading &&
            !error &&
            ` in ${selectedTeam === 'none' ? 'No Team' : teams.find((t) => String(t.id) === String(selectedTeam))?.name || ''}`}
        </p>
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {loading ? (
          <div className="text-center py-12">
            <Users className="w-12 h-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
            <p className="text-gray-600 dark:text-gray-400">Loading staff…</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <Users className="w-12 h-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
            <p className="text-gray-600 dark:text-gray-400">{error.message}</p>
          </div>
        ) : sorted.length === 0 ? (
          <div className="text-center py-12">
            <Users className="w-12 h-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No people found
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              Try adjusting your search or filter criteria
            </p>
          </div>
        ) : (
          <>
            {viewMode === 'list' && <ListView />}
            {viewMode === 'grid' && <GridView />}
            {viewMode === 'columns' && <ColumnsView />}
          </>
        )}
      </div>
    </div>
  );
}
