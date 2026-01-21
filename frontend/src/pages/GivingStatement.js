import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { getGivingStatement } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { toast } from "sonner";
import { ArrowLeft, Printer, Church } from "lucide-react";

export default function GivingStatement() {
  const { memberId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const currentYear = new Date().getFullYear();
  const [startDate, setStartDate] = useState(searchParams.get("start") || `${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(searchParams.get("end") || `${currentYear}-12-31`);
  const [statement, setStatement] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatement();
  }, [memberId, startDate, endDate]);

  const fetchStatement = async () => {
    try {
      const response = await getGivingStatement(memberId, startDate, endDate);
      setStatement(response.data);
    } catch (error) {
      toast.error("Failed to load statement");
      navigate("/members");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading statement...</div>
      </div>
    );
  }

  if (!statement) return null;

  return (
    <div className="min-h-screen bg-white">
      {/* Controls - Hidden in print */}
      <div className="no-print bg-background border-b p-4">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <Button variant="ghost" onClick={() => navigate(`/members/${memberId}`)} data-testid="back-btn">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Member
          </Button>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="start">From:</Label>
              <Input
                id="start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="end">To:</Label>
              <Input
                id="end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-40"
              />
            </div>
            <Button onClick={handlePrint} data-testid="print-btn">
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
          </div>
        </div>
      </div>

      {/* Statement Content */}
      <div className="max-w-4xl mx-auto p-8" data-testid="giving-statement">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Church className="w-10 h-10 text-primary" />
            <h1 className="text-3xl font-bold text-primary">Grace Community Church</h1>
          </div>
          <p className="text-muted-foreground">123 Main Street, City, State 12345</p>
          <p className="text-muted-foreground">(555) 123-4567 | info@gracechurch.org</p>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold">Contribution Statement</h2>
          <p className="text-muted-foreground">
            For the period {new Date(startDate).toLocaleDateString()} to {new Date(endDate).toLocaleDateString()}
          </p>
        </div>

        {/* Member Info */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-2">Donor Information</h3>
          <p className="font-medium">{statement.member.name}</p>
          {statement.member.address && (
            <p className="text-muted-foreground">{statement.member.address}</p>
          )}
        </div>

        {/* Contributions Table */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-4">Contribution Details</h3>
          {statement.contributions.length > 0 ? (
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-300">
                  <th className="text-left py-2">Date</th>
                  <th className="text-left py-2">Category</th>
                  <th className="text-left py-2">Method</th>
                  <th className="text-right py-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                {statement.contributions.map((contrib, index) => (
                  <tr key={index} className="border-b border-gray-200">
                    <td className="py-2">{new Date(contrib.contribution_date).toLocaleDateString()}</td>
                    <td className="py-2 capitalize">{contrib.category}</td>
                    <td className="py-2 capitalize">{contrib.payment_method}</td>
                    <td className="py-2 text-right">${contrib.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-300">
                  <td colSpan="3" className="py-3 font-bold">Total Contributions</td>
                  <td className="py-3 text-right font-bold text-lg">${statement.total.toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>
          ) : (
            <p className="text-muted-foreground text-center py-8">
              No contributions found for this period.
            </p>
          )}
        </div>

        {/* Summary by Category */}
        {Object.keys(statement.by_category).length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-4">Summary by Category</h3>
            <div className="grid grid-cols-2 gap-4">
              {Object.entries(statement.by_category).map(([category, amount]) => (
                <div key={category} className="flex justify-between p-3 bg-gray-50 rounded">
                  <span className="capitalize">{category}</span>
                  <span className="font-medium">${amount.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 pt-8 border-t text-center text-sm text-muted-foreground">
          <p className="mb-2">
            This statement is provided for your records. No goods or services were provided in exchange for these contributions.
          </p>
          <p>
            Grace Community Church is a tax-exempt organization under section 501(c)(3) of the Internal Revenue Code.
          </p>
          <p className="mt-4">
            Statement generated on {new Date().toLocaleDateString()}
          </p>
        </div>
      </div>
    </div>
  );
}
