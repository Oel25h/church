import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { 
  getDashboardStats, 
  getUpcomingBirthdays, 
  getAttendanceTrend, 
  getGivingTrend,
  getRecentActivity,
  seedDemoData 
} from "../lib/api";
import { toast } from "sonner";
import {
  Users,
  UserCheck,
  UserPlus,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Cake,
  Activity,
  Database,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const [stats, setStats] = useState(null);
  const [birthdays, setBirthdays] = useState([]);
  const [attendanceTrend, setAttendanceTrend] = useState([]);
  const [givingTrend, setGivingTrend] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, birthdaysRes, activityRes] = await Promise.all([
        getDashboardStats(),
        getUpcomingBirthdays(),
        getRecentActivity(),
      ]);
      
      setStats(statsRes.data);
      setBirthdays(birthdaysRes.data);
      setRecentActivity(activityRes.data);

      // Fetch trends (admin/finance only)
      if (hasRole(["admin", "finance_admin"])) {
        const [attendanceRes, givingRes] = await Promise.all([
          getAttendanceTrend(),
          getGivingTrend(),
        ]);
        setAttendanceTrend(attendanceRes.data);
        setGivingTrend(givingRes.data);
      } else {
        const attendanceRes = await getAttendanceTrend();
        setAttendanceTrend(attendanceRes.data);
      }
    } catch (error) {
      console.error("Dashboard error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      await seedDemoData();
      toast.success("Demo data seeded successfully!");
      fetchDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to seed data");
    } finally {
      setSeeding(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString("en-US", { 
      month: "short", 
      day: "numeric" 
    });
  };

  const getChangeIndicator = (current, previous) => {
    if (!previous || previous === 0) return null;
    const change = ((current - previous) / previous) * 100;
    const isPositive = change >= 0;
    return (
      <span className={`flex items-center text-xs ${isPositive ? "text-success" : "text-destructive"}`}>
        {isPositive ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
        {Math.abs(change).toFixed(1)}%
      </span>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-muted animate-pulse rounded w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="dashboard">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-primary">
            {getGreeting()}, {user?.name?.split(" ")[0]}!
          </h1>
          <p className="text-muted-foreground mt-1">
            {new Date().toLocaleDateString("en-US", { 
              weekday: "long", 
              year: "numeric", 
              month: "long", 
              day: "numeric" 
            })}
          </p>
        </div>
        {hasRole("admin") && stats?.total_members === 0 && (
          <Button onClick={handleSeedData} disabled={seeding} data-testid="seed-data-btn">
            <Database className="w-4 h-4 mr-2" />
            {seeding ? "Seeding..." : "Load Demo Data"}
          </Button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="card-hover" data-testid="stat-total-members">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Members</p>
                <p className="text-3xl font-bold text-foreground mt-1">{stats?.total_members || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats?.active_members || 0} active
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover" data-testid="stat-attendance">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Last Sunday</p>
                <p className="text-3xl font-bold text-foreground mt-1">{stats?.last_sunday_attendance || 0}</p>
                <div className="mt-1">
                  {getChangeIndicator(stats?.last_sunday_attendance, stats?.prev_sunday_attendance)}
                </div>
              </div>
              <div className="w-12 h-12 rounded-lg bg-secondary/20 flex items-center justify-center">
                <UserCheck className="w-6 h-6 text-secondary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {hasRole(["admin", "finance_admin"]) && (
          <Card className="card-hover" data-testid="stat-giving">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Monthly Giving</p>
                  <p className="text-3xl font-bold text-foreground mt-1">
                    ${(stats?.monthly_giving || 0).toLocaleString()}
                  </p>
                  <div className="mt-1">
                    {getChangeIndicator(stats?.monthly_giving, stats?.prev_month_giving)}
                  </div>
                </div>
                <div className="w-12 h-12 rounded-lg bg-success/20 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="card-hover" data-testid="stat-visitors">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Visitors This Month</p>
                <p className="text-3xl font-bold text-foreground mt-1">{stats?.visitors_this_month || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">New faces</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center">
                <UserPlus className="w-6 h-6 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trend Chart */}
        <Card className="lg:col-span-2" data-testid="attendance-chart">
          <CardHeader>
            <CardTitle className="text-lg">Attendance Trend</CardTitle>
            <CardDescription>Weekly attendance over the past 8 weeks</CardDescription>
          </CardHeader>
          <CardContent>
            {attendanceTrend.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attendanceTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="week" 
                      tickFormatter={(val) => formatDate(val)}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ 
                        background: "hsl(var(--card))", 
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px"
                      }}
                    />
                    <Bar dataKey="attendance" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                No attendance data yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Birthdays This Week */}
        <Card data-testid="birthdays-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Cake className="w-5 h-5 text-secondary" />
                Birthdays This Week
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {birthdays.length > 0 ? (
              <ul className="space-y-3">
                {birthdays.slice(0, 5).map((person) => (
                  <li key={person.id} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{person.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(person.date)} • Turning {person.age}
                      </p>
                    </div>
                    {person.days_until === 0 ? (
                      <Badge className="bg-secondary text-secondary-foreground">Today!</Badge>
                    ) : (
                      <Badge variant="outline">{person.days_until}d</Badge>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-8">
                No birthdays this week
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Giving Trend (Finance only) and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {hasRole(["admin", "finance_admin"]) && (
          <Card className="lg:col-span-2" data-testid="giving-chart">
            <CardHeader>
              <CardTitle className="text-lg">Giving Trend</CardTitle>
              <CardDescription>Monthly contributions over the past 6 months</CardDescription>
            </CardHeader>
            <CardContent>
              {givingTrend.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={givingTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="month" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))" 
                        fontSize={12}
                        tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          background: "hsl(var(--card))", 
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px"
                        }}
                        formatter={(value) => [`$${value.toLocaleString()}`, "Amount"]}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="amount" 
                        stroke="hsl(var(--success))" 
                        strokeWidth={2}
                        dot={{ fill: "hsl(var(--success))", strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  No giving data yet
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Recent Activity */}
        <Card className={hasRole(["admin", "finance_admin"]) ? "" : "lg:col-span-3"} data-testid="activity-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivity.length > 0 ? (
              <ul className="space-y-3">
                {recentActivity.slice(0, 6).map((activity, index) => (
                  <li key={index} className="flex items-start gap-3 text-sm">
                    <div className={`w-2 h-2 rounded-full mt-1.5 ${
                      activity.type === "new_member" ? "bg-success" :
                      activity.type === "attendance" ? "bg-primary" :
                      "bg-secondary"
                    }`} />
                    <div className="flex-1">
                      <p className="text-foreground">{activity.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(activity.timestamp).toLocaleDateString()}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-8">
                No recent activity
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card data-testid="quick-actions">
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {hasRole("admin") && (
              <Link to="/members/new">
                <Button variant="outline" className="w-full justify-start" data-testid="quick-add-member">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add Member
                </Button>
              </Link>
            )}
            {hasRole(["admin", "usher"]) && (
              <Link to="/attendance">
                <Button variant="outline" className="w-full justify-start" data-testid="quick-record-attendance">
                  <Calendar className="w-4 h-4 mr-2" />
                  Record Attendance
                </Button>
              </Link>
            )}
            {hasRole(["admin", "finance_admin"]) && (
              <Link to="/finance">
                <Button variant="outline" className="w-full justify-start" data-testid="quick-add-contribution">
                  <DollarSign className="w-4 h-4 mr-2" />
                  Add Contribution
                </Button>
              </Link>
            )}
            <Link to="/members">
              <Button variant="outline" className="w-full justify-start" data-testid="quick-view-members">
                <Users className="w-4 h-4 mr-2" />
                View Members
                <ArrowRight className="w-4 h-4 ml-auto" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
