import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../App';
import { 
  Home, 
  Map, 
  Plus, 
  BarChart3, 
  User, 
  LogOut, 
  LogIn,
  UserPlus,
  Bell,
  Settings
} from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-nav">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">CR</span>
            </div>
            <span className="text-xl font-bold text-slate-800">CivicResolve</span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-1">
            <Link
              to="/"
              className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/') 
                  ? 'bg-slate-100 text-slate-900' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Home className="w-4 h-4 mr-2" />
              Dashboard
            </Link>
            
            <Link
              to="/map"
              className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/map') 
                  ? 'bg-slate-100 text-slate-900' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Map className="w-4 h-4 mr-2" />
              Map View
            </Link>

            {user && (
              <Link
                to="/report"
                className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive('/report') 
                    ? 'bg-amber-100 text-amber-900' 
                    : 'text-slate-600 hover:text-amber-700 hover:bg-amber-50'
                }`}
              >
                <Plus className="w-4 h-4 mr-2" />
                Report Issue
              </Link>
            )}
            
            <Link
              to="/analytics"
              className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive('/analytics') 
                  ? 'bg-slate-100 text-slate-900' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Analytics
            </Link>
          </div>

          {/* User Menu */}
          <div className="flex items-center space-x-2">
            {user ? (
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Bell className="w-5 h-5 text-slate-600 hover:text-slate-900 cursor-pointer" />
                  <span className="notification-badge">3</span>
                </div>
                
                <Link
                  to="/profile"
                  className="flex items-center space-x-2 px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="hidden md:block">
                    <p className="text-sm font-medium text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500 capitalize">{user.role}</p>
                  </div>
                </Link>
                
                <button
                  onClick={handleLogout}
                  className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="flex items-center px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
                >
                  <LogIn className="w-4 h-4 mr-2" />
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn-primary flex items-center"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden border-t border-slate-200">
        <div className="px-4 py-2 flex space-x-1 overflow-x-auto">
          <Link
            to="/"
            className={`flex items-center px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              isActive('/') 
                ? 'bg-slate-100 text-slate-900' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Home className="w-4 h-4 mr-1" />
            Dashboard
          </Link>
          
          <Link
            to="/map"
            className={`flex items-center px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              isActive('/map') 
                ? 'bg-slate-100 text-slate-900' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Map className="w-4 h-4 mr-1" />
            Map
          </Link>

          {user && (
            <Link
              to="/report"
              className={`flex items-center px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                isActive('/report') 
                  ? 'bg-amber-100 text-amber-900' 
                  : 'text-slate-600 hover:text-amber-700 hover:bg-amber-50'
              }`}
            >
              <Plus className="w-4 h-4 mr-1" />
              Report
            </Link>
          )}
          
          <Link
            to="/analytics"
            className={`flex items-center px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              isActive('/analytics') 
                ? 'bg-slate-100 text-slate-900' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-4 h-4 mr-1" />
            Analytics
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;