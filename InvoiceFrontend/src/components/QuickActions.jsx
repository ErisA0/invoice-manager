import { Link } from 'react-router-dom';
import Button from './Button';

export default function QuickActions() {
  return (
    <div className="card p-2 mb-4">
      <h3 className="text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Quick Actions</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5">
        <Link to="/invoices?action=create">
          <Button variant="outline" size="sm" className="w-full text-xs py-1">
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Invoice
          </Button>
        </Link>
        <Link to="/customers?action=create">
          <Button variant="outline" size="sm" className="w-full text-xs py-1">
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
            Add Customer
          </Button>
        </Link>
        {/* <Link to="/expenses?action=create">
          <Button variant="outline" size="sm" className="w-full text-xs py-1">
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Add Expense
          </Button>
        </Link> */}
        <Link to="/products?action=create">
          <Button variant="outline" size="sm" className="w-full text-xs py-1">
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Add Product
          </Button>
        </Link>
      </div>
    </div>
  );
}


