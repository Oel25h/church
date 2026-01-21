import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getMembers, deleteMember } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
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
import { 
  Search, 
  Plus, 
  Eye, 
  Pencil, 
  Trash2, 
  Users,
  Filter,
  X,
} from "lucide-react";

const statusColors = {
  first_time_visitor: "bg-destructive/10 text-destructive border-destructive/20",
  regular_visitor: "bg-secondary/20 text-secondary-foreground border-secondary/30",
  new_member: "bg-success/10 text-success border-success/20",
  active_member: "bg-primary/10 text-primary border-primary/20",
  inactive_member: "bg-muted text-muted-foreground border-muted",
};

const statusLabels = {
  first_time_visitor: "First-time Visitor",
  regular_visitor: "Regular Visitor",
  new_member: "New Member",
  active_member: "Active Member",
  inactive_member: "Inactive",
};

export default function Members() {
  const { hasRole } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      const response = await getMembers();
      setMembers(response.data);
    } catch (error) {
      toast.error("Failed to load members");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteMember(deleteId);
      toast.success("Member deleted");
      setMembers(members.filter(m => m.id !== deleteId));
    } catch (error) {
      toast.error("Failed to delete member");
    } finally {
      setDeleteId(null);
    }
  };

  const filteredMembers = members.filter(member => {
    const matchesSearch = 
      `${member.first_name} ${member.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
      member.email?.toLowerCase().includes(search.toLowerCase()) ||
      member.phone?.includes(search);
    
    const matchesStatus = statusFilter === "all" || member.membership_status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getInitials = (firstName, lastName) => {
    return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 bg-muted animate-pulse rounded w-48" />
        <div className="h-96 bg-muted animate-pulse rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="members-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">Members</h1>
          <p className="text-muted-foreground">
            {members.length} total members in your church
          </p>
        </div>
        {hasRole("admin") && (
          <Link to="/members/new">
            <Button data-testid="add-member-btn">
              <Plus className="w-4 h-4 mr-2" />
              Add Member
            </Button>
          </Link>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="search-members"
              />
              {search && (
                <button 
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  onClick={() => setSearch("")}
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              )}
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48" data-testid="status-filter">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active_member">Active Members</SelectItem>
                <SelectItem value="new_member">New Members</SelectItem>
                <SelectItem value="regular_visitor">Regular Visitors</SelectItem>
                <SelectItem value="first_time_visitor">First-time Visitors</SelectItem>
                <SelectItem value="inactive_member">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Members Table */}
      <Card>
        <CardContent className="p-0">
          {filteredMembers.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead className="hidden md:table-cell">Contact</TableHead>
                    <TableHead className="hidden lg:table-cell">Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMembers.map((member) => (
                    <TableRow key={member.id} data-testid={`member-row-${member.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={member.photo_url} />
                            <AvatarFallback className="bg-primary/10 text-primary">
                              {getInitials(member.first_name, member.last_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">
                              {member.first_name} {member.last_name}
                            </p>
                            <p className="text-sm text-muted-foreground md:hidden">
                              {member.phone || member.email || "No contact"}
                            </p>
                            <div className="flex gap-1 mt-1 lg:hidden">
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${statusColors[member.membership_status]}`}
                              >
                                {statusLabels[member.membership_status]}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div>
                          <p className="text-sm">{member.phone || "-"}</p>
                          <p className="text-sm text-muted-foreground">{member.email || "-"}</p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <Badge 
                          variant="outline" 
                          className={statusColors[member.membership_status]}
                        >
                          {statusLabels[member.membership_status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                        {member.date_joined ? new Date(member.date_joined).toLocaleDateString() : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Link to={`/members/${member.id}`}>
                            <Button variant="ghost" size="icon" data-testid={`view-member-${member.id}`}>
                              <Eye className="w-4 h-4" />
                            </Button>
                          </Link>
                          {hasRole("admin") && (
                            <>
                              <Link to={`/members/${member.id}?edit=true`}>
                                <Button variant="ghost" size="icon" data-testid={`edit-member-${member.id}`}>
                                  <Pencil className="w-4 h-4" />
                                </Button>
                              </Link>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => setDeleteId(member.id)}
                                data-testid={`delete-member-${member.id}`}
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16">
              <Users className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No members found</h3>
              <p className="text-muted-foreground text-sm mt-1">
                {search || statusFilter !== "all" 
                  ? "Try adjusting your filters" 
                  : "Add your first member to get started"}
              </p>
              {hasRole("admin") && !search && statusFilter === "all" && (
                <Link to="/members/new" className="mt-4">
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Member
                  </Button>
                </Link>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this member? This action cannot be undone and will remove all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
