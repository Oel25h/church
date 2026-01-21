import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { 
  getDepartment, 
  getDepartmentMembers, 
  addDepartmentMember, 
  removeDepartmentMember,
  getMembers,
  recordDepartmentAttendance,
  getDepartmentAttendance 
} from "../lib/api";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Checkbox } from "../components/ui/checkbox";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2, Users, Calendar, Mail, Phone, ClipboardCheck } from "lucide-react";

export default function DepartmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  
  const [department, setDepartment] = useState(null);
  const [members, setMembers] = useState([]);
  const [allMembers, setAllMembers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showAttendance, setShowAttendance] = useState(false);
  const [selectedMember, setSelectedMember] = useState("");
  const [memberRole, setMemberRole] = useState("member");
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split("T")[0]);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [deptRes, membersRes, allMembersRes, attendanceRes] = await Promise.all([
        getDepartment(id),
        getDepartmentMembers(id),
        getMembers(),
        getDepartmentAttendance(id),
      ]);
      setDepartment(deptRes.data);
      setMembers(membersRes.data);
      setAllMembers(allMembersRes.data);
      setAttendance(attendanceRes.data);
      
      // Initialize attendance records
      const records = {};
      membersRes.data.forEach(m => {
        records[m.id] = true;
      });
      setAttendanceRecords(records);
    } catch (error) {
      toast.error("Failed to load department");
      navigate("/departments");
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedMember) return;
    setSaving(true);
    try {
      await addDepartmentMember(id, { member_id: selectedMember, role: memberRole });
      toast.success("Member added to department");
      fetchData();
      setShowAddMember(false);
      setSelectedMember("");
      setMemberRole("member");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to add member");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await removeDepartmentMember(id, memberId);
      toast.success("Member removed from department");
      setMembers(members.filter(m => m.id !== memberId));
    } catch (error) {
      toast.error("Failed to remove member");
    }
  };

  const handleRecordAttendance = async () => {
    setSaving(true);
    try {
      const attendanceList = Object.entries(attendanceRecords).map(([member_id, present]) => ({
        member_id,
        present,
      }));
      
      await recordDepartmentAttendance({
        department_id: id,
        meeting_date: attendanceDate,
        attendance: attendanceList,
      });
      
      toast.success("Attendance recorded");
      setShowAttendance(false);
      fetchData();
    } catch (error) {
      toast.error("Failed to record attendance");
    } finally {
      setSaving(false);
    }
  };

  const availableMembers = allMembers.filter(
    m => !members.some(dm => dm.id === m.id)
  );

  const getInitials = (firstName, lastName) => {
    return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
  };

  // Group attendance by date
  const attendanceByDate = attendance.reduce((acc, record) => {
    if (!acc[record.meeting_date]) {
      acc[record.meeting_date] = [];
    }
    acc[record.meeting_date].push(record);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-muted animate-pulse rounded w-48" />
        <div className="h-64 bg-muted animate-pulse rounded-lg" />
      </div>
    );
  }

  if (!department) return null;

  return (
    <div className="space-y-6" data-testid="department-detail">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate("/departments")} data-testid="back-btn">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-primary">{department.name}</h1>
            <p className="text-muted-foreground">{department.description}</p>
          </div>
        </div>
        {hasRole(["admin", "department_head"]) && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowAttendance(true)} data-testid="record-attendance-btn">
              <ClipboardCheck className="w-4 h-4 mr-2" />
              Take Attendance
            </Button>
            <Button onClick={() => setShowAddMember(true)} data-testid="add-member-btn">
              <Plus className="w-4 h-4 mr-2" />
              Add Member
            </Button>
          </div>
        )}
      </div>

      {/* Leader Info */}
      {department.head_member && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <Avatar className="w-12 h-12">
                <AvatarFallback className="bg-secondary text-secondary-foreground">
                  {getInitials(department.head_member.first_name, department.head_member.last_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="font-medium">
                  {department.head_member.first_name} {department.head_member.last_name}
                </p>
                <Badge variant="outline" className="mt-1">Department Head</Badge>
              </div>
              <div className="hidden sm:flex gap-4 text-sm text-muted-foreground">
                {department.head_member.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-4 h-4" />
                    {department.head_member.phone}
                  </span>
                )}
                {department.head_member.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="w-4 h-4" />
                    {department.head_member.email}
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="members">
        <TabsList>
          <TabsTrigger value="members" data-testid="tab-members">
            <Users className="w-4 h-4 mr-2" />
            Members ({members.length})
          </TabsTrigger>
          <TabsTrigger value="attendance" data-testid="tab-attendance">
            <Calendar className="w-4 h-4 mr-2" />
            Attendance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="members" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {members.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="hidden md:table-cell">Contact</TableHead>
                      <TableHead className="hidden md:table-cell">Joined</TableHead>
                      {hasRole(["admin", "department_head"]) && (
                        <TableHead className="text-right">Actions</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={member.photo_url} />
                              <AvatarFallback className="text-xs">
                                {getInitials(member.first_name, member.last_name)}
                              </AvatarFallback>
                            </Avatar>
                            <Link to={`/members/${member.id}`} className="hover:underline">
                              {member.first_name} {member.last_name}
                            </Link>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {member.department_role}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                          {member.phone || member.email || "-"}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                          {member.date_joined_department 
                            ? new Date(member.date_joined_department).toLocaleDateString() 
                            : "-"}
                        </TableCell>
                        {hasRole(["admin", "department_head"]) && (
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveMember(member.id)}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center py-16">
                  <Users className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium">No members yet</h3>
                  <p className="text-muted-foreground text-sm">Add members to this department</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Attendance History</CardTitle>
              <CardDescription>Meeting attendance records</CardDescription>
            </CardHeader>
            <CardContent>
              {Object.keys(attendanceByDate).length > 0 ? (
                <div className="space-y-4">
                  {Object.entries(attendanceByDate)
                    .sort(([a], [b]) => new Date(b) - new Date(a))
                    .slice(0, 10)
                    .map(([date, records]) => {
                      const present = records.filter(r => r.present).length;
                      const total = records.length;
                      return (
                        <div key={date} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                          <div>
                            <p className="font-medium">{new Date(date).toLocaleDateString("en-US", { 
                              weekday: "long", 
                              year: "numeric", 
                              month: "long", 
                              day: "numeric" 
                            })}</p>
                          </div>
                          <Badge variant="outline">
                            {present}/{total} present ({Math.round((present/total) * 100)}%)
                          </Badge>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No attendance records yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Member Dialog */}
      <Dialog open={showAddMember} onOpenChange={setShowAddMember}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Member to Department</DialogTitle>
            <DialogDescription>Select a member to add to {department.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Member</Label>
              <Select value={selectedMember} onValueChange={setSelectedMember}>
                <SelectTrigger data-testid="select-member">
                  <SelectValue placeholder="Select a member" />
                </SelectTrigger>
                <SelectContent>
                  {availableMembers.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.first_name} {m.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Role</Label>
              <Select value={memberRole} onValueChange={setMemberRole}>
                <SelectTrigger data-testid="select-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="head">Head</SelectItem>
                  <SelectItem value="assistant">Assistant</SelectItem>
                  <SelectItem value="member">Member</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddMember(false)}>Cancel</Button>
            <Button onClick={handleAddMember} disabled={!selectedMember || saving} data-testid="confirm-add-member">
              {saving ? "Adding..." : "Add Member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Attendance Dialog */}
      <Dialog open={showAttendance} onOpenChange={setShowAttendance}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Attendance</DialogTitle>
            <DialogDescription>Mark attendance for today's meeting</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Meeting Date</Label>
              <Input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                data-testid="attendance-date"
              />
            </div>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {members.map((member) => (
                <div key={member.id} className="flex items-center gap-3 p-2 hover:bg-muted rounded-md">
                  <Checkbox
                    checked={attendanceRecords[member.id] ?? true}
                    onCheckedChange={(checked) => 
                      setAttendanceRecords({ ...attendanceRecords, [member.id]: checked })
                    }
                    id={`attendance-${member.id}`}
                  />
                  <label htmlFor={`attendance-${member.id}`} className="flex-1 cursor-pointer">
                    {member.first_name} {member.last_name}
                  </label>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAttendance(false)}>Cancel</Button>
            <Button onClick={handleRecordAttendance} disabled={saving} data-testid="save-attendance">
              {saving ? "Saving..." : "Save Attendance"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
