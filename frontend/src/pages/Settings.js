import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { 
  getChurchSettings, 
  updateChurchSettings, 
  getUsers, 
  updateUserRole, 
  deleteUser,
  getCategories,
  updateCategories,
} from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";
import { toast } from "sonner";
import { Church, Users, Settings2, Save, Trash2 } from "lucide-react";

const roleLabels = {
  admin: "Church Admin",
  finance_admin: "Finance Admin",
  department_head: "Department Head",
  group_leader: "Group Leader",
  usher: "Usher",
  member: "Member",
};

export default function Settings() {
  const { user } = useAuth();
  const [churchSettings, setChurchSettings] = useState({
    church_name: "",
    address: "",
    phone: "",
    email: "",
    logo_url: "",
    service_times: [],
    fiscal_year_start: 1,
  });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [settingsRes, usersRes] = await Promise.all([
        getChurchSettings(),
        getUsers(),
      ]);
      setChurchSettings(settingsRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveChurch = async () => {
    setSaving(true);
    try {
      await updateChurchSettings(churchSettings);
      toast.success("Church settings saved");
    } catch (error) {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await updateUserRole(userId, newRole);
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
      toast.success("Role updated");
    } catch (error) {
      toast.error("Failed to update role");
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserId) return;
    try {
      await deleteUser(deleteUserId);
      setUsers(users.filter(u => u.id !== deleteUserId));
      toast.success("User deleted");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to delete user");
    } finally {
      setDeleteUserId(null);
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

  return (
    <div className="space-y-6" data-testid="settings-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary">Settings</h1>
        <p className="text-muted-foreground">
          Manage church profile and system settings
        </p>
      </div>

      <Tabs defaultValue="church">
        <TabsList>
          <TabsTrigger value="church" data-testid="tab-church">
            <Church className="w-4 h-4 mr-2" />
            Church Profile
          </TabsTrigger>
          <TabsTrigger value="users" data-testid="tab-users">
            <Users className="w-4 h-4 mr-2" />
            Users
          </TabsTrigger>
        </TabsList>

        <TabsContent value="church" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Church Information</CardTitle>
              <CardDescription>Update your church's basic information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="church_name">Church Name</Label>
                  <Input
                    id="church_name"
                    value={churchSettings.church_name}
                    onChange={(e) => setChurchSettings({ ...churchSettings, church_name: e.target.value })}
                    placeholder="Grace Community Church"
                    data-testid="church-name"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={churchSettings.phone || ""}
                    onChange={(e) => setChurchSettings({ ...churchSettings, phone: e.target.value })}
                    placeholder="(555) 123-4567"
                    data-testid="church-phone"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={churchSettings.email || ""}
                  onChange={(e) => setChurchSettings({ ...churchSettings, email: e.target.value })}
                  placeholder="info@gracechurch.org"
                  data-testid="church-email"
                />
              </div>
              <div>
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={churchSettings.address || ""}
                  onChange={(e) => setChurchSettings({ ...churchSettings, address: e.target.value })}
                  placeholder="123 Main Street, City, State 12345"
                  data-testid="church-address"
                />
              </div>
              <div>
                <Label>Fiscal Year Start Month</Label>
                <Select
                  value={String(churchSettings.fiscal_year_start)}
                  onValueChange={(v) => setChurchSettings({ ...churchSettings, fiscal_year_start: parseInt(v) })}
                >
                  <SelectTrigger data-testid="fiscal-year">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">January</SelectItem>
                    <SelectItem value="2">February</SelectItem>
                    <SelectItem value="3">March</SelectItem>
                    <SelectItem value="4">April</SelectItem>
                    <SelectItem value="5">May</SelectItem>
                    <SelectItem value="6">June</SelectItem>
                    <SelectItem value="7">July</SelectItem>
                    <SelectItem value="8">August</SelectItem>
                    <SelectItem value="9">September</SelectItem>
                    <SelectItem value="10">October</SelectItem>
                    <SelectItem value="11">November</SelectItem>
                    <SelectItem value="12">December</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleSaveChurch} disabled={saving} data-testid="save-church-btn">
                <Save className="w-4 h-4 mr-2" />
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">User Management</CardTitle>
              <CardDescription>Manage user accounts and roles</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.name}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <Select
                          value={u.role}
                          onValueChange={(v) => handleRoleChange(u.id, v)}
                          disabled={u.id === user?.id}
                        >
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Church Admin</SelectItem>
                            <SelectItem value="finance_admin">Finance Admin</SelectItem>
                            <SelectItem value="department_head">Department Head</SelectItem>
                            <SelectItem value="group_leader">Group Leader</SelectItem>
                            <SelectItem value="usher">Usher</SelectItem>
                            <SelectItem value="member">Member</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        {u.id !== user?.id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteUserId(u.id)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Delete User Dialog */}
      <AlertDialog open={!!deleteUserId} onOpenChange={() => setDeleteUserId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this user? They will lose access to the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
