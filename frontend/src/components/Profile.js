import React, { useState } from 'react';
import { useAuth } from '../App';
import { 
  User, 
  Mail, 
  Shield, 
  Calendar, 
  Settings, 
  Bell,
  Eye,
  EyeOff,
  Save,
  Activity,
  Award,
  TrendingUp
} from 'lucide-react';
import { toast } from 'sonner';

const Profile = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || ''
  });

  const handleSave = () => {
    // Here you would typically make an API call to update the user profile
    toast.success('Profile updated successfully!');
    setIsEditing(false);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'activity', label: 'Activity', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const getRoleColor = (role) => {
    const colors = {
      'citizen': 'text-blue-600 bg-blue-100',
      'contractor': 'text-green-600 bg-green-100',
      'municipal_officer': 'text-amber-600 bg-amber-100',
      'admin': 'text-purple-600 bg-purple-100'
    };
    return colors[role] || 'text-gray-600 bg-gray-100';
  };

  const getRoleLabel = (role) => {
    const labels = {
      'citizen': 'Citizen',
      'contractor': 'Contractor',
      'municipal_officer': 'Municipal Officer',
      'admin': 'Administrator'
    };
    return labels[role] || 'Unknown';
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Profile Settings</h1>
          <p className="text-slate-600">
            Manage your account settings and preferences
          </p>
        </div>

        {/* Profile Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 mb-6">
          <div className="flex items-center space-x-4">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center">
              <span className="text-white text-2xl font-bold">
                {user?.name?.charAt(0)?.toUpperCase()}
              </span>
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-slate-900">{user?.name}</h2>
              <p className="text-slate-600 mb-2">{user?.email}</p>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRoleColor(user?.role)}`}>
                {getRoleLabel(user?.role)}
              </span>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500">Member since</p>
              <p className="font-medium text-slate-700">
                {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="border-b border-slate-200">
            <nav className="flex space-x-8 px-6">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                      activeTab === tab.id
                        ? 'border-amber-500 text-amber-600'
                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-6">
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">Personal Information</h3>
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="btn-secondary flex items-center"
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    {isEditing ? 'Cancel' : 'Edit Profile'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Full Name
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        className="input-field"
                      />
                    ) : (
                      <div className="flex items-center space-x-2 p-3 bg-slate-50 rounded-lg">
                        <User className="w-4 h-4 text-slate-500" />
                        <span className="text-slate-700">{user?.name}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Email Address
                    </label>
                    {isEditing ? (
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="input-field"
                      />
                    ) : (
                      <div className="flex items-center space-x-2 p-3 bg-slate-50 rounded-lg">
                        <Mail className="w-4 h-4 text-slate-500" />
                        <span className="text-slate-700">{user?.email}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Role
                    </label>
                    <div className="flex items-center space-x-2 p-3 bg-slate-50 rounded-lg">
                      <Shield className="w-4 h-4 text-slate-500" />
                      <span className="text-slate-700">{getRoleLabel(user?.role)}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Member Since
                    </label>
                    <div className="flex items-center space-x-2 p-3 bg-slate-50 rounded-lg">
                      <Calendar className="w-4 h-4 text-slate-500" />
                      <span className="text-slate-700">
                        {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                {isEditing && (
                  <div className="flex justify-end">
                    <button
                      onClick={handleSave}
                      className="btn-primary flex items-center"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Activity Tab */}
            {activeTab === 'activity' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-slate-900">Activity Overview</h3>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="stat-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Issues Reported</p>
                        <p className="text-2xl font-bold text-slate-900">12</p>
                      </div>
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Activity className="w-5 h-5 text-blue-600" />
                      </div>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Comments Made</p>
                        <p className="text-2xl font-bold text-slate-900">34</p>
                      </div>
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <Award className="w-5 h-5 text-green-600" />
                      </div>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">Votes Cast</p>
                        <p className="text-2xl font-bold text-slate-900">89</p>
                      </div>
                      <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                        <TrendingUp className="w-5 h-5 text-amber-600" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Activity */}
                <div>
                  <h4 className="font-medium text-slate-900 mb-3">Recent Activity</h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-sm text-slate-700">Reported issue: Broken street light on Main Street</span>
                      <span className="text-xs text-slate-500 ml-auto">2 days ago</span>
                    </div>
                    <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm text-slate-700">Commented on: Sewage overflow near Market Road</span>
                      <span className="text-xs text-slate-500 ml-auto">3 days ago</span>
                    </div>
                    <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
                      <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                      <span className="text-sm text-slate-700">Voted on: Potholes on NH-7 bridge approach</span>
                      <span className="text-xs text-slate-500 ml-auto">1 week ago</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-slate-900">Account Settings</h3>

                {/* Notification Settings */}
                <div>
                  <h4 className="font-medium text-slate-900 mb-3 flex items-center">
                    <Bell className="w-4 h-4 mr-2" />
                    Notification Preferences
                  </h4>
                  <div className="space-y-3">
                    <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
                      <span className="text-sm text-slate-700">Email notifications for issue updates</span>
                      <input type="checkbox" className="toggle" defaultChecked />
                    </label>
                    <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
                      <span className="text-sm text-slate-700">SMS notifications for critical issues</span>
                      <input type="checkbox" className="toggle" />
                    </label>
                    <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
                      <span className="text-sm text-slate-700">Weekly summary emails</span>
                      <input type="checkbox" className="toggle" defaultChecked />
                    </label>
                  </div>
                </div>

                {/* Privacy Settings */}
                <div>
                  <h4 className="font-medium text-slate-900 mb-3 flex items-center">
                    <Eye className="w-4 h-4 mr-2" />
                    Privacy Settings
                  </h4>
                  <div className="space-y-3">
                    <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
                      <span className="text-sm text-slate-700">Show my name on reported issues</span>
                      <input type="checkbox" className="toggle" defaultChecked />
                    </label>
                    <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
                      <span className="text-sm text-slate-700">Allow others to see my activity</span>
                      <input type="checkbox" className="toggle" />
                    </label>
                  </div>
                </div>

                {/* Danger Zone */}
                <div className="border-t border-slate-200 pt-6">
                  <h4 className="font-medium text-red-600 mb-3">Danger Zone</h4>
                  <div className="space-y-3">
                    <button className="w-full p-3 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors text-left">
                      <div className="font-medium">Delete Account</div>
                      <div className="text-sm text-red-500">Permanently delete your account and all data</div>
                    </button>
                  </div>
                </div>

                {/* Logout */}
                <div className="pt-6">
                  <button
                    onClick={logout}
                    className="btn-secondary w-full justify-center"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;