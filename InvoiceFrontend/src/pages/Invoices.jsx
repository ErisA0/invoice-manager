import { useState, useEffect } from 'react';
import { invoicesAPI, customersAPI, invoiceActionsAPI, productsAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import InvoicePDF from '../components/InvoicePDF';
import Modal from '../components/Modal';
import Button from '../components/Button';
import StatusBadge from '../components/StatusBadge';
import ExportButton from '../components/ExportButton';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';

export default function Invoices() {
  const { success, error: showError } = useToast();
  const [invoices, setInvoices] = useState([]);
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('invoiceDate');
  const [sortOrder, setSortOrder] = useState('desc');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showPDF, setShowPDF] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [formData, setFormData] = useState({
    invoiceNumber: '',
    customerId: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    taxRate: 0,
    discountAmount: 0,
    discountPercent: 0,
    status: 'Draft',
    type: 'Invoice',
    notes: '',
    items: [{ productId: null, description: '', quantity: 1, unitPrice: 0, discountAmount: 0, discountPercent: 0, total: 0 }],
  });
  const [calculatedTotals, setCalculatedTotals] = useState({
    subTotal: 0,
    taxAmount: 0,
    total: 0,
  });

  useEffect(() => {
    loadInvoices();
    loadCustomers();
    loadProducts();
  }, []);

  useEffect(() => {
    filterAndSortInvoices();
  }, [invoices, searchTerm, sortBy, sortOrder, statusFilter]);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const response = await invoicesAPI.getAll();
      setInvoices(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to load invoices');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await customersAPI.getAll();
      setCustomers(response.data);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  const loadProducts = async () => {
    try {
      const response = await productsAPI.getAll();
      setProducts(response.data || []);
    } catch (err) {
      console.error('Failed to load products:', err);
    }
  };

  const filterAndSortInvoices = () => {
    let filtered = [...invoices];

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (invoice) =>
          invoice.invoiceNumber.toLowerCase().includes(term) ||
          invoice.customer?.name.toLowerCase().includes(term) ||
          invoice.customer?.email.toLowerCase().includes(term)
      );
    }

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter((invoice) => invoice.status === statusFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];

      if (sortBy === 'invoiceDate' || sortBy === 'dueDate' || sortBy === 'createdAt') {
        aVal = new Date(aVal);
        bVal = new Date(bVal);
      } else if (sortBy === 'customer') {
        aVal = a.customer?.name || '';
        bVal = b.customer?.name || '';
      } else {
        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    setFilteredInvoices(filtered);
  };

  const handleCreate = () => {
    setSelectedInvoice(null);
    setFormData({
      invoiceNumber: '',
      customerId: '',
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      taxRate: 0,
      discountAmount: 0,
      discountPercent: 0,
      status: 'Draft',
      type: 'Invoice',
      notes: '',
      items: [{ productId: null, description: '', quantity: 1, unitPrice: 0, discountAmount: 0, discountPercent: 0, total: 0 }],
    });
    setCalculatedTotals({ subTotal: 0, taxAmount: 0, total: 0 });
    setShowModal(true);
  };

  const handleEdit = (invoice) => {
    setSelectedInvoice(invoice);
    const formDataUpdate = {
      invoiceNumber: invoice.invoiceNumber,
      customerId: invoice.customerId,
      invoiceDate: new Date(invoice.invoiceDate).toISOString().split('T')[0],
      dueDate: new Date(invoice.dueDate).toISOString().split('T')[0],
      taxRate: invoice.taxRate || 0,
      discountAmount: invoice.discountAmount || 0,
      discountPercent: invoice.discountPercent || 0,
      status: invoice.status,
      type: invoice.type || 'Invoice',
      notes: invoice.notes || '',
      items: invoice.items && invoice.items.length > 0 
        ? invoice.items.map(item => ({
            ...item,
            discountAmount: item.discountAmount || 0,
            discountPercent: item.discountPercent || 0,
          }))
        : [{ description: '', quantity: 1, unitPrice: 0, discountAmount: 0, discountPercent: 0, total: 0 }],
    };
    setFormData(formDataUpdate);
    setCalculatedTotals({
      subTotal: invoice.subTotal || 0,
      taxAmount: invoice.taxAmount || 0,
      total: invoice.total || 0,
    });
    setShowModal(true);
  };

  const handleView = async (invoice) => {
    try {
      const response = await invoicesAPI.getById(invoice.id);
      setSelectedInvoice(response.data);
      setShowPDF(true);
    } catch (err) {
      showError('Failed to load invoice details');
      console.error(err);
    }
  };

  const handleViewPDF = async (invoice) => {
    try {
      const response = await invoicesAPI.getById(invoice.id);
      setSelectedInvoice(response.data);
      setShowPDF(true);
    } catch (err) {
      showError('Failed to load invoice details');
      console.error(err);
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    // If product is selected, auto-fill fields
    if (field === 'productId' && value) {
      const product = products.find(p => p.id === parseInt(value));
      if (product) {
        newItems[index].description = product.name;
        newItems[index].unitPrice = product.price;
        newItems[index].productId = product.id;
      }
    }
    
    setFormData({ ...formData, items: newItems });
    
    // Calculate totals on backend when item fields change
    if (field === 'quantity' || field === 'unitPrice' || field === 'discountAmount' || field === 'discountPercent' || field === 'productId') {
      calculateInvoiceTotals({ ...formData, items: newItems });
    }
  };

  const handleAddItem = () => {
    const newItems = [...formData.items, { productId: null, description: '', quantity: 1, unitPrice: 0, discountAmount: 0, discountPercent: 0, total: 0 }];
    setFormData({ ...formData, items: newItems });
  };

  const handleRemoveItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    const updatedItems = newItems.length > 0 ? newItems : [{ description: '', quantity: 1, unitPrice: 0, discountAmount: 0, discountPercent: 0, total: 0 }];
    setFormData({ ...formData, items: updatedItems });
    calculateInvoiceTotals({ ...formData, items: updatedItems });
  };

  const calculateInvoiceTotals = async (invoiceData) => {
    try {
      const validItems = invoiceData.items.filter(item => 
        item.description && item.description.trim() !== '' && 
        item.quantity > 0 && 
        item.unitPrice >= 0
      );

      if (validItems.length === 0) {
        setCalculatedTotals({ subTotal: 0, taxAmount: 0, total: 0 });
        return;
      }

      const calculationData = {
        items: validItems.map(item => ({
          productId: item.productId || null,
          description: item.description.trim(),
          quantity: parseInt(item.quantity) || 1,
          unitPrice: parseFloat(item.unitPrice) || 0,
          discountAmount: parseFloat(item.discountAmount) || 0,
          discountPercent: parseFloat(item.discountPercent) || 0,
        })),
        taxRate: parseFloat(invoiceData.taxRate) || 0,
        discountAmount: parseFloat(invoiceData.discountAmount) || 0,
        discountPercent: parseFloat(invoiceData.discountPercent) || 0,
      };

      const response = await invoicesAPI.calculate(calculationData);
      const totals = response.data;
      
      const updatedItems = invoiceData.items.map((item) => {
        const validIndex = validItems.findIndex(vi => 
          vi.description === item.description && 
          vi.quantity === item.quantity && 
          vi.unitPrice === item.unitPrice
        );
        if (validIndex >= 0 && totals.items[validIndex]) {
          return { ...item, total: totals.items[validIndex].Total };
        }
        return item;
      });
      
      const itemsChanged = updatedItems.some((item, idx) => 
        item.total !== invoiceData.items[idx]?.total
      );
      if (itemsChanged) {
        setFormData(prev => ({ ...prev, items: updatedItems }));
      }
      
      setCalculatedTotals({
        subTotal: totals.subTotal || 0,
        taxAmount: totals.taxAmount || 0,
        total: totals.total || 0,
      });
    } catch (err) {
      console.error('Failed to calculate invoice totals:', err);
      // zero if calculation fails
      setCalculatedTotals({ subTotal: 0, taxAmount: 0, total: 0 });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Validate items
      const validItems = formData.items.filter(item => 
        item.description && item.description.trim() !== '' && 
        item.quantity > 0 && 
        item.unitPrice >= 0
      );

      if (validItems.length === 0) {
        showError('Please add at least one valid invoice item');
        return;
      }

      if (!formData.customerId) {
        showError('Please select a customer');
        return;
      }

      const invoiceData = {
        invoiceNumber: formData.invoiceNumber || '',
        customerId: parseInt(formData.customerId),
        invoiceDate: new Date(formData.invoiceDate),
        dueDate: new Date(formData.dueDate),
        taxRate: parseFloat(formData.taxRate) || 0,
        discountAmount: parseFloat(formData.discountAmount) || 0,
        discountPercent: parseFloat(formData.discountPercent) || 0,
        status: formData.status || 'Draft',
        type: formData.type || 'Invoice',
        notes: formData.notes || '',
        items: validItems.map((item) => ({
          productId: item.productId || null,
          description: item.description.trim(),
          quantity: parseInt(item.quantity) || 1,
          unitPrice: parseFloat(item.unitPrice) || 0,
          discountAmount: parseFloat(item.discountAmount) || 0,
          discountPercent: parseFloat(item.discountPercent) || 0,
          total: item.total,
        })),
      };

      if (selectedInvoice) {
        await invoicesAPI.update(selectedInvoice.id, invoiceData);
        success('Invoice updated successfully!');
      } else {
        await invoicesAPI.create(invoiceData);
        success('Invoice created successfully!');
      }
      // If invoice is created or updated as Paid -minus product stock
      try {
        const becamePaid = invoiceData.status === 'Paid' && (!selectedInvoice || selectedInvoice.status !== 'Paid');
        if (becamePaid) {
          await decrementStockForItems(invoiceData.items);
        }
      } catch (err) {
        console.error('Failed to decrement stock after invoice save:', err);
      }
      await loadInvoices();
      setShowModal(false);
      setSelectedInvoice(null);
      setError(null);
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to save invoice';
      showError(errorMsg);
      setError(errorMsg);
      console.error('Invoice save error:', err);
    }
  };

  const handleDuplicate = async (invoice) => {
    try {
      await invoiceActionsAPI.duplicate(invoice.id);
      success('Invoice duplicated successfully!');
      await loadInvoices();
    } catch (err) {
      showError('Failed to duplicate invoice');
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) {
      return;
    }
    try {
      await invoicesAPI.delete(id);
      success('Invoice deleted successfully!');
      await loadInvoices();
    } catch (err) {
      showError('Failed to delete invoice');
      console.error(err);
    }
  };

  const handleMarkAsPaid = async (invoice) => {
    if (!window.confirm(`Mark invoice ${invoice.invoiceNumber} as paid?`)) {
      return;
    }
    try {
      // Fetch full invoice data first to ensure we have all items
      const fullInvoiceResponse = await invoicesAPI.getById(invoice.id);
      const fullInvoice = fullInvoiceResponse.data;
      
      // Update invoice status to Paid
      const updatedInvoice = {
        ...fullInvoice,
        status: 'Paid',
      };
      await invoicesAPI.update(invoice.id, updatedInvoice);
      success('Invoice marked as paid!');
      try {
        await decrementStockForItems(fullInvoice.items || []);
      } catch (err) {
        console.error('Failed to decrement stock when marking invoice paid:', err);
      }
      await loadInvoices();
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to mark invoice as paid');
      console.error(err);
    }
  };

  // Decrement product stock for an array of invoice items
  // For each item with a productId reduce the product.quantity by item.quantity but it can't be negative
  const decrementStockForItems = async (items) => {
    if (!items || items.length === 0) return;
    // updates per product id (aggregate quantities if same product appears multiple times)
    const qtyByProduct = items.reduce((acc, it) => {
      const pid = it.productId;
      const q = Number(it.quantity || 0);
      if (!pid || q <= 0) return acc;
      acc[pid] = (acc[pid] || 0) + q;
      return acc;
    }, {});

    const updates = Object.entries(qtyByProduct).map(async ([pid, qtyToDecrease]) => {
      const prodId = parseInt(pid, 10);
      try {
        let product = products.find(p => p.id === prodId);
        if (!product) {
          const resp = await productsAPI.getById(prodId).catch(() => ({ data: null }));
          product = resp.data;
        }
        if (!product) return null;
        const currentQty = Number(product.quantity || 0);
        const newQty = Math.max(0, currentQty - Number(qtyToDecrease || 0));
        if (newQty === currentQty) return null; 
        await productsAPI.update(prodId, { ...product, quantity: newQty });
        return { id: prodId, quantity: newQty };
      } catch (err) {
        console.error('Failed updating product quantity for', pid, err);
        return null;
      }
    });

    await Promise.all(updates);
    await loadProducts();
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
        title="Invoices"
        description="Manage and track all your invoices"
      >
        <ExportButton data={filteredInvoices} filename="invoices" type="csv" />
        <Button
          onClick={handleCreate}
          variant="primary"
          size="lg"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          }
        >
          Create Invoice
        </Button>
      </PageHeader>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Search and Filter */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-1">
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Search</label>
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search invoices..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Paid">Paid</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field text-sm"
            >
              <option value="invoiceDate">Date</option>
              <option value="invoiceNumber">Invoice #</option>
              <option value="customer">Customer</option>
              <option value="total">Amount</option>
              <option value="status">Status</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Order</label>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="input-field text-sm"
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Invoice #
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Created By
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Due Date
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                    No invoices found
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-blue-50/50 transition-colors border-b border-gray-100">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm font-semibold text-gray-900">{invoice.invoiceNumber}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-gray-700">{invoice.customer?.name || 'N/A'}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-gray-600">{new Date(invoice.invoiceDate).toLocaleDateString()}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                    <span className="text-sm text-gray-600">
                        {invoice.createdBy?.fullName || invoice.createdBy?.username || 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap"></td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`text-sm ${new Date(invoice.dueDate) < new Date() && invoice.status !== 'Paid' ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                        {new Date(invoice.dueDate).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm font-semibold text-gray-900">
                        ${invoice.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={invoice.status} size="sm" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => handleView(invoice)}
                          className="p-1.5 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                          title="View"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                        {invoice.status !== 'Paid' && (
                          <button
                            onClick={() => handleMarkAsPaid(invoice)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-100 rounded transition-colors"
                            title="Mark as Paid"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </button>
                        )}
                        <button
                          onClick={() => handleDuplicate(invoice)}
                          className="p-1.5 text-purple-600 hover:bg-purple-100 rounded transition-colors"
                          title="Duplicate"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleEdit(invoice)}
                          className="p-1.5 text-green-600 hover:bg-green-100 rounded transition-colors"
                          title="Edit"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDelete(invoice.id)}
                          className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-colors"
                          title="Delete"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
          <p className="text-xs text-gray-500 font-medium">
            Showing <span className="font-semibold text-gray-700">{filteredInvoices.length}</span> of <span className="font-semibold text-gray-700">{invoices.length}</span> invoices
          </p>
        </div>
      </div>

      {/* Invoice Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setSelectedInvoice(null);
        }}
        title={selectedInvoice ? 'Edit Invoice' : 'Create New Invoice'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Invoice Number</label>
                  <input
                    type="text"
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                    className="input-field"
                    placeholder="Auto-generated if empty"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Customer *</label>
                  <select
                    required
                    value={formData.customerId}
                    onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select a customer</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Invoice Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.invoiceDate}
                    onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tax Rate (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.taxRate}
                    onChange={(e) => {
                      const updated = { ...formData, taxRate: e.target.value };
                      setFormData(updated);
                      calculateInvoiceTotals(updated);
                    }}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="input-field"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Paid">Paid</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
              </div>

              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <label className="block text-sm font-medium text-gray-700">Invoice Items *</label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    + Add Item
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="border border-gray-300 px-4 py-2 text-left">Product</th>
                        <th className="border border-gray-300 px-4 py-2 text-left">Description</th>
                        <th className="border border-gray-300 px-4 py-2 text-right">Quantity</th>
                        <th className="border border-gray-300 px-4 py-2 text-right">Unit Price</th>
                        <th className="border border-gray-300 px-4 py-2 text-right">Total</th>
                        <th className="border border-gray-300 px-4 py-2 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formData.items.map((item, index) => {
                        const selectedProduct = item.productId ? products.find(p => p.id === item.productId) : null;
                        return (
                        <tr key={index}>
                          <td className="border border-gray-300 px-4 py-2">
                            <select
                              value={item.productId || ''}
                              onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-sm"
                            >
                              <option value="">Select Product</option>
                              {products.filter(p => p.isActive).map((product) => (
                                <option key={product.id} value={product.id}>
                                  {product.name} {product.quantity !== undefined && `(Stock: ${product.quantity})`}
                                </option>
                              ))}
                            </select>
                            {selectedProduct && selectedProduct.quantity !== undefined && (
                              <p className="text-xs mt-1 text-gray-500">
                                Stock: <span className={selectedProduct.quantity <= (selectedProduct.lowStockThreshold || 10) ? 'text-orange-600 font-semibold' : 'text-gray-600'}>{selectedProduct.quantity}</span>
                              </p>
                            )}
                          </td>
                          <td className="border border-gray-300 px-4 py-2">
                            <input
                              type="text"
                              required
                              value={item.description}
                              onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                              placeholder="Item description"
                            />
                          </td>
                          <td className="border border-gray-300 px-4 py-2">
                            <input
                              type="number"
                              required
                              min="1"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 1)}
                              className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-right"
                            />
                          </td>
                          <td className="border border-gray-300 px-4 py-2">
                            <input
                              type="number"
                              required
                              step="0.01"
                              min="0"
                              value={item.unitPrice}
                              onChange={(e) => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                              className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-right"
                            />
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-right">
                            ${(item.total || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-center">
                            {formData.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(index)}
                                className="text-red-600 hover:text-red-800"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex justify-end">
                  <div className="w-64">
                    <div className="flex justify-between py-2">
                      <span className="font-medium">Subtotal:</span>
                      <span>
                        ${calculatedTotals.subTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    {formData.taxRate > 0 && (
                      <div className="flex justify-between py-2">
                        <span>Tax ({formData.taxRate}%):</span>
                        <span>
                          ${calculatedTotals.taxAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between py-2 border-t-2 border-gray-800 font-bold text-lg">
                      <span>Total:</span>
                      <span>
                        ${calculatedTotals.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows="3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Additional notes or terms..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <Button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setSelectedInvoice(null);
                  }}
                  variant="secondary"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                >
                  {selectedInvoice ? 'Update' : 'Create'} Invoice
                </Button>
              </div>
            </form>
      </Modal>

      {/* PDF Viewer */}
      {showPDF && selectedInvoice && (
        <InvoicePDF invoice={selectedInvoice} onClose={() => setShowPDF(false)} />
      )}
    </div>
  );
}


