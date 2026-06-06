import { useEffect, useState } from 'react';
import { settingsAPI } from '../services/api';

export default function InvoicePDF({ invoice, onClose }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const getFullLogoUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const base = (import.meta.env.VITE_API_URL || 'http://localhost:5103').replace(/\/$/, '');
    return url.startsWith('/') ? `${base}${url}` : `${base}/${url}`;
  };

  const loadSettings = async () => {
    try {
      const response = await settingsAPI.get();
      setSettings(response.data);
      console.log('Settings loaded:', response.data);
      console.log('Logo URL:', response.data?.companyLogoUrl);
      if (response.data?.companyLogoUrl) {
        console.log('Full Logo URL:', getFullLogoUrl(response.data.companyLogoUrl));
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading || !settings) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      </div>
    );
  }

  const subtotal = invoice.items.reduce((sum, item) => sum + item.total, 0);
  const taxAmount = subtotal * (invoice.taxRate / 100);
  const total = subtotal + taxAmount;

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          {/* Print Header - Hidden in screen view */}
          <div className="hidden print:block p-8">
            <div className="flex justify-between items-start mb-8">
              <div>
                {settings.companyLogoUrl && (
                  <img
                    src={getFullLogoUrl(settings.companyLogoUrl)}
                    alt="Company Logo"
                    className="h-16 mb-4 object-contain"
                    onError={(e) => {
                      console.error('Failed to load logo image (print view):', getFullLogoUrl(settings.companyLogoUrl));
                      e.target.style.display = 'none';
                    }}
                    onLoad={() => {
                      console.log('Logo image loaded successfully (print view):', getFullLogoUrl(settings.companyLogoUrl));
                    }}
                  />
                )}
                {!settings.companyLogoUrl && (
                  <div className="text-xs text-gray-400 mb-4">No logo configured</div>
                )}
                <h1 className="text-3xl font-bold text-gray-800">{settings.companyName}</h1>
                {settings.companyAddress && (
                  <p className="text-gray-600 mt-2">{settings.companyAddress}</p>
                )}
                {settings.companyPhone && (
                  <p className="text-gray-600">{settings.companyPhone}</p>
                )}
                {settings.companyEmail && (
                  <p className="text-gray-600">{settings.companyEmail}</p>
                )}
              </div>
              <div className="text-right">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">INVOICE</h2>
                <div className="text-gray-600 space-y-1">
                  <p><strong>Invoice #:</strong> {invoice.invoiceNumber}</p>
                  <p><strong>Date:</strong> {new Date(invoice.invoiceDate).toLocaleDateString()}</p>
                  <p><strong>Due Date:</strong> {new Date(invoice.dueDate).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Bill To:</h3>
                <div className="text-gray-600">
                  <p className="font-medium">{invoice.customer?.name}</p>
                  {invoice.customer?.address && <p>{invoice.customer.address}</p>}
                  {(invoice.customer?.city || invoice.customer?.state || invoice.customer?.zipCode) && (
                    <p>
                      {invoice.customer.city}
                      {invoice.customer.city && invoice.customer.state && ', '}
                      {invoice.customer.state} {invoice.customer.zipCode}
                    </p>
                  )}
                  {invoice.customer?.email && <p>{invoice.customer.email}</p>}
                  {invoice.customer?.phone && <p>{invoice.customer.phone}</p>}
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">From:</h3>
                <div className="text-gray-600">
                  <p className="font-medium">{settings.companyName}</p>
                  {settings.companyAddress && <p>{settings.companyAddress}</p>}
                  {settings.companyPhone && <p>{settings.companyPhone}</p>}
                  {settings.companyEmail && <p>{settings.companyEmail}</p>}
                  {settings.managerName && (
                    <p className="mt-2"><strong>Manager:</strong> {settings.managerName}</p>
                  )}
                </div>
              </div>
            </div>

            <table className="w-full border-collapse mb-6">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-4 py-2 text-left">Description</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">Quantity</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">Unit Price</th>
                  <th className="border border-gray-300 px-4 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={index}>
                    <td className="border border-gray-300 px-4 py-2">{item.description}</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">{item.quantity}</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">
                      ${item.unitPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="border border-gray-300 px-4 py-2 text-right">
                      ${item.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end mb-6">
              <div className="w-64">
                <div className="flex justify-between py-2">
                  <span className="font-medium">Subtotal:</span>
                  <span>${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                {invoice.taxRate > 0 && (
                  <>
                    <div className="flex justify-between py-2">
                      <span>Tax ({invoice.taxRate}%):</span>
                      <span>${taxAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between py-2 border-t-2 border-gray-800 font-bold text-lg">
                  <span>Total:</span>
                  <span>${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            {invoice.notes && (
              <div className="mb-6">
                <h3 className="font-semibold text-gray-800 mb-2">Notes:</h3>
                <p className="text-gray-600">{invoice.notes}</p>
              </div>
            )}

            {settings.defaultNotes && (
              <div className="mb-6">
                <p className="text-gray-600 text-sm">{settings.defaultNotes}</p>
              </div>
            )}

            <div className="text-center text-gray-500 text-sm mt-8">
              <p>Thank you for your business!</p>
            </div>
          </div>

          {/* Screen View */}
          <div className="print:hidden p-8">
            <div className="flex justify-between items-start mb-8">
              <div>
                {settings.companyLogoUrl && (
                  <img
                    src={getFullLogoUrl(settings.companyLogoUrl)}
                    alt="Company Logo"
                    className="h-16 mb-4 object-contain"
                    onError={(e) => {
                      console.error('Failed to load logo image (screen view):', getFullLogoUrl(settings.companyLogoUrl));
                      e.target.style.display = 'none';
                    }}
                    onLoad={() => {
                      console.log('Logo image loaded successfully (screen view):', getFullLogoUrl(settings.companyLogoUrl));
                    }}
                  />
                )}
                {!settings.companyLogoUrl && (
                  <div className="text-xs text-gray-400 mb-4">No logo configured</div>
                )}
                <h1 className="text-3xl font-bold text-gray-800">{settings.companyName}</h1>
                {settings.companyAddress && (
                  <p className="text-gray-600 mt-2">{settings.companyAddress}</p>
                )}
                {settings.companyPhone && (
                  <p className="text-gray-600">{settings.companyPhone}</p>
                )}
                {settings.companyEmail && (
                  <p className="text-gray-600">{settings.companyEmail}</p>
                )}
              </div>
              <div className="text-right">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">INVOICE</h2>
                <div className="text-gray-600 space-y-1">
                  <p><strong>Invoice #:</strong> {invoice.invoiceNumber}</p>
                  <p><strong>Date:</strong> {new Date(invoice.invoiceDate).toLocaleDateString()}</p>
                  <p><strong>Due Date:</strong> {new Date(invoice.dueDate).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Bill To:</h3>
                <div className="text-gray-600">
                  <p className="font-medium">{invoice.customer?.name}</p>
                  {invoice.customer?.address && <p>{invoice.customer.address}</p>}
                  {(invoice.customer?.city || invoice.customer?.state || invoice.customer?.zipCode) && (
                    <p>
                      {invoice.customer.city}
                      {invoice.customer.city && invoice.customer.state && ', '}
                      {invoice.customer.state} {invoice.customer.zipCode}
                    </p>
                  )}
                  {invoice.customer?.email && <p>{invoice.customer.email}</p>}
                  {invoice.customer?.phone && <p>{invoice.customer.phone}</p>}
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">From:</h3>
                <div className="text-gray-600">
                  <p className="font-medium">{settings.companyName}</p>
                  {settings.companyAddress && <p>{settings.companyAddress}</p>}
                  {settings.companyPhone && <p>{settings.companyPhone}</p>}
                  {settings.companyEmail && <p>{settings.companyEmail}</p>}
                  {settings.managerName && (
                    <p className="mt-2"><strong>Manager:</strong> {settings.managerName}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto mb-6">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-4 py-2 text-left">Description</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">Quantity</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">Unit Price</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, index) => (
                    <tr key={index}>
                      <td className="border border-gray-300 px-4 py-2">{item.description}</td>
                      <td className="border border-gray-300 px-4 py-2 text-right">{item.quantity}</td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        ${item.unitPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        ${item.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end mb-6">
              <div className="w-64">
                <div className="flex justify-between py-2">
                  <span className="font-medium">Subtotal:</span>
                  <span>${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                {invoice.taxRate > 0 && (
                  <div className="flex justify-between py-2">
                    <span>Tax ({invoice.taxRate}%):</span>
                    <span>${taxAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 border-t-2 border-gray-800 font-bold text-lg">
                  <span>Total:</span>
                  <span>${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            {invoice.notes && (
              <div className="mb-6">
                <h3 className="font-semibold text-gray-800 mb-2">Notes:</h3>
                <p className="text-gray-600">{invoice.notes}</p>
              </div>
            )}

            {settings.defaultNotes && (
              <div className="mb-6">
                <p className="text-gray-600 text-sm">{settings.defaultNotes}</p>
              </div>
            )}

            <div className="flex justify-end space-x-3 mt-8">
              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          @page {
            margin: 1cm;
          }
          body * {
            visibility: hidden;
          }
          .print\\:block,
          .print\\:block * {
            visibility: visible;
          }
          .print\\:block {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white;
          }
          .print\\:hidden {
            display: none !important;
          }
          button {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}

