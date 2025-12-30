import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface AdminEditModalProps {
  type: string;
  data: any;
  onClose: () => void;
  onSave: (table: string, id: string, updates: any) => void;
}

export default function AdminEditModal({ type, data, onClose, onSave }: AdminEditModalProps) {
  const [formData, setFormData] = useState({ ...data });

  useEffect(() => {
    setFormData({ ...data });
  }, [data]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let table = '';
    switch (type) {
      case 'user': table = 'user_profiles'; break;
      case 'vendor': table = 'vendor_profiles'; break;
      case 'booking': table = 'bookings'; break;
      case 'service': table = 'vendor_services'; break;
      case 'review': table = 'service_reviews'; break;
      case 'wallet': table = 'wallet_transactions'; break;
      case 'payment': table = 'payment_methods'; break;
      case 'vendor_wallet': table = 'vendor_wallet'; break;
      case 'payout': table = 'payout_requests'; break;
    }

    onSave(table, data.id, formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex justify-between items-center">
          <h3 className="text-2xl font-bold">Edit {type}</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {Object.entries(formData).map(([key, value]) => {
            if (key === 'id' || key === 'created_at' || key === 'updated_at' || key === 'user' || key === 'vendor' || key === 'service' || key === 'booking') {
              return null;
            }

            return (
              <div key={key}>
                <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">
                  {key.replace(/_/g, ' ')}
                </label>
                {typeof value === 'boolean' ? (
                  <select
                    value={value.toString()}
                    onChange={(e) => setFormData({ ...formData, [key]: e.target.value === 'true' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="true">True</option>
                    <option value="false">False</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    value={value || ''}
                    onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                )}
              </div>
            );
          })}

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-semibold"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-800 px-6 py-3 rounded-lg hover:bg-gray-300 font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
