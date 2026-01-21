import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getServiceAttendance, createServiceAttendance } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { toast } from "sonner";
import { 
  Plus, 
  Calendar, 
  Users, 
  UserPlus, 
  Baby,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

export default function Attendance() {
  const { hasRole } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    service_date: new Date().toISOString().split("T")[0],
    service_type: "first_service",
    adult_count: 0,
    child_count: 0,
    visitor_count: 0,
    notes: "",
  });

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    try {
      const response = await getServiceAttendance();
      setRecords(response.data);
    } catch (error) {
      toast.error("Failed to load attendance records");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (form.adult_count < 0 || form.child_count < 0 || form.visitor_count < 0) {
      toast.error("Counts cannot be negative");
      return;
    }
    setSaving(true);
    try {
      const response = await createServiceAttendance(form);
      setRecords([response.data, ...records]);
      setShowAdd(false);
      setForm({
        service_date: new Date().toISOString().split("T")[0],
        service_type: "first_service",
        adult_count: 0,
        child_count: 0,
        visitor_count: 0,
        notes: "",
      });
      toast.success("Attendance recorded");
    } catch (error) {
      toast.error("Failed to record attendance");
    } finally {
      setSaving(false);
    }
  };

  // Calculate stats
  const totalAttendance = form.adult_count + form.child_count + form.visitor_count;
  
  // Get last 8 weeks for chart
  const chartData = records
    .slice(0, 16)
    .reduce((acc, record) => {
      const existing = acc.find(r => r.date === record.service_date);
      if (existing) {
        existing.adults += record.adult_count;
        existing.children += record.child_count;
        existing.visitors += record.visitor_count;
        existing.total += record.total_count;
      } else {
        acc.push({
          date: record.service_date,
          adults: record.adult_count,
          children: record.child_count,
          visitors: record.visitor_count,
          total: record.total_count,
        });
      }
      return acc;
    }, [])
    .slice(0, 8)
    .reverse();

  // Calculate week-over-week change
  const thisWeekTotal = records.slice(0, 2).reduce((sum, r) => sum + r.total_count, 0);
  const lastWeekTotal = records.slice(2, 4).reduce((sum, r) => sum + r.total_count, 0);
  const weekChange = lastWeekTotal > 0 ? ((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100 : 0;

  const serviceTypeLabels = {
    first_service: "First Service",
    second_service: "Second Service",
    special_service: "Special Service",
    midweek: "Midweek Service",
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-muted animate-pulse rounded w-48" />
        <div className="h-64 bg-muted animate-pulse rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="attendance-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">Service Attendance</h1>
          <p className="text-muted-foreground">
            Track attendance for church services
          </p>
        </div>
        {hasRole(["admin", "usher"]) && (
          <Button onClick={() => setShowAdd(true)} data-testid="record-attendance-btn">
            <Plus className="w-4 h-4 mr-2" />
            Record Attendance
          </Button>
        )}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">This Week</p>
                <p className="text-2xl font-bold">{thisWeekTotal}</p>
              </div>
              <div className={`flex items-center text-sm ${weekChange >= 0 ? "text-success" : "text-destructive"}`}>
                {weekChange >= 0 ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
                {Math.abs(weekChange).toFixed(1)}%
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg Adults</p>
                <p className="text-xl font-bold">
                  {records.length > 0 
                    ? Math.round(records.reduce((sum, r) => sum + r.adult_count, 0) / records.length)
                    : 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-secondary/20 flex items-center justify-center">
                <Baby className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg Children</p>
                <p className="text-xl font-bold">
                  {records.length > 0 
                    ? Math.round(records.reduce((sum, r) => sum + r.child_count, 0) / records.length)
                    : 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <UserPlus className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg Visitors</p>
                <p className="text-xl font-bold">
                  {records.length > 0 
                    ? Math.round(records.reduce((sum, r) => sum + r.visitor_count, 0) / records.length)
                    : 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Attendance Trend</CardTitle>
            <CardDescription>Breakdown by category over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => new Date(val).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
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
                  <Legend />
                  <Bar dataKey="adults" name="Adults" fill="hsl(var(--primary))" stackId="a" />
                  <Bar dataKey="children" name="Children" fill="hsl(var(--secondary))" stackId="a" />
                  <Bar dataKey="visitors" name="Visitors" fill="hsl(var(--success))" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Records Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Reports</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {records.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead className="text-center">Adults</TableHead>
                  <TableHead className="text-center">Children</TableHead>
                  <TableHead className="text-center">Visitors</TableHead>
                  <TableHead className="text-center">Total</TableHead>
                  <TableHead className="hidden md:table-cell">Submitted By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium">
                      {new Date(record.service_date).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {serviceTypeLabels[record.service_type] || record.service_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">{record.adult_count}</TableCell>
                    <TableCell className="text-center">{record.child_count}</TableCell>
                    <TableCell className="text-center">{record.visitor_count}</TableCell>
                    <TableCell className="text-center font-bold">{record.total_count}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">
                      {record.submitted_by_name}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center justify-center py-16">
              <Calendar className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No records yet</h3>
              <p className="text-muted-foreground text-sm">Submit your first attendance report</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Service Attendance</DialogTitle>
            <DialogDescription>Enter attendance numbers for a service</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Service Date</Label>
                <Input
                  type="date"
                  value={form.service_date}
                  onChange={(e) => setForm({ ...form, service_date: e.target.value })}
                  data-testid="service-date"
                />
              </div>
              <div>
                <Label>Service Type</Label>
                <Select
                  value={form.service_type}
                  onValueChange={(v) => setForm({ ...form, service_type: v })}
                >
                  <SelectTrigger data-testid="service-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="first_service">First Service (8am)</SelectItem>
                    <SelectItem value="second_service">Second Service (10am)</SelectItem>
                    <SelectItem value="special_service">Special Service</SelectItem>
                    <SelectItem value="midweek">Midweek Service</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Adults</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.adult_count}
                  onChange={(e) => setForm({ ...form, adult_count: parseInt(e.target.value) || 0 })}
                  data-testid="adult-count"
                />
              </div>
              <div>
                <Label>Children</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.child_count}
                  onChange={(e) => setForm({ ...form, child_count: parseInt(e.target.value) || 0 })}
                  data-testid="child-count"
                />
              </div>
              <div>
                <Label>Visitors</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.visitor_count}
                  onChange={(e) => setForm({ ...form, visitor_count: parseInt(e.target.value) || 0 })}
                  data-testid="visitor-count"
                />
              </div>
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Total Attendance</p>
              <p className="text-3xl font-bold text-primary">{totalAttendance}</p>
            </div>

            <div>
              <Label>Notes (optional)</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Any special notes about this service..."
                rows={2}
                data-testid="notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving} data-testid="submit-attendance">
              {saving ? "Submitting..." : "Submit Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
