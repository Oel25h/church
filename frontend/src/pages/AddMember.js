import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createMember } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, User, Church, Users } from "lucide-react";

const steps = [
  { id: 1, title: "Basic Info", icon: User },
  { id: 2, title: "Church Info", icon: Church },
  { id: 3, title: "Review", icon: Check },
];

export default function AddMember() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address: "",
    date_of_birth: "",
    gender: "",
    marital_status: "",
    occupation: "",
    membership_status: "first_time_visitor",
    date_first_visit: new Date().toISOString().split("T")[0],
    date_joined: "",
    baptized: false,
    baptism_date: "",
    how_heard: "",
  });

  const updateForm = (field, value) => {
    setForm({ ...form, [field]: value });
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

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await createMember(form);
      toast.success("Member added successfully!");
      navigate("/members");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to add member");
    } finally {
      setSaving(false);
    }
  };

  const canProceed = () => {
    if (step === 1) {
      return form.first_name && form.last_name;
    }
    return true;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6" data-testid="add-member-page">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate("/members")} data-testid="back-btn">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-primary">Add New Member</h1>
          <p className="text-muted-foreground">Fill in the details to add a member</p>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-4">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center">
            <button
              onClick={() => setStep(s.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
                step === s.id
                  ? "bg-primary text-primary-foreground"
                  : step > s.id
                  ? "bg-success text-success-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
              data-testid={`step-${s.id}`}
            >
              <s.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{s.title}</span>
            </button>
            {i < steps.length - 1 && (
              <div className={`w-8 h-0.5 mx-2 ${step > s.id ? "bg-success" : "bg-muted"}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <Card>
        <CardHeader>
          <CardTitle>{steps[step - 1].title}</CardTitle>
          <CardDescription>
            {step === 1 && "Enter the member's personal information"}
            {step === 2 && "Enter church-related information"}
            {step === 3 && "Review the information before saving"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="first_name">First Name *</Label>
                  <Input
                    id="first_name"
                    value={form.first_name}
                    onChange={(e) => updateForm("first_name", e.target.value)}
                    placeholder="John"
                    data-testid="first-name"
                  />
                </div>
                <div>
                  <Label htmlFor="last_name">Last Name *</Label>
                  <Input
                    id="last_name"
                    value={form.last_name}
                    onChange={(e) => updateForm("last_name", e.target.value)}
                    placeholder="Smith"
                    data-testid="last-name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => updateForm("email", e.target.value)}
                    placeholder="john@example.com"
                    data-testid="email"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={form.phone}
                    onChange={(e) => updateForm("phone", e.target.value)}
                    placeholder="555-0123"
                    data-testid="phone"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dob">Date of Birth</Label>
                  <Input
                    id="dob"
                    type="date"
                    value={form.date_of_birth}
                    onChange={(e) => updateForm("date_of_birth", e.target.value)}
                    data-testid="dob"
                  />
                </div>
                <div>
                  <Label>Gender</Label>
                  <Select value={form.gender} onValueChange={(v) => updateForm("gender", v)}>
                    <SelectTrigger data-testid="gender">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Marital Status</Label>
                  <Select value={form.marital_status} onValueChange={(v) => updateForm("marital_status", v)}>
                    <SelectTrigger data-testid="marital-status">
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
                  <Label htmlFor="occupation">Occupation</Label>
                  <Input
                    id="occupation"
                    value={form.occupation}
                    onChange={(e) => updateForm("occupation", e.target.value)}
                    placeholder="Teacher"
                    data-testid="occupation"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  value={form.address}
                  onChange={(e) => updateForm("address", e.target.value)}
                  placeholder="123 Main St, City, State"
                  rows={2}
                  data-testid="address"
                />
              </div>

              <div>
                <Label>Photo</Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  data-testid="photo"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <Label>Membership Status</Label>
                <Select 
                  value={form.membership_status} 
                  onValueChange={(v) => updateForm("membership_status", v)}
                >
                  <SelectTrigger data-testid="membership-status">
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
                  <Label htmlFor="first_visit">First Visit</Label>
                  <Input
                    id="first_visit"
                    type="date"
                    value={form.date_first_visit}
                    onChange={(e) => updateForm("date_first_visit", e.target.value)}
                    data-testid="first-visit"
                  />
                </div>
                <div>
                  <Label htmlFor="date_joined">Date Joined</Label>
                  <Input
                    id="date_joined"
                    type="date"
                    value={form.date_joined}
                    onChange={(e) => updateForm("date_joined", e.target.value)}
                    data-testid="date-joined"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="how_heard">How did they hear about us?</Label>
                <Select 
                  value={form.how_heard} 
                  onValueChange={(v) => updateForm("how_heard", v)}
                >
                  <SelectTrigger data-testid="how-heard">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="friend">Friend/Family</SelectItem>
                    <SelectItem value="online">Online Search</SelectItem>
                    <SelectItem value="social_media">Social Media</SelectItem>
                    <SelectItem value="drive_by">Drove By</SelectItem>
                    <SelectItem value="community_event">Community Event</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="baptism_date">Baptism Date (if baptized)</Label>
                <Input
                  id="baptism_date"
                  type="date"
                  value={form.baptism_date}
                  onChange={(e) => {
                    updateForm("baptism_date", e.target.value);
                    updateForm("baptized", !!e.target.value);
                  }}
                  data-testid="baptism-date"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Name</p>
                  <p className="font-medium">{form.first_name} {form.last_name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase">Status</p>
                  <p className="font-medium capitalize">{form.membership_status.replace(/_/g, " ")}</p>
                </div>
                {form.email && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">Email</p>
                    <p className="font-medium">{form.email}</p>
                  </div>
                )}
                {form.phone && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">Phone</p>
                    <p className="font-medium">{form.phone}</p>
                  </div>
                )}
                {form.date_of_birth && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">Date of Birth</p>
                    <p className="font-medium">{form.date_of_birth}</p>
                  </div>
                )}
                {form.date_first_visit && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase">First Visit</p>
                    <p className="font-medium">{form.date_first_visit}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => setStep(step - 1)}
          disabled={step === 1}
          data-testid="prev-step"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>
        
        {step < 3 ? (
          <Button
            onClick={() => setStep(step + 1)}
            disabled={!canProceed()}
            data-testid="next-step"
          >
            Next
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={saving}
            data-testid="submit-member"
          >
            {saving ? "Saving..." : "Add Member"}
            <Check className="w-4 h-4 ml-2" />
          </Button>
        )}
      </div>
    </div>
  );
}
