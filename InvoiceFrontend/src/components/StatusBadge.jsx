export default function StatusBadge({ status, size = 'md' }) {
  const statusConfig = {
    Draft: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Draft' },
    Sent: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Sent' },
    Paid: { bg: 'bg-green-100', text: 'text-green-800', label: 'Paid' },
    Overdue: { bg: 'bg-red-100', text: 'text-red-800', label: 'Overdue' },
    Cancelled: { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Cancelled' },
  };

  const sizeClasses = {
    sm: 'px-1.5 py-0.5 text-xs',
    md: 'px-2 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm',
  };

  const config = statusConfig[status] || statusConfig.Draft;

  return (
    <span className={`inline-flex items-center font-semibold rounded-full ${config.bg} ${config.text} ${sizeClasses[size]}`}>
      {config.label}
    </span>
  );
}


