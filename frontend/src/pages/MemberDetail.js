import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getMember, updateMember, getMemberContributions } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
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
  ArrowLeft,
  Pencil,
  Save,
  X,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  Users,
  Building2,
  DollarSign,
  FileText,
} from "lucide-react";

const statusLabels = {
  first_time_visitor: "First-time Visitor",
  regular_visitor: "Regular Visitor",
  new_member: "New Member",
  active_member: "Active Member",
  inactive_member: "Inactive",
};

export default function MemberDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { hasRole, user } = useAuth();
  
  const [member, setMember] = useState(null);
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(searchParams.get("edit") === "true");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  const isOwnProfile = user?.member_id === id;
  const canEdit = hasRole("admin") || isOwnProfile;
  const canViewGiving = hasRole(["admin", "finance_admin"]) || isOwnProfile;

  useEffect(() => {
    fetchMember();
  }, [id]);

  const fetchMember = async () => {
    try {
      const response = await getMember(id);
      setMember(response.data);
      setForm(response.data);
      
      if (canViewGiving) {
        const contribResponse = await getMemberContributions(id);
        setContributions(contribResponse.data);
      }
    } catch (error) {
      toast.error("Failed to load member");
      navigate("/members");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updateData = { ...form };
      delete updateData.id;
      delete updateData.created_at;
      delete updateData.updated_at;
      delete updateData.departments;
      delete updateData.groups;
      
      const response = await updateMember(id, updateData);
      setMember(response.data);
      setEditing(false);
      toast.success("Member updated");
    } catch (error) {
      toast.error("Failed to update member");
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setForm({ ...form, photo_url: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-muted animate-pulse rounded w-48" />
        <div className="h-96 bg-muted animate-pulse rounded-lg" />
      </div>
    );
  }

  if (!member) return null;

  const getInitials = () => {
    return `${member.first_name?.[0] || ""}${member.last_name?.[0] || ""}`.toUpperCase();
  };

  const totalGiving = contributions.reduce((sum, c) => sum + c.amount, 0);

  return (
    <div className="space-y-6" data-testid="member-detail">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/members")} data-testid="back-btn">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Members
        </Button>
        {canEdit && !editing && (
          <Button variant="outline" onClick={() => setEditing(true)} data-testid="edit-btn">
            <Pencil className="w-4 h-4 mr-2" />
            Edit Profile
          </Button>
        )}
        {editing && (
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => { setEditing(false); setForm(member); }} data-testid="cancel-edit">
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} data-testid="save-btn">
              <Save className="w-4 h-4 mr-2" />
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        )}
      </div>

      {/* Profile Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div className="relative">
              <Avatar className="w-24 h-24">
                <AvatarImage src={editing ? form.photo_url : member.photo_url} />
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              {editing && (
                <label className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-2 cursor-pointer hover:bg-primary/90">
                  <Pencil className="w-4 h-4" />
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                </label>
              )}
            </div>
            <div className="flex-1">
              {editing ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>First Name</Label>
                    <Input
                      value={form.first_name || ""}
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                      data-testid="first-name-input"
                    />
                  </div>
                  <div>
                    <Label>Last Name</Label>
                    <Input
                      value={form.last_name || ""}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                      data-testid="last-name-input"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <h1 className="text-2xl font-bold text-primary">
                    {member.first_name} {member.last_name}
                  </h1>
                  <Badge variant="outline" className="mt-2">
                    {statusLabels[member.membership_status]}
                  </Badge>
                </div>
              )}
              
              <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
                {(editing ? form.email : member.email) && (
                  <span className="flex items-center gap-1">
                    <Mail className="w-4 h-4" />
                    {editing ? (
                      <Input
                        type="email"
                        value={form.email || ""}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="h-8 w-48"
                      />
                    ) : member.email}
                  </span>
                )}
                {(editing ? form.phone : member.phone) && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-4 h-4" />
                    {editing ? (
                      <Input
                        value={form.phone || ""}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="h-8 w-36"
                      />
                    ) : member.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="info" className="w-full">
        <TabsList>
          <TabsTrigger value="info" data-testid="tab-info">Information</TabsTrigger>
          <TabsTrigger value="involvement" data-testid="tab-involvement">Involvement</TabsTrigger>
          {canViewGiving && (
            <TabsTrigger value="giving" data-testid="tab-giving">Giving History</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="info" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Personal Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {editing ? (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Date of Birth</Label>
                        <Input
                          type="date"
                          value={form.date_of_birth || ""}
                          onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Gender</Label>
                        <Select 
                          value={form.gender || ""} 
                          onValueChange={(v) => setForm({ ...form, gender: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="male">Male</SelectItem>
                            <SelectItem value="female">Female</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label>Marital Status</Label>
                      <Select 
                        value={form.marital_status || ""} 
                        onValueChange={(v) => setForm({ ...form, marital_status: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="single">Single</SelectItem>
                          <SelectItem value="married">Married</SelectItem>
                          <SelectItem value="divorced">Divorced</SelectItem>
                          <SelectItem value="widowed">Widowed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Address</Label>
                      <Textarea
                        value={form.address || ""}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        rows={2}
                      />
                    </div>
                    <div>
                      <Label>Occupation</Label>
                      <Input
                        value={form.occupation || ""}
                        onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <InfoRow icon={Calendar} label="Date of Birth" value={member.date_of_birth} />
                    <InfoRow icon={Users} label="Gender" value={member.gender} />
                    <InfoRow icon={Users} label="Marital Status" value={member.marital_status} />
                    <InfoRow icon={MapPin} label="Address" value={member.address} />
                    <InfoRow icon={Briefcase} label="Occupation" value={member.occupation} />
                  </>
                )}
              </CardContent>
            </Card>

            {/* Church Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Church Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {editing ? (
                  <>
                    <div>
                      <Label>Membership Status</Label>
                      <Select 
                        value={form.membership_status || ""} 
                        onValueChange={(v) => setForm({ ...form, membership_status: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="first_time_visitor">First-time Visitor</SelectItem>
                          <SelectItem value="regular_visitor">Regular Visitor</SelectItem>
                          <SelectItem value="new_member">New Member</SelectItem>
                          <SelectItem value="active_member">Active Member</SelectItem>
                          <SelectItem value="inactive_member">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>First Visit</Label>
                        <Input
                          type="date"
                          value={form.date_first_visit || ""}
                          onChange={(e) => setForm({ ...form, date_first_visit: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Date Joined</Label>
                        <Input
                          type="date"
                          value={form.date_joined || ""}
                          onChange={(e) => setForm({ ...form, date_joined: e.target.value })}
                        />
                      </div>
                    </div>
                    <div>
                      <Label>How did they hear about us?</Label>
                      <Input
                        value={form.how_heard || ""}
                        onChange={(e) => setForm({ ...form, how_heard: e.target.value })}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <InfoRow label="Status" value={statusLabels[member.membership_status]} />
                    <InfoRow label="First Visit" value={member.date_first_visit} />
                    <InfoRow label="Date Joined" value={member.date_joined} />
                    <InfoRow label="Baptized" value={member.baptized ? `Yes (${member.baptism_date || "Date unknown"})` : "No"} />
                    <InfoRow label="How They Found Us" value={member.how_heard} />
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="involvement" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Building2 className="w-5 h-5" />
                  Departments
                </CardTitle>
              </CardHeader>
              <CardContent>
                {member.departments?.length > 0 ? (
                  <ul className="space-y-3">
                    {member.departments.map((dept) => (
                      <li key={dept.id} className="flex items-center justify-between">
                        <Link to={`/departments/${dept.id}`} className="hover:underline font-medium">
                          {dept.name}
                        </Link>
                        <Badge variant="outline">{dept.role}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-sm">Not serving in any department</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Groups
                </CardTitle>
              </CardHeader>
              <CardContent>
                {member.groups?.length > 0 ? (
                  <ul className="space-y-3">
                    {member.groups.map((group) => (
                      <li key={group.id}>
                        <Link to={`/groups/${group.id}`} className="hover:underline font-medium">
                          {group.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-sm">Not in any groups</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {canViewGiving && (
          <TabsContent value="giving" className="mt-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <DollarSign className="w-5 h-5" />
                      Giving History
                    </CardTitle>
                    <CardDescription>
                      Total: ${totalGiving.toLocaleString()}
                    </CardDescription>
                  </div>
                  <Link to={`/giving-statement/${member.id}`}>
                    <Button variant="outline" size="sm" data-testid="view-statement-btn">
                      <FileText className="w-4 h-4 mr-2" />
                      View Statement
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {contributions.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {contributions.map((contrib) => (
                        <TableRow key={contrib.id}>
                          <TableCell>{new Date(contrib.contribution_date).toLocaleDateString()}</TableCell>
                          <TableCell className="capitalize">{contrib.category}</TableCell>
                          <TableCell className="capitalize">{contrib.payment_method}</TableCell>
                          <TableCell className="text-right font-medium">${contrib.amount.toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-muted-foreground text-sm text-center py-8">
                    No giving records found
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3">
      {Icon && <Icon className="w-4 h-4 text-muted-foreground mt-0.5" />}
      <div>
        <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
        <p className="text-sm capitalize">{value}</p>
      </div>
    </div>
  );
}
