import { useState, useEffect } from 'react';
import { reportsAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Button from '../components/Button';
import PageHeader from '../components/PageHeader';

export default function Reports() {
  const { error: showError } = useToast();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [profitLoss, setProfitLoss] = useState(null);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadReports();
  }, [dateRange]);


  const loadReports = async () => {
    try {
      setLoading(true);
      const [summaryRes, revenueRes, expensesRes, profitLossRes] = await Promise.all([
        reportsAPI.getSummary(dateRange.startDate, dateRange.endDate).catch(() => ({ data: null })),
        reportsAPI.getRevenue(dateRange.startDate, dateRange.endDate).catch(() => ({ data: [] })),
        reportsAPI.getExpenses(dateRange.startDate, dateRange.endDate).catch(() => ({ data: [] })),
        reportsAPI.getProfitLoss(dateRange.startDate, dateRange.endDate).catch(() => ({ data: null })),
      ]);
      setSummary(summaryRes.data);
      setRevenue(revenueRes.data || []);
      setExpenses(expensesRes.data || []);
      setProfitLoss(profitLossRes.data);
    } catch (err) {
      console.error('Reports load error:', err);
      if (err.response?.status !== 404) {
        showError('Failed to load reports');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics"
        description="Business insights and financial reports"
      >
        <div className="flex gap-2">
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
            className="input-field text-sm"
          />
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
            className="input-field text-sm"
          />
        </div>
      </PageHeader>

      /* Summary Cards */
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-4 border-l-4 border-green-500">
            <p className="text-gray-600 text-xs font-medium uppercase tracking-wide">Total Revenue</p>
            <p className="text-2xl font-bold text-gray-800 mt-1">
              ${summary.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="card p-4 border-l-4 border-red-500">
            <p className="text-gray-600 text-xs font-medium uppercase tracking-wide">Total Expenses</p>
            <p className="text-2xl font-bold text-gray-800 mt-1">
              ${summary.totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="card p-4 border-l-4 border-blue-500">
            <p className="text-gray-600 text-xs font-medium uppercase tracking-wide">Net Profit</p>
            <p className={`text-2xl font-bold mt-1 ${summary.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              ${summary.profit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="card p-4 border-l-4 border-purple-500">
            <p className="text-gray-600 text-xs font-medium uppercase tracking-wide">Invoices</p>
            <p className="text-2xl font-bold text-gray-800 mt-1">{summary.totalInvoices}</p>
            <p className="text-xs text-gray-500 mt-0.5">{summary.paidInvoices} paid, {summary.unpaidInvoices} unpaid</p>
          </div>
        </div>
      )}

      /* Profit & Loss */
      {profitLoss && (
        <div className="card p-4">
          <h2 className="text-xl font-bold text-gray-800 mb-3">Profit & Loss Statement</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center py-3 border-b">
              <span className="text-gray-700 font-medium">Total Revenue</span>
              <span className="text-lg font-bold text-green-600">
                ${profitLoss.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            
            /* Show COGS breakdown */
            {profitLoss.cogs !== undefined && (
              <div className="flex justify-between items-center py-3 border-b text-sm text-gray-600">
                <span>Less: Cost of Goods Sold (COGS)</span>
                <span className="font-semibold">
                  ${(profitLoss.cogs || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            )}

            /* Operating expenses */
            {profitLoss.operatingExpenses !== undefined && (
              <div className="flex justify-between items-center py-3 border-b text-sm text-gray-600">
                <span>Less: Operating Expenses</span>
                <span className="font-semibold">
                  ${(profitLoss.operatingExpenses || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            )}

            /* Net Profit */
            <div className="flex justify-between items-center py-4 bg-gray-50 rounded-lg px-4">
              <span className="text-gray-800 font-bold text-lg">Net Profit</span>
              <span className={`text-2xl font-bold ${profitLoss.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ${profitLoss.profit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            <div className="text-sm text-gray-600">
              Profit Margin: {profitLoss.profitMargin?.toFixed(2) || (profitLoss.revenue > 0 ? ((profitLoss.profit / profitLoss.revenue * 100).toFixed(2)) : '0.00')}%
            </div>
          </div>
        </div>
      )}

      /* Expenses by Category */
      {expenses.length > 0 && (
        <div className="card p-4">
          <h2 className="text-xl font-bold text-gray-800 mb-3">Expenses by Category</h2>
          <div className="space-y-3">
            {expenses.map((item, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b">
                <span className="text-gray-700">{item.category || 'Uncategorized'}</span>
                <span className="font-semibold text-gray-900">
                  ${item.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      /* Revenue Chart Data */
      {revenue.length > 0 && (
        <div className="card p-4">
          <h2 className="text-xl font-bold text-gray-800 mb-3">Daily Revenue</h2>
          <div className="space-y-2">
            {revenue.map((item, index) => (
              <div key={index} className="flex items-center justify-between py-2">
                <span className="text-gray-600 text-sm">
                  {new Date(item.date).toLocaleDateString()}
                </span>
                <span className="font-semibold text-green-600">
                  ${item.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

