// import { useState, useEffect } from 'react';
// import { expensesAPI, productsAPI } from '../services/api';
// import { useToast } from '../context/ToastContext';
// import Modal from '../components/Modal';
// import Button from '../components/Button';
// import ExportButton from '../components/ExportButton';
// import PageHeader from '../components/PageHeader';
// import EmptyState from '../components/EmptyState';

// export default function Expenses() {
//   const { success, error: showError } = useToast();
//   const [expenses, setExpenses] = useState([]);
//   const [products, setProducts] = useState([]);
//   const [loading, setLoading] = useState(true);
//   // Expenses page removed. This file previously contained the Expenses UI.
//   // The route and sidebar entries have been removed. Keeping a small placeholder
//   // prevents accidental import-time failures during the transition.

//   export default function Expenses() {
//     return null;
//   }
//                     <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">{expense.paymentMethod}</td>
//                     <td className="px-4 py-3 whitespace-nowrap">
//                       <div className="flex items-center space-x-1">
//                         <button onClick={() => handleEdit(expense)} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded transition-colors" title="Edit">
//                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
//                           </svg>
//                         </button>
//                         <button onClick={() => handleDelete(expense.id)} className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-colors" title="Delete">
//                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
//                           </svg>
//                         </button>
//                       </div>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>
//       </div>

//       <Modal
//         isOpen={showModal}
//         onClose={() => setShowModal(false)}
//         title={selectedExpense ? 'Edit Expense' : 'Add New Expense'}
//         size="md"
//       >
//         <form onSubmit={handleSubmit} className="space-y-4">
//           <div>
//             <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
//             <input
//               type="text"
//               required
//               value={formData.description}
//               onChange={(e) => setFormData({ ...formData, description: e.target.value })}
//               className="input-field"
//             />
//           </div>
//           <div className="grid grid-cols-2 gap-4">
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">Amount *</label>
//               <input
//                 type="number"
//                 step="0.01"
//                 required
//                 value={formData.amount}
//                 onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
//                 className="input-field"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
//               <input
//                 type="date"
//                 required
//                 value={formData.expenseDate}
//                 onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
//                 className="input-field"
//               />
//             </div>
//           </div>
//           <div className="grid grid-cols-2 gap-4">
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
//               <input
//                 type="text"
//                 value={formData.category}
//                 onChange={(e) => setFormData({ ...formData, category: e.target.value })}
//                 className="input-field"
//                 placeholder="Office, Travel, Marketing..."
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
//               <select
//                 value={formData.paymentMethod}
//                 onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
//                 className="input-field"
//               >
//                 <option value="Cash">Cash</option>
//                 <option value="Credit Card">Credit Card</option>
//                 <option value="Bank Transfer">Bank Transfer</option>
//                 <option value="Check">Check</option>
//               </select>
//             </div>
//           </div>
//           <div className="grid grid-cols-2 gap-4">
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">Product (Optional - for purchase tracking)</label>
//               <select
//                 value={formData.productId}
//                 onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
//                 className="input-field"
//               >
//                 <option value="">No product link</option>
//                 {products.map((product) => (
//                   <option key={product.id} value={product.id}>
//                     {product.name} (Cost: ${product.cost || 0})
//                   </option>
//                 ))}
//               </select>
//               <p className="text-xs text-gray-500 mt-1">Link to product to auto-increment cumulative quantity</p>
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">Quantity Purchased</label>
//               <input
//                 type="number"
//                 min="0"
//                 value={formData.quantity}
//                 onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
//                 className="input-field"
//                 placeholder="0"
//                 disabled={!formData.productId}
//               />
//               <p className="text-xs text-gray-500 mt-1">Only used if product is selected</p>
//             </div>
            
//           </div>
//           <div>
//             <label className="block text-sm font-medium text-gray-700 mb-2">Receipt URL</label>
//             <input
//               type="url"
//               value={formData.receiptUrl}
//               onChange={(e) => setFormData({ ...formData, receiptUrl: e.target.value })}
//               className="input-field"
//               placeholder="https://..."
//             />
//           </div>
//           <div>
//             <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
//             <textarea
//               value={formData.notes}
//               onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
//               className="input-field"
//               rows="3"
//             />
//           </div>
//           <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
//             <Button type="button" onClick={() => setShowModal(false)} variant="secondary">
//               Cancel
//             </Button>
//             <Button type="submit" variant="primary">
//               {selectedExpense ? 'Update' : 'Add'} Expense
//             </Button>
//           </div>
//         </form>
//       </Modal>
//     </div>
//   );
// }

