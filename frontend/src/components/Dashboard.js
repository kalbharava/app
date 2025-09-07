import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  MapPin,
  MessageSquare,
  ThumbsUp,
  Calendar,
  Users,
  Activity
} from 'lucide-react';
import { useAuth, useSocket } from '../App';
import IssueCard from './IssueCard';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [issues, setIssues] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchIssues();
    fetchAnalytics();
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on('issue:created', (issue) => {
        setIssues(prev => [issue, ...prev]);
      });

      socket.on('issue:updated', (issue) => {
        setIssues(prev => prev.map(i => i.id === issue.id ? issue : i));
      });

      return () => {
        socket.off('issue:created');
        socket.off('issue:updated');
      };
    }
  }, [socket]);

  const fetchIssues = async () => {
    try {
      const response = await axios.get(`${API}/issues`);
      setIssues(response.data);
    } catch (error) {
      console.error('Error fetching issues:', error);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`${API}/analytics/overview`);
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredIssues = issues.filter(issue => {
    if (filter === 'all') return true;
    if (filter === 'critical') return issue.priority === 'Critical';
    if (filter === 'active') return ['Reported', 'Assigned', 'In Progress'].includes(issue.status);
    if (filter === 'resolved') return issue.status === 'Resolved';
    return true;
  });

  const getPriorityClass = (priority) => {
    const classes = {
      'Critical': 'priority-critical',
      'High': 'priority-high',
      'Medium': 'priority-medium',
      'Low': 'priority-low'
    };
    return classes[priority] || 'priority-medium';
  };

  const getStatusClass = (status) => {
    const classes = {
      'Reported': 'status-reported',
      'Assigned': 'status-assigned',
      'In Progress': 'status-in-progress',
      'Resolved': 'status-resolved',
      'Closed': 'status-closed'
    };
    return classes[status] || 'status-reported';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="stat-card">
                <div className="skeleton h-12 w-12 rounded-lg mb-4"></div>
                <div className="skeleton-title mb-2"></div>
                <div className="skeleton-text"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Welcome{user ? `, ${user.name}` : ' to CivicResolve'}
          </h1>
          <p className="text-slate-600">
            Track and resolve civic issues in your community through crowdsourced reporting
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Issues</p>
                <p className="text-3xl font-bold text-slate-900">{analytics.total_issues || 0}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Activity className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Critical Issues</p>
                <p className="text-3xl font-bold text-red-600">{analytics.critical_issues || 0}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">In Progress</p>
                <p className="text-3xl font-bold text-amber-600">{analytics.in_progress || 0}</p>
              </div>
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Resolved</p>
                <p className="text-3xl font-bold text-green-600">{analytics.resolved_issues || 0}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        {user && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link to="/report" className="btn-primary flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 mr-2" />
                Report New Issue
              </Link>
              <Link to="/map" className="btn-secondary flex items-center justify-center">
                <MapPin className="w-5 h-5 mr-2" />
                View Issue Map
              </Link>
              <Link to="/analytics" className="btn-secondary flex items-center justify-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                View Analytics
              </Link>
            </div>
          </div>
        )}

        {/* Resolution Rate */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-900">Community Impact</h2>
            <span className="text-2xl font-bold text-green-600">
              {analytics.resolution_rate || 0}%
            </span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-3 mb-4">
            <div 
              className="gradient-success h-3 rounded-full transition-all duration-500"
              style={{ width: `${analytics.resolution_rate || 0}%` }}
            ></div>
          </div>
          <p className="text-sm text-slate-600">
            Resolution rate based on completed vs. total reported issues
          </p>
        </div>

        {/* Issues Filter */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-4 md:mb-0">Recent Issues</h2>
            
            <div className="flex space-x-2">
              {[
                { key: 'all', label: 'All Issues' },
                { key: 'critical', label: 'Critical' },
                { key: 'active', label: 'Active' },
                { key: 'resolved', label: 'Resolved' }
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === key
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Issues Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredIssues.length > 0 ? (
              filteredIssues.slice(0, 6).map(issue => (
                <IssueCard 
                  key={issue.id} 
                  issue={issue}
                  getPriorityClass={getPriorityClass}
                  getStatusClass={getStatusClass}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <Activity className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-600">No issues found for the selected filter</p>
              </div>
            )}
          </div>

          {filteredIssues.length > 6 && (
            <div className="text-center mt-8">
              <Link to="/map" className="btn-secondary">
                View All Issues
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;