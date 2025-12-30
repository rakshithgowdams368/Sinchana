import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import AdminEditModal from '../components/AdminEditModal';
import {
  Shield, Users, Briefcase, LogOut, TrendingUp, Check, X,
  LayoutDashboard, CreditCard, Calendar, Wallet, UserCircle,
  Package, Star, Menu, ChevronRight, Edit, Trash2, Plus, DollarSign
} from 'lucide-react';

interface VendorProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  business_name: string;
  phone: string;
  location: string;
  pin_code: string;
  approval_status: string;
  is_approved: boolean;
  rating: number;
  jobs_completed: number;
  created_at: string;
}

export default function AdminDashboard() {
  const [profile, setProfile] = useState<any>(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [stats, setStats] = useState({
    users: 0,
    vendors: 0,
    admins: 0,
    pendingVendors: 0,
    bookings: 0,
    services: 0
  });

  const [users, setUsers] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [walletTransactions, setWalletTransactions] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [pendingVendors, setPendingVendors] = useState<VendorProfile[]>([]);
  const [vendorWallets, setVendorWallets] = useState<any[]>([]);
  const [payoutRequests, setPayoutRequests] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [editModal, setEditModal] = useState<{ type: string; data: any } | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (activeView !== 'dashboard') {
      loadViewData(activeView);
    }
  }, [activeView]);

  const loadDashboard = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        navigate('/admin_auth');
        return;
      }

      const { data: adminProfile } = await supabase
        .from('admin_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (adminProfile) {
        setProfile(adminProfile);
        await loadStats();
        await loadPendingVendors();
      } else {
        navigate('/admin_auth');
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const [usersResult, vendorsResult, adminsResult, pendingResult, bookingsResult, servicesResult] = await Promise.all([
        supabase.from('user_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('vendor_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('admin_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('vendor_profiles').select('id', { count: 'exact', head: true }).eq('approval_status', 'pending'),
        supabase.from('bookings').select('id', { count: 'exact', head: true }),
        supabase.from('vendor_services').select('id', { count: 'exact', head: true }),
      ]);

      setStats({
        users: usersResult.count || 0,
        vendors: vendorsResult.count || 0,
        admins: adminsResult.count || 0,
        pendingVendors: pendingResult.count || 0,
        bookings: bookingsResult.count || 0,
        services: servicesResult.count || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadPendingVendors = async () => {
    try {
      const { data, error } = await supabase
        .from('vendor_profiles')
        .select('*')
        .eq('approval_status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPendingVendors(data || []);
    } catch (error) {
      console.error('Error loading pending vendors:', error);
    }
  };

  const loadViewData = async (view: string) => {
    setDataLoading(true);
    try {
      switch (view) {
        case 'users':
          const { data: usersData } = await supabase
            .from('user_profiles')
            .select('*')
            .order('created_at', { ascending: false });
          setUsers(usersData || []);
          break;

        case 'vendors':
          const { data: vendorsData } = await supabase
            .from('vendor_profiles')
            .select('*')
            .order('created_at', { ascending: false });
          setVendors(vendorsData || []);
          break;

        case 'bookings':
          const { data: bookingsData } = await supabase
            .from('bookings')
            .select(`
              *,
              user:user_profiles(full_name, email),
              vendor:vendor_profiles(business_name, phone),
              service:vendor_services(service_name, service_type)
            `)
            .order('created_at', { ascending: false });
          setBookings(bookingsData || []);
          break;

        case 'wallet':
          const { data: walletData } = await supabase
            .from('wallet_transactions')
            .select(`
              *,
              user:user_profiles(full_name, email)
            `)
            .order('created_at', { ascending: false })
            .limit(100);
          setWalletTransactions(walletData || []);
          break;

        case 'payments':
          const { data: paymentsData } = await supabase
            .from('payment_methods')
            .select(`
              *,
              user:user_profiles(full_name, email)
            `)
            .order('created_at', { ascending: false });
          setPaymentMethods(paymentsData || []);
          break;

        case 'services':
          const { data: servicesData } = await supabase
            .from('vendor_services')
            .select(`
              *,
              vendor:vendor_profiles(business_name, phone, email)
            `)
            .order('created_at', { ascending: false });
          setServices(servicesData || []);
          break;

        case 'reviews':
          const { data: reviewsData } = await supabase
            .from('service_reviews')
            .select(`
              *,
              user:user_profiles(full_name),
              vendor:vendor_profiles(business_name),
              booking:bookings(id)
            `)
            .order('created_at', { ascending: false });
          setReviews(reviewsData || []);
          break;

        case 'vendor_wallets':
          const { data: vendorWalletsData } = await supabase
            .from('vendor_wallet')
            .select(`
              *,
              vendor:vendor_profiles(business_name, email)
            `)
            .order('updated_at', { ascending: false });
          setVendorWallets(vendorWalletsData || []);
          break;

        case 'payouts':
          const { data: payoutsData } = await supabase
            .from('payout_requests')
            .select(`
              *,
              vendor:vendor_profiles(business_name, email, phone)
            `)
            .order('requested_at', { ascending: false });
          setPayoutRequests(payoutsData || []);
          break;
      }
    } catch (error) {
      console.error(`Error loading ${view} data:`, error);
    } finally {
      setDataLoading(false);
    }
  };

  const handleDelete = async (table: string, id: string) => {
    if (!confirm(`Are you sure you want to delete this ${table}?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id);

      if (error) throw error;

      alert('Deleted successfully!');
      loadViewData(activeView);
      loadStats();
    } catch (error: any) {
      console.error('Error deleting:', error);
      alert('Error deleting: ' + error.message);
    }
  };

  const handleUpdate = async (table: string, id: string, updates: any) => {
    try {
      const { error } = await supabase
        .from(table)
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      alert('Updated successfully!');
      setEditModal(null);
      loadViewData(activeView);
      loadStats();
    } catch (error: any) {
      console.error('Error updating:', error);
      alert('Error updating: ' + error.message);
    }
  };

  const handleApprove = async (vendorId: string) => {
    setProcessingId(vendorId);
    try {
      const { error } = await supabase
        .from('vendor_profiles')
        .update({
          is_approved: true,
          approval_status: 'approved',
        })
        .eq('id', vendorId);

      if (error) throw error;

      await loadStats();
      await loadPendingVendors();
      if (activeView === 'vendors') {
        await loadViewData('vendors');
      }
    } catch (error) {
      console.error('Error approving vendor:', error);
      alert('Failed to approve vendor. Please try again.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (vendorId: string) => {
    setProcessingId(vendorId);
    try {
      const { error } = await supabase
        .from('vendor_profiles')
        .update({
          is_approved: false,
          approval_status: 'rejected',
        })
        .eq('id', vendorId);

      if (error) throw error;

      await loadStats();
      await loadPendingVendors();
      if (activeView === 'vendors') {
        await loadViewData('vendors');
      }
    } catch (error) {
      console.error('Error rejecting vendor:', error);
      alert('Failed to reject vendor. Please try again.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleApprovePayout = async (payoutId: string, vendorId: string, amount: number) => {
    if (!confirm(`Are you sure you want to approve this payout of ₹${amount}?`)) {
      return;
    }

    setProcessingId(payoutId);
    try {
      const { data: wallet, error: walletError } = await supabase
        .from('vendor_wallet')
        .select('*')
        .eq('vendor_id', vendorId)
        .maybeSingle();

      if (walletError) throw walletError;

      if (!wallet) {
        throw new Error('Vendor wallet not found');
      }

      if (wallet.available_balance < amount) {
        throw new Error('Insufficient balance in vendor wallet');
      }

      const newAvailableBalance = wallet.available_balance - amount;
      const newTotalWithdrawn = wallet.total_withdrawn + amount;

      const { error: updateWalletError } = await supabase
        .from('vendor_wallet')
        .update({
          available_balance: newAvailableBalance,
          total_withdrawn: newTotalWithdrawn,
          updated_at: new Date().toISOString(),
        })
        .eq('vendor_id', vendorId);

      if (updateWalletError) throw updateWalletError;

      const { error: updatePayoutError } = await supabase
        .from('payout_requests')
        .update({
          status: 'completed',
          processed_at: new Date().toISOString(),
        })
        .eq('id', payoutId);

      if (updatePayoutError) throw updatePayoutError;

      alert('Payout approved successfully!');
      loadViewData('payouts');
      if (activeView === 'vendor_wallets') {
        loadViewData('vendor_wallets');
      }
    } catch (error: any) {
      console.error('Error approving payout:', error);
      alert('Error approving payout: ' + error.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectPayout = async (payoutId: string) => {
    if (!confirm('Are you sure you want to reject this payout request?')) {
      return;
    }

    setProcessingId(payoutId);
    try {
      const { error } = await supabase
        .from('payout_requests')
        .update({
          status: 'rejected',
          processed_at: new Date().toISOString(),
        })
        .eq('id', payoutId);

      if (error) throw error;

      alert('Payout rejected successfully!');
      loadViewData('payouts');
    } catch (error: any) {
      console.error('Error rejecting payout:', error);
      alert('Error rejecting payout: ' + error.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'users', label: 'User Profiles', icon: UserCircle },
    { id: 'vendors', label: 'Vendor Profiles', icon: Briefcase },
    { id: 'services', label: 'Vendor Services', icon: Package },
    { id: 'bookings', label: 'Bookings', icon: Calendar },
    { id: 'reviews', label: 'Service Reviews', icon: Star },
    { id: 'wallet', label: 'Wallet Transactions', icon: Wallet },
    { id: 'payments', label: 'Payment Methods', icon: CreditCard },
    { id: 'vendor_wallets', label: 'Vendor Wallets', icon: DollarSign },
    { id: 'payouts', label: 'Payout Requests', icon: DollarSign },
  ];


  const renderContent = () => {
    if (dataLoading && activeView !== 'dashboard') {
      return (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    switch (activeView) {
      case 'dashboard':
        return renderDashboard();
      case 'users':
        return renderUsers();
      case 'vendors':
        return renderVendors();
      case 'bookings':
        return renderBookings();
      case 'wallet':
        return renderWalletTransactions();
      case 'payments':
        return renderPaymentMethods();
      case 'services':
        return renderServices();
      case 'reviews':
        return renderReviews();
      case 'vendor_wallets':
        return renderVendorWallets();
      case 'payouts':
        return renderPayouts();
      default:
        return renderDashboard();
    }
  };

  const renderDashboard = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-blue-600">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-100 p-3 rounded-lg">
              <Users size={24} className="text-blue-600" />
            </div>
            <TrendingUp size={20} className="text-green-600" />
          </div>
          <h3 className="text-gray-600 text-sm font-medium mb-1">Total Users</h3>
          <p className="text-3xl font-bold text-gray-800">{stats.users}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-green-600">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-100 p-3 rounded-lg">
              <Briefcase size={24} className="text-green-600" />
            </div>
            <TrendingUp size={20} className="text-green-600" />
          </div>
          <h3 className="text-gray-600 text-sm font-medium mb-1">Total Vendors</h3>
          <p className="text-3xl font-bold text-gray-800">{stats.vendors}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-purple-600">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-100 p-3 rounded-lg">
              <Calendar size={24} className="text-purple-600" />
            </div>
          </div>
          <h3 className="text-gray-600 text-sm font-medium mb-1">Total Bookings</h3>
          <p className="text-3xl font-bold text-gray-800">{stats.bookings}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-amber-600">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-amber-100 p-3 rounded-lg">
              <Shield size={24} className="text-amber-600" />
            </div>
          </div>
          <h3 className="text-gray-600 text-sm font-medium mb-1">Pending Approvals</h3>
          <p className="text-3xl font-bold text-gray-800">{stats.pendingVendors}</p>
        </div>
      </div>

      {pendingVendors.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Pending Vendor Approvals</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 text-gray-700 font-semibold">Name</th>
                  <th className="text-left py-3 px-4 text-gray-700 font-semibold">Business</th>
                  <th className="text-left py-3 px-4 text-gray-700 font-semibold">Email</th>
                  <th className="text-left py-3 px-4 text-gray-700 font-semibold">Phone</th>
                  <th className="text-left py-3 px-4 text-gray-700 font-semibold">Location</th>
                  <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingVendors.map((vendor) => (
                  <tr key={vendor.id} className="border-b hover:bg-gray-50">
                    <td className="py-4 px-4">
                      {vendor.first_name} {vendor.last_name}
                    </td>
                    <td className="py-4 px-4">{vendor.business_name}</td>
                    <td className="py-4 px-4">{vendor.email}</td>
                    <td className="py-4 px-4">{vendor.phone}</td>
                    <td className="py-4 px-4">
                      {vendor.location}, {vendor.pin_code}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleApprove(vendor.id)}
                          disabled={processingId === vendor.id}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                          <Check size={16} />
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(vendor.id)}
                          disabled={processingId === vendor.id}
                          className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                          <X size={16} />
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );

  const renderUsers = () => (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">User Profiles - Full Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Name</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Email</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Phone</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Wallet Balance</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b hover:bg-gray-50">
                <td className="py-4 px-4">{user.full_name}</td>
                <td className="py-4 px-4">{user.email}</td>
                <td className="py-4 px-4">{user.phone || 'N/A'}</td>
                <td className="py-4 px-4">₹{user.wallet_balance || 0}</td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setEditModal({ type: 'user', data: user })}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Edit size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete('user_profiles', user.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <p className="text-center py-8 text-gray-500">No users found</p>
        )}
      </div>
    </div>
  );

  const renderVendors = () => (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Vendor Profiles - Full Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Business Name</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Name</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Email</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Rating</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Status</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((vendor) => (
              <tr key={vendor.id} className="border-b hover:bg-gray-50">
                <td className="py-4 px-4 font-medium">{vendor.business_name}</td>
                <td className="py-4 px-4">{vendor.first_name} {vendor.last_name}</td>
                <td className="py-4 px-4">{vendor.email}</td>
                <td className="py-4 px-4">{vendor.rating?.toFixed(1) || '0.0'}</td>
                <td className="py-4 px-4 text-center">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    vendor.is_approved
                      ? 'bg-green-100 text-green-800'
                      : vendor.approval_status === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {vendor.approval_status}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setEditModal({ type: 'vendor', data: vendor })}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Edit size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete('vendor_profiles', vendor.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderBookings = () => (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Bookings - Full Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">User</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Vendor</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Amount</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Status</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id} className="border-b hover:bg-gray-50">
                <td className="py-4 px-4">{booking.user?.full_name || 'N/A'}</td>
                <td className="py-4 px-4">{booking.vendor?.business_name}</td>
                <td className="py-4 px-4">₹{booking.total_amount}</td>
                <td className="py-4 px-4 text-center">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    booking.status === 'completed' ? 'bg-green-100 text-green-800' :
                    booking.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {booking.status}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setEditModal({ type: 'booking', data: booking })}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Edit size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete('bookings', booking.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderServices = () => (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Vendor Services - Full Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Vendor</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Service</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Price</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Status</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {services.map((service) => (
              <tr key={service.id} className="border-b hover:bg-gray-50">
                <td className="py-4 px-4">{service.vendor?.business_name}</td>
                <td className="py-4 px-4">{service.service_name}</td>
                <td className="py-4 px-4">₹{service.base_price}</td>
                <td className="py-4 px-4 text-center">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    service.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {service.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setEditModal({ type: 'service', data: service })}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Edit size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete('vendor_services', service.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderReviews = () => (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Service Reviews - Full Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">User</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Vendor</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Rating</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Review</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {reviews.map((review) => (
              <tr key={review.id} className="border-b hover:bg-gray-50">
                <td className="py-4 px-4">{review.user?.full_name || 'N/A'}</td>
                <td className="py-4 px-4">{review.vendor?.business_name}</td>
                <td className="py-4 px-4">
                  <div className="flex items-center gap-1">
                    <Star size={16} className="text-yellow-500 fill-yellow-500" />
                    <span className="font-semibold">{review.rating}</span>
                  </div>
                </td>
                <td className="py-4 px-4 max-w-md">{review.review_text || 'No review'}</td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setEditModal({ type: 'review', data: review })}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Edit size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete('service_reviews', review.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderWalletTransactions = () => (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Wallet Transactions - Full Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">User</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Type</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Amount</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Balance After</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {walletTransactions.map((transaction) => (
              <tr key={transaction.id} className="border-b hover:bg-gray-50">
                <td className="py-4 px-4">{transaction.user?.full_name || 'N/A'}</td>
                <td className="py-4 px-4">{transaction.transaction_type}</td>
                <td className="py-4 px-4">₹{transaction.amount}</td>
                <td className="py-4 px-4">₹{transaction.balance_after}</td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setEditModal({ type: 'wallet', data: transaction })}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Edit size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete('wallet_transactions', transaction.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderPaymentMethods = () => (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Payment Methods - Full Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">User</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Type</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Display Name</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paymentMethods.map((method) => (
              <tr key={method.id} className="border-b hover:bg-gray-50">
                <td className="py-4 px-4">{method.user?.full_name || 'N/A'}</td>
                <td className="py-4 px-4">{method.method_type}</td>
                <td className="py-4 px-4">{method.display_name}</td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setEditModal({ type: 'payment', data: method })}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Edit size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete('payment_methods', method.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderVendorWallets = () => (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Vendor Wallets - Full Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Vendor</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Available Balance</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Pending Balance</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Total Earned</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Total Withdrawn</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {vendorWallets.map((wallet) => (
              <tr key={wallet.id} className="border-b hover:bg-gray-50">
                <td className="py-4 px-4">{wallet.vendor?.business_name || 'N/A'}</td>
                <td className="py-4 px-4">₹{wallet.available_balance || 0}</td>
                <td className="py-4 px-4">₹{wallet.pending_balance || 0}</td>
                <td className="py-4 px-4">₹{wallet.total_earned || 0}</td>
                <td className="py-4 px-4">₹{wallet.total_withdrawn || 0}</td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => setEditModal({ type: 'vendor_wallet', data: wallet })}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Edit size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete('vendor_wallet', wallet.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderPayouts = () => (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Payout Requests - Full Management</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Vendor</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Amount</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Bank Account</th>
              <th className="text-left py-3 px-4 text-gray-700 font-semibold">Bank Name</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Status</th>
              <th className="text-center py-3 px-4 text-gray-700 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {payoutRequests.map((payout) => (
              <tr key={payout.id} className="border-b hover:bg-gray-50">
                <td className="py-4 px-4">{payout.vendor?.business_name || 'N/A'}</td>
                <td className="py-4 px-4 font-semibold">₹{payout.amount}</td>
                <td className="py-4 px-4">
                  {payout.bank_account_number}
                  <br />
                  <span className="text-xs text-gray-500">IFSC: {payout.bank_ifsc_code}</span>
                </td>
                <td className="py-4 px-4">{payout.bank_name || 'N/A'}</td>
                <td className="py-4 px-4 text-center">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    payout.status === 'completed' ? 'bg-green-100 text-green-800' :
                    payout.status === 'rejected' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {payout.status}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {payout.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprovePayout(payout.id, payout.vendor_id, payout.amount)}
                          disabled={processingId === payout.id}
                          className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700 flex items-center gap-1 disabled:opacity-50"
                        >
                          <Check size={12} />
                          Approve
                        </button>
                        <button
                          onClick={() => handleRejectPayout(payout.id)}
                          disabled={processingId === payout.id}
                          className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1 disabled:opacity-50"
                        >
                          <X size={12} />
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => setEditModal({ type: 'payout', data: payout })}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Edit size={12} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete('payout_requests', payout.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {payoutRequests.length === 0 && (
          <p className="text-center py-8 text-gray-500">No payout requests found</p>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className={`bg-white shadow-lg transition-all duration-300 ${
        sidebarOpen ? 'w-64' : 'w-20'
      } flex flex-col`}>
        <div className="p-4 border-b flex items-center justify-between">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <Shield size={24} className="text-blue-600" />
              <span className="font-bold text-gray-800">Admin</span>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <Menu size={20} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  activeView === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon size={20} />
                {sidebarOpen && <span className="font-medium">{item.label}</span>}
                {sidebarOpen && activeView === item.id && (
                  <ChevronRight size={16} className="ml-auto" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut size={20} />
            {sidebarOpen && <span className="font-medium">Sign Out</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-8 py-6">
            <h1 className="text-3xl font-bold text-gray-800">
              {menuItems.find(item => item.id === activeView)?.label || 'Dashboard'}
            </h1>
            <p className="text-gray-600 mt-1">
              {profile?.full_name || 'Admin'} - System Administrator with Full CRUD Access
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-8 py-8">
          {renderContent()}
        </div>
      </main>

      {editModal && (
        <AdminEditModal
          type={editModal.type}
          data={editModal.data}
          onClose={() => setEditModal(null)}
          onSave={handleUpdate}
        />
      )}
    </div>
  );
}
