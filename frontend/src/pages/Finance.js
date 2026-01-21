import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { 
  getContributions, 
  createContribution, 
  getExpenses, 
  createExpense,
  getFinancialSummary,
  getMembers,
  getCategories,
} from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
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
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  ArrowUpCircle,
  ArrowDownCircle,
  PieChart,
  FileText,
} from "lucide-react";
import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";

const COLORS = ["hsl(212, 53%, 24%)", "hsl(41, 60%, 56%)", "hsl(140, 20%, 55%)", "hsl(14, 63%, 62%)", "hsl(215, 28%, 45%)"];

export default function Finance() {
  const { hasRole } = useAuth();
  const [contributions, setContributions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [members, setMembers] = useState([]);
  const [categories, setCategories] = useState({ income_categories: [], expense_categories: [] });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddIncome, setShowAddIncome] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [incomeForm, setIncomeForm] = useState({
    member_id: "",
    amount: "",
    category: "tithe",
    fund_designation: "",
    payment_method: "cash",
    contribution_date: new Date().toISOString().split("T")[0],
    notes: "",
  });

  const [expenseForm, setExpenseForm] = useState({
    amount: "",
    category: "utilities",
    vendor: "",
    description: "",
    expense_date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      const endOfMonth = new Date(startOfMonth);
      endOfMonth.setMonth(endOfMonth.getMonth() + 1);
      endOfMonth.setDate(0);

      const [contribRes, expensesRes, membersRes, categoriesRes, summaryRes] = await Promise.all([
        getContributions(),
        getExpenses(),
        getMembers(),
        getCategories(),
        getFinancialSummary(
          startOfMonth.toISOString().split("T")[0],
          endOfMonth.toISOString().split("T")[0]
        ),
      ]);
      
      setContributions(contribRes.data);
      setExpenses(expensesRes.data);
      setMembers(membersRes.data);
      setCategories(categoriesRes.data);
      setSummary(summaryRes.data);
    } catch (error) {
      toast.error("Failed to load financial data");
    } finally {
      setLoading(false);
    }
  };

  const handleAddIncome = async () => {
    if (!incomeForm.amount || parseFloat(incomeForm.amount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...incomeForm,
        amount: parseFloat(incomeForm.amount),
        member_id: incomeForm.member_id || null,
      };
      const response = await createContribution(data);
      setContributions([response.data, ...contributions]);
      setShowAddIncome(false);
      setIncomeForm({
        member_id: "",
        amount: "",
        category: "tithe",
        fund_designation: "",
        payment_method: "cash",
        contribution_date: new Date().toISOString().split("T")[0],
        notes: "",
      });
      toast.success("Contribution recorded");
      fetchData(); // Refresh summary
    } catch (error) {
      toast.error("Failed to record contribution");
    } finally {
      setSaving(false);
    }
  };

  const handleAddExpense = async () => {
    if (!expenseForm.amount || parseFloat(expenseForm.amount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    if (!expenseForm.vendor || !expenseForm.description) {
      toast.error("Please fill in all required fields");
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...expenseForm,
        amount: parseFloat(expenseForm.amount),
      };
      const response = await createExpense(data);
      setExpenses([response.data, ...expenses]);
      setShowAddExpense(false);
      setExpenseForm({
        amount: "",
        category: "utilities",
        vendor: "",
        description: "",
        expense_date: new Date().toISOString().split("T")[0],
      });
      toast.success("Expense recorded");
      fetchData();
    } catch (error) {
      toast.error("Failed to record expense");
    } finally {
      setSaving(false);
    }
  };

  // Prepare chart data
  const incomeChartData = summary?.income?.by_category 
    ? Object.entries(summary.income.by_category).map(([name, value]) => ({ name, value }))
    : [];
  
  const expenseChartData = summary?.expenses?.by_category
    ? Object.entries(summary.expenses.by_category).map(([name, value]) => ({ name, value }))
    : [];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-muted animate-pulse rounded w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="finance-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">Finance</h1>
          <p className="text-muted-foreground">
            Track income, expenses, and generate reports
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowAddExpense(true)} data-testid="add-expense-btn">
            <ArrowDownCircle className="w-4 h-4 mr-2" />
            Add Expense
          </Button>
          <Button onClick={() => setShowAddIncome(true)} data-testid="add-income-btn">
            <ArrowUpCircle className="w-4 h-4 mr-2" />
            Add Contribution
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Income</p>
                <p className="text-2xl font-bold text-success">
                  ${(summary?.income?.total || 0).toLocaleString()}
                </p>
              </div>
              <ArrowUpCircle className="w-8 h-8 text-success/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Expenses</p>
                <p className="text-2xl font-bold text-destructive">
                  ${(summary?.expenses?.total || 0).toLocaleString()}
                </p>
              </div>
              <ArrowDownCircle className="w-8 h-8 text-destructive/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Net Position</p>
                <p className={`text-2xl font-bold ${(summary?.net || 0) >= 0 ? "text-success" : "text-destructive"}`}>
                  ${(summary?.net || 0).toLocaleString()}
                </p>
              </div>
              {(summary?.net || 0) >= 0 
                ? <TrendingUp className="w-8 h-8 text-success/50" />
                : <TrendingDown className="w-8 h-8 text-destructive/50" />
              }
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Income by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {incomeChartData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPie>
                    <Pie
                      data={incomeChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {incomeChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
                  </RechartsPie>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                No income data this month
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Expenses by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {expenseChartData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPie>
                    <Pie
                      data={expenseChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {expenseChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
                  </RechartsPie>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                No expense data this month
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabs for Transactions */}
      <Tabs defaultValue="contributions">
        <TabsList>
          <TabsTrigger value="contributions" data-testid="tab-contributions">
            <ArrowUpCircle className="w-4 h-4 mr-2" />
            Contributions
          </TabsTrigger>
          <TabsTrigger value="expenses" data-testid="tab-expenses">
            <ArrowDownCircle className="w-4 h-4 mr-2" />
            Expenses
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contributions" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {contributions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Member</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contributions.slice(0, 20).map((contrib) => (
                      <TableRow key={contrib.id}>
                        <TableCell>{new Date(contrib.contribution_date).toLocaleDateString()}</TableCell>
                        <TableCell>{contrib.member_name || "Anonymous"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{contrib.category}</Badge>
                        </TableCell>
                        <TableCell className="capitalize">{contrib.payment_method}</TableCell>
                        <TableCell className="text-right font-medium text-success">
                          ${contrib.amount.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center py-16">
                  <DollarSign className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium">No contributions yet</h3>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses" className="mt-4">
          <Card>
            <CardContent className="p-0">
              {expenses.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expenses.slice(0, 20).map((expense) => (
                      <TableRow key={expense.id}>
                        <TableCell>{new Date(expense.expense_date).toLocaleDateString()}</TableCell>
                        <TableCell>{expense.vendor}</TableCell>
                        <TableCell className="max-w-xs truncate">{expense.description}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{expense.category}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium text-destructive">
                          ${expense.amount.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center py-16">
                  <DollarSign className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium">No expenses yet</h3>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Income Dialog */}
      <Dialog open={showAddIncome} onOpenChange={setShowAddIncome}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Contribution</DialogTitle>
            <DialogDescription>Add a tithe, offering, or donation</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Member (optional for anonymous)</Label>
              <Select
                value={incomeForm.member_id}
                onValueChange={(v) => setIncomeForm({ ...incomeForm, member_id: v })}
              >
                <SelectTrigger data-testid="income-member">
                  <SelectValue placeholder="Select member or leave blank" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Anonymous</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.first_name} {m.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Amount *</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={incomeForm.amount}
                  onChange={(e) => setIncomeForm({ ...incomeForm, amount: e.target.value })}
                  placeholder="100.00"
                  data-testid="income-amount"
                />
              </div>
              <div>
                <Label>Category</Label>
                <Select
                  value={incomeForm.category}
                  onValueChange={(v) => setIncomeForm({ ...incomeForm, category: v })}
                >
                  <SelectTrigger data-testid="income-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tithe">Tithe</SelectItem>
                    <SelectItem value="offering">Offering</SelectItem>
                    <SelectItem value="donation">Donation</SelectItem>
                    <SelectItem value="pledge">Pledge</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Payment Method</Label>
                <Select
                  value={incomeForm.payment_method}
                  onValueChange={(v) => setIncomeForm({ ...incomeForm, payment_method: v })}
                >
                  <SelectTrigger data-testid="income-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="check">Check</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="online">Online</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Date</Label>
                <Input
                  type="date"
                  value={incomeForm.contribution_date}
                  onChange={(e) => setIncomeForm({ ...incomeForm, contribution_date: e.target.value })}
                  data-testid="income-date"
                />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea
                value={incomeForm.notes}
                onChange={(e) => setIncomeForm({ ...incomeForm, notes: e.target.value })}
                placeholder="Optional notes..."
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddIncome(false)}>Cancel</Button>
            <Button onClick={handleAddIncome} disabled={saving} data-testid="submit-income">
              {saving ? "Saving..." : "Record Contribution"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Expense Dialog */}
      <Dialog open={showAddExpense} onOpenChange={setShowAddExpense}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Expense</DialogTitle>
            <DialogDescription>Add a church expense</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Amount *</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  placeholder="100.00"
                  data-testid="expense-amount"
                />
              </div>
              <div>
                <Label>Category</Label>
                <Select
                  value={expenseForm.category}
                  onValueChange={(v) => setExpenseForm({ ...expenseForm, category: v })}
                >
                  <SelectTrigger data-testid="expense-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="utilities">Utilities</SelectItem>
                    <SelectItem value="salaries">Salaries</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="ministry_supplies">Ministry Supplies</SelectItem>
                    <SelectItem value="events">Events</SelectItem>
                    <SelectItem value="missions">Missions</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Vendor *</Label>
              <Input
                value={expenseForm.vendor}
                onChange={(e) => setExpenseForm({ ...expenseForm, vendor: e.target.value })}
                placeholder="e.g., Electric Company"
                data-testid="expense-vendor"
              />
            </div>
            <div>
              <Label>Description *</Label>
              <Textarea
                value={expenseForm.description}
                onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                placeholder="What was this expense for?"
                rows={2}
                data-testid="expense-description"
              />
            </div>
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={expenseForm.expense_date}
                onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
                data-testid="expense-date"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddExpense(false)}>Cancel</Button>
            <Button onClick={handleAddExpense} disabled={saving} data-testid="submit-expense">
              {saving ? "Saving..." : "Record Expense"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
