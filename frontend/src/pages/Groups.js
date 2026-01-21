import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getGroups, createGroup, deleteGroup, getMembers } from "../lib/api";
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
import { Plus, Users, UsersRound, Trash2, Eye, MapPin, Clock } from "lucide-react";

const categoryColors = {
  "Sunday School": "bg-primary/10 text-primary",
  "Fellowship": "bg-secondary/20 text-secondary-foreground",
  "Bible Study": "bg-success/10 text-success",
  "Youth": "bg-destructive/10 text-destructive",
  "Other": "bg-muted text-muted-foreground",
};

export default function Groups() {
  const { hasRole } = useAuth();
  const [groups, setGroups] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ 
    name: "", 
    description: "", 
    category: "",
    meeting_day: "",
    meeting_time: "",
    location: "",
    leader_member_id: "" 
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [groupsRes, membersRes] = await Promise.all([
        getGroups(),
        getMembers(),
      ]);
      setGroups(groupsRes.data);
      setMembers(membersRes.data);
    } catch (error) {
      toast.error("Failed to load groups");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!form.name) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      const response = await createGroup(form);
      setGroups([...groups, response.data]);
      setShowAdd(false);
      setForm({ name: "", description: "", category: "", meeting_day: "", meeting_time: "", location: "", leader_member_id: "" });
      toast.success("Group created");
    } catch (error) {
      toast.error("Failed to create group");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteGroup(deleteId);
      setGroups(groups.filter(g => g.id !== deleteId));
      toast.success("Group deleted");
    } catch (error) {
      toast.error("Failed to delete group");
    } finally {
      setDeleteId(null);
    }
  };

  const filteredGroups = categoryFilter === "all" 
    ? groups 
    : groups.filter(g => g.category === categoryFilter);

  const categories = [...new Set(groups.map(g => g.category).filter(Boolean))];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-muted animate-pulse rounded w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-48 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="groups-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">Groups</h1>
          <p className="text-muted-foreground">
            {groups.length} fellowship and study groups
          </p>
        </div>
        <div className="flex gap-2">
          {categories.length > 0 && (
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40" data-testid="category-filter">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {hasRole("admin") && (
            <Button onClick={() => setShowAdd(true)} data-testid="add-group-btn">
              <Plus className="w-4 h-4 mr-2" />
              Add Group
            </Button>
          )}
        </div>
      </div>

      {/* Groups Grid */}
      {filteredGroups.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGroups.map((group) => (
            <Card key={group.id} className="card-hover" data-testid={`group-${group.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-lg bg-secondary/20 flex items-center justify-center">
                    <UsersRound className="w-5 h-5 text-secondary" />
                  </div>
                  {hasRole("admin") && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteId(group.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  )}
                </div>
                <div className="mt-2">
                  <CardTitle className="text-lg">{group.name}</CardTitle>
                  {group.category && (
                    <Badge className={`mt-1 ${categoryColors[group.category] || categoryColors.Other}`}>
                      {group.category}
                    </Badge>
                  )}
                </div>
                <CardDescription className="line-clamp-2">
                  {group.description || "No description"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-muted-foreground mb-4">
                  {(group.meeting_day || group.meeting_time) && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>{group.meeting_day} {group.meeting_time}</span>
                    </div>
                  )}
                  {group.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span>{group.location}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span className="text-sm">{group.member_count} members</span>
                  </div>
                  <Link to={`/groups/${group.id}`}>
                    <Button variant="outline" size="sm" data-testid={`view-group-${group.id}`}>
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </Button>
                  </Link>
                </div>
                {group.leader_member && (
                  <p className="text-xs text-muted-foreground mt-3">
                    Led by {group.leader_member.first_name} {group.leader_member.last_name}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <UsersRound className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No groups yet</h3>
            <p className="text-muted-foreground text-sm mt-1">
              Create your first fellowship or study group
            </p>
            {hasRole("admin") && (
              <Button onClick={() => setShowAdd(true)} className="mt-4">
                <Plus className="w-4 h-4 mr-2" />
                Add Group
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Group</DialogTitle>
            <DialogDescription>Create a new fellowship or study group</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Sunday School Adults"
                data-testid="group-name-input"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Adult Bible study class"
                rows={2}
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) => setForm({ ...form, category: v })}
              >
                <SelectTrigger data-testid="group-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Sunday School">Sunday School</SelectItem>
                  <SelectItem value="Fellowship">Fellowship</SelectItem>
                  <SelectItem value="Bible Study">Bible Study</SelectItem>
                  <SelectItem value="Youth">Youth</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Meeting Day</Label>
                <Select
                  value={form.meeting_day}
                  onValueChange={(v) => setForm({ ...form, meeting_day: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sunday">Sunday</SelectItem>
                    <SelectItem value="Monday">Monday</SelectItem>
                    <SelectItem value="Tuesday">Tuesday</SelectItem>
                    <SelectItem value="Wednesday">Wednesday</SelectItem>
                    <SelectItem value="Thursday">Thursday</SelectItem>
                    <SelectItem value="Friday">Friday</SelectItem>
                    <SelectItem value="Saturday">Saturday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="time">Meeting Time</Label>
                <Input
                  id="time"
                  value={form.meeting_time}
                  onChange={(e) => setForm({ ...form, meeting_time: e.target.value })}
                  placeholder="7:00 PM"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Room 101"
              />
            </div>
            <div>
              <Label>Group Leader</Label>
              <Select
                value={form.leader_member_id}
                onValueChange={(v) => setForm({ ...form, leader_member_id: v })}
              >
                <SelectTrigger data-testid="group-leader">
                  <SelectValue placeholder="Select a member" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.first_name} {m.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={saving} data-testid="create-group-btn">
              {saving ? "Creating..." : "Create Group"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Group</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure? This will remove all member assignments to this group.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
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
