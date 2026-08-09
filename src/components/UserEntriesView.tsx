import React, { useState, useMemo } from 'react';
import { PeriodEntry } from '@/types/period';
import { Calendar, TrendingUp, Heart, Activity, AlertCircle, Filter, Download, Droplets, Brain, CalendarDays, ChartPie } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Area, AreaChart } from 'recharts';
import { format } from 'date-fns';
import { Separator } from '@/components/ui/separator';
import MoodDisplay from '@/components/MoodDisplay';
import { getMoodColor, getMoodEmoji } from '@/utils/moodUtils';

interface UserEntriesViewProps {
  entries: PeriodEntry[];
  userName: string;
}

const flowColors = {
  none: '#f3f4f6',
  light: '#fef3c7',
  medium: '#fed7aa',
  heavy: '#fecaca'
};

const flowBorderColors = {
  none: '#e5e7eb',
  light: '#fbbf24',
  medium: '#f97316',
  heavy: '#dc2626'
};

const flowLabels = {
  none: 'None',
  light: 'Light',
  medium: 'Medium',
  heavy: 'Heavy'
};



const UserEntriesView: React.FC<UserEntriesViewProps> = ({ entries, userName }) => {
  const [timeRange, setTimeRange] = useState<'all' | '30d' | '90d' | '1y'>('all'); // Changed to 'all' to show all data by default
  const [sortBy, setSortBy] = useState<'date' | 'flow' | 'mood'>('date');
  const [filterByFlow, setFilterByFlow] = useState<string>('all');
  const [filterByMood, setFilterByMood] = useState<string>('all');

  // Handle empty entries
  if (!entries || entries.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="rounded-full bg-muted p-4 mb-4">
            <Calendar className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No entries found</h3>
          <p className="text-sm text-muted-foreground text-center max-w-sm">
            {userName} hasn't logged any period data yet. Entries will appear here once they start tracking.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Filter entries based on time range
  const filteredEntries = useMemo(() => {
    let filtered = [...entries];
    
    // Time range filter
    if (timeRange !== 'all') {
      const now = new Date();
      const cutoff = new Date();
      if (timeRange === '30d') cutoff.setDate(now.getDate() - 30);
      else if (timeRange === '90d') cutoff.setDate(now.getDate() - 90);
      else if (timeRange === '1y') cutoff.setFullYear(now.getFullYear() - 1);
      
      filtered = filtered.filter(e => new Date(e.date) >= cutoff);
    }

    // Flow filter
    if (filterByFlow !== 'all') {
      filtered = filtered.filter(e => e.flow === filterByFlow);
    }

    // Mood filter
    if (filterByMood !== 'all') {
      filtered = filtered.filter(e => e.mood === filterByMood);
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === 'date') return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortBy === 'flow') {
        const flowOrder = { none: 0, light: 1, medium: 2, heavy: 3 };
        return flowOrder[b.flow] - flowOrder[a.flow];
      }
      if (sortBy === 'mood') return (b.mood || '').localeCompare(a.mood || '');
      return 0;
    });

    return filtered;
  }, [entries, timeRange, sortBy, filterByFlow, filterByMood]);

  // Calculate statistics
  const stats = useMemo(() => {
    const flowCounts = filteredEntries.reduce((acc, entry) => {
      acc[entry.flow] = (acc[entry.flow] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const moodCounts = filteredEntries.reduce((acc, entry) => {
      if (entry.mood) {
        acc[entry.mood] = (acc[entry.mood] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    const symptomCounts = filteredEntries.reduce((acc, entry) => {
      entry.symptoms.forEach(symptom => {
        acc[symptom] = (acc[symptom] || 0) + 1;
      });
      return acc;
    }, {} as Record<string, number>);

    return { flowCounts, moodCounts, symptomCounts };
  }, [filteredEntries]);

  // Prepare chart data
  const flowChartData = Object.entries(stats.flowCounts).map(([flow, count]) => ({
    name: flowLabels[flow as keyof typeof flowLabels],
    value: count,
    fill: flowBorderColors[flow as keyof typeof flowBorderColors]
  }));

  const moodChartData = Object.entries(stats.moodCounts).map(([mood, count]) => ({
    name: mood,
    value: count,
    fill: getMoodColor(mood),
    emoji: getMoodEmoji(mood)
  }));

  const symptomChartData = Object.entries(stats.symptomCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([symptom, count]) => ({
      symptom,
      count
    }));

  // Timeline data for flow intensity over time
  const timelineData = filteredEntries
    .slice(-30)
    .reverse()
    .map(entry => ({
      date: format(new Date(entry.date), 'MMM dd'),
      flow: { none: 0, light: 1, medium: 2, heavy: 3 }[entry.flow],
      mood: entry.mood && getMoodColor(entry.mood) !== '#6b7280' ? 5 : 3,
      symptoms: entry.symptoms.length
    }));

  // Radar chart data for symptoms
  const radarData = Object.entries(stats.symptomCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6)
    .map(([symptom, count]) => ({
      symptom,
      value: count,
      fullMark: Math.max(...Object.values(stats.symptomCounts))
    }));

  const allMoods = [...new Set(entries.map(e => e.mood).filter(Boolean))];
  const allFlows = ['none', 'light', 'medium', 'heavy'];

  const exportData = () => {
    const csvContent = [
      ['Date', 'Flow', 'Mood', 'Symptoms', 'Notes', 'First Day of Cycle'],
      ...filteredEntries.map(entry => [
        entry.date,
        entry.flow,
        entry.mood,
        entry.symptoms.join('; '),
        entry.notes,
        entry.isFirstDayOfCycle ? 'Yes' : 'No'
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${userName}_entries_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Filters and Controls */}
      <Card className="shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
                <SelectTrigger className="w-full sm:w-36">
                  <Calendar className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Time range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                  <SelectItem value="90d">Last 90 days</SelectItem>
                  <SelectItem value="1y">Last year</SelectItem>
                  <SelectItem value="all">All time</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterByFlow} onValueChange={setFilterByFlow}>
                <SelectTrigger className="w-full sm:w-36">
                  <Droplets className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Flow filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All flows</SelectItem>
                  {allFlows.map(flow => (
                    <SelectItem key={flow} value={flow}>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full border"
                          style={{ 
                            backgroundColor: flowColors[flow as keyof typeof flowColors],
                            borderColor: flowBorderColors[flow as keyof typeof flowBorderColors]
                          }}
                        />
                        {flowLabels[flow as keyof typeof flowLabels]}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterByMood} onValueChange={setFilterByMood}>
                <SelectTrigger className="w-full sm:w-36">
                  <Brain className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Mood filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All moods</SelectItem>
                  {allMoods.map(mood => (
                    <SelectItem key={mood} value={mood}>
                      <MoodDisplay mood={mood} variant="default" size="sm" />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                <SelectTrigger className="w-full sm:w-36">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Sort by Date</SelectItem>
                  <SelectItem value="flow">Sort by Flow</SelectItem>
                  <SelectItem value="mood">Sort by Mood</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={exportData} variant="outline" size="sm" className="w-full sm:w-auto">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Entries</p>
                <p className="text-3xl font-bold mt-1">{filteredEntries.length}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {entries.length !== filteredEntries.length && 
                    `of ${entries.length} total`
                  }
                </p>
              </div>
              <div className="rounded-full bg-blue-100 p-3">
                <CalendarDays className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Period Days</p>
                <p className="text-3xl font-bold mt-1">
                  {filteredEntries.filter(e => e.flow !== 'none').length}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {filteredEntries.length > 0 
                    ? `${((filteredEntries.filter(e => e.flow !== 'none').length / filteredEntries.length) * 100).toFixed(0)}% of entries`
                    : 'No data'
                  }
                </p>
              </div>
              <div className="rounded-full bg-red-100 p-3">
                <Droplets className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg Symptoms</p>
                <p className="text-3xl font-bold mt-1">
                  {filteredEntries.length > 0 
                    ? (filteredEntries.reduce((sum, e) => sum + e.symptoms.length, 0) / filteredEntries.length).toFixed(1)
                    : 0}
                </p>
                <p className="text-xs text-muted-foreground mt-1">per entry</p>
              </div>
              <div className="rounded-full bg-purple-100 p-3">
                <Activity className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Cycles</p>
                <p className="text-3xl font-bold mt-1">
                  {filteredEntries.filter(e => e.isFirstDayOfCycle).length}
                </p>
                <p className="text-xs text-muted-foreground mt-1">tracked</p>
              </div>
              <div className="rounded-full bg-green-100 p-3">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Flow Distribution */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Flow Distribution</CardTitle>
                <CardDescription>Breakdown of flow intensity</CardDescription>
              </div>
              <Droplets className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            {flowChartData.length > 0 ? (
              <ChartContainer
                config={{
                  value: {
                    label: "Count",
                    color: "hsl(var(--chart-1))",
                  },
                }}
                className="h-[250px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={flowChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value}`}
                      outerRadius={80}
                      dataKey="value"
                    >
                      {flowChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <p className="text-muted-foreground text-center py-8">No flow data available</p>
            )}
          </CardContent>
        </Card>

        {/* Mood Distribution */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Mood Distribution</CardTitle>
                <CardDescription>Emotional patterns tracked</CardDescription>
              </div>
              <Brain className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            {moodChartData.length > 0 ? (
              <ChartContainer
                config={{
                  value: {
                    label: "Count",
                    color: "hsl(var(--chart-2))",
                  },
                }}
                className="h-[250px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={moodChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value}`}
                      outerRadius={80}
                      dataKey="value"
                    >
                      {moodChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <p className="text-muted-foreground text-center py-8">No mood data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Timeline Chart */}
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Flow Intensity Timeline</CardTitle>
              <CardDescription>Track patterns over time</CardDescription>
            </div>
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          {timelineData.length > 0 ? (
            <ChartContainer
              config={{
                flow: {
                  label: "Flow Intensity",
                  color: "hsl(var(--chart-3))",
                },
                symptoms: {
                  label: "Symptoms Count",
                  color: "hsl(var(--chart-4))",
                },
              }}
              className="h-[300px]"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis yAxisId="left" domain={[0, 3]} ticks={[0, 1, 2, 3]} fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" fontSize={12} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="flow"
                    stroke="var(--color-flow)"
                    strokeWidth={2}
                    dot={{ fill: "var(--color-flow)" }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="symptoms"
                    stroke="var(--color-symptoms)"
                    strokeWidth={2}
                    dot={{ fill: "var(--color-symptoms)" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          ) : (
            <p className="text-muted-foreground text-center py-8">No timeline data available</p>
          )}
        </CardContent>
      </Card>

      {/* Symptoms Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Symptoms Bar Chart */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Top Symptoms</CardTitle>
                <CardDescription>Most frequently reported</CardDescription>
              </div>
              <Activity className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            {symptomChartData.length > 0 ? (
              <ChartContainer
                config={{
                  count: {
                    label: "Occurrences",
                    color: "hsl(var(--chart-5))",
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={symptomChartData} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="symptom" type="category" width={100} fontSize={12} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="count" fill="var(--color-count)" />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <p className="text-muted-foreground text-center py-8">No symptom data available</p>
            )}
          </CardContent>
        </Card>

        {/* Symptoms Radar Chart */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Symptom Pattern</CardTitle>
                <CardDescription>Visual symptom frequency</CardDescription>
              </div>
              <ChartPie className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            {radarData.length > 0 ? (
              <ChartContainer
                config={{
                  value: {
                    label: "Frequency",
                    color: "hsl(var(--chart-1))",
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="symptom" fontSize={12} />
                    <PolarRadiusAxis angle={90} domain={[0, 'dataMax']} />
                    <Radar
                      name="Frequency"
                      dataKey="value"
                      stroke="var(--color-value)"
                      fill="var(--color-value)"
                      fillOpacity={0.6}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                  </RadarChart>
                </ResponsiveContainer>
              </ChartContainer>
            ) : (
              <p className="text-muted-foreground text-center py-8">Not enough data for radar chart</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detailed Entries List */}
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Entry Details</CardTitle>
              <CardDescription>{filteredEntries.length} entries shown</CardDescription>
            </div>
            <Calendar className="h-5 w-5 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
            {filteredEntries.map((entry, index) => (
              <div 
                key={entry.id} 
                className="group relative border rounded-lg p-4 hover:shadow-sm transition-all hover:border-primary/20 bg-card"
              >
                <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg transition-all group-hover:w-2"
                  style={{ backgroundColor: flowBorderColors[entry.flow] }}
                />
                <div className="pl-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm">
                        {format(new Date(entry.date), 'EEEE, MMMM d, yyyy')}
                      </span>
                      {entry.isFirstDayOfCycle && (
                        <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-xs">
                          <TrendingUp className="w-3 h-3 mr-1" />
                          Cycle Start
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Entry #{filteredEntries.length - index}
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap gap-2 mb-3">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                      style={{ 
                        backgroundColor: flowColors[entry.flow],
                        color: entry.flow === 'none' ? '#6b7280' : flowBorderColors[entry.flow]
                      }}
                    >
                      <Droplets className="w-3 h-3" />
                      {flowLabels[entry.flow]}
                    </div>
                    
                    {entry.mood && (
                      <MoodDisplay mood={entry.mood} variant="badge" size="sm" />
                    )}
                  </div>

                  {entry.symptoms.length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs text-muted-foreground mb-1.5">Symptoms:</p>
                      <div className="flex flex-wrap gap-1">
                        {entry.symptoms.map((symptom, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs px-2 py-0.5">
                            {symptom}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {entry.notes && (
                    <div className="mt-3 p-3 bg-muted/50 rounded-md">
                      <p className="text-sm text-muted-foreground italic">"{entry.notes}"</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserEntriesView;