import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  TrendingUp, 
  Activity, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  BarChart3,
  PieChart,
  Calendar,
  Users,
  MapPin
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Analytics = () => {
  const [analytics, setAnalytics] = useState({});
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState('all');

  useEffect(() => {
    fetchAnalytics();
    fetchIssues();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`${API}/analytics/overview`);
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  const fetchIssues = async () => {
    try {
      const response = await axios.get(`${API}/issues`);
      setIssues(response.data);
    } catch (error) {
      console.error('Error fetching issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusDistribution = () => {
    const statusCount = {};
    issues.forEach(issue => {
      statusCount[issue.status] = (statusCount[issue.status] || 0) + 1;
    });
    return statusCount;
  };

  const getPriorityDistribution = () => {
    const priorityCount = {};
    issues.forEach(issue => {
      priorityCount[issue.priority] = (priorityCount[issue.priority] || 0) + 1;
    });
    return priorityCount;
  };

  const getCategoryDistribution = () => {
    const categoryCount = {};
    issues.forEach(issue => {
      categoryCount[issue.category] = (categoryCount[issue.category] || 0) + 1;
    });
    return Object.entries(categoryCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 8);
  };

  const getRecentTrends = () => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const recentIssues = issues.filter(issue => 
      new Date(issue.reported_date) >= thirtyDaysAgo
    );

    const dailyCount = {};
    recentIssues.forEach(issue => {
      const date = new Date(issue.reported_date).toISOString().split('T')[0];
      dailyCount[date] = (dailyCount[date] || 0) + 1;
    });

    return dailyCount;
  };

  const statusDistribution = getStatusDistribution();
  const priorityDistribution = getPriorityDistribution();
  const categoryDistribution = getCategoryDistribution();
  const recentTrends = getRecentTrends();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="stat-card">
                <div className="skeleton h-16 w-full"></div>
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
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Analytics Dashboard</h1>
          <p className="text-slate-600">
            Insights and trends for civic issue resolution
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Issues</p>
                <p className="text-3xl font-bold text-slate-900">{analytics.total_issues || 0}</p>
                <p className="text-sm text-green-600 mt-1">+12% from last month</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Activity className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Resolution Rate</p>
                <p className="text-3xl font-bold text-green-600">{analytics.resolution_rate || 0}%</p>
                <p className="text-sm text-green-600 mt-1">+5% from last month</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Avg Response Time</p>
                <p className="text-3xl font-bold text-amber-600">2.3d</p>
                <p className="text-sm text-green-600 mt-1">-0.5d from last month</p>
              </div>
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Critical Issues</p>
                <p className="text-3xl font-bold text-red-600">{analytics.critical_issues || 0}</p>
                <p className="text-sm text-red-600 mt-1">+2 from last month</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Status Distribution */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-900 flex items-center">
                <PieChart className="w-5 h-5 mr-2" />
                Status Distribution
              </h2>
            </div>
            
            <div className="space-y-4">
              {Object.entries(statusDistribution).map(([status, count]) => {
                const percentage = ((count / issues.length) * 100).toFixed(1);
                const statusColors = {
                  'Reported': 'bg-blue-500',
                  'Assigned': 'bg-purple-500',
                  'In Progress': 'bg-amber-500',
                  'Resolved': 'bg-green-500',
                  'Closed': 'bg-gray-500'
                };
                
                return (
                  <div key={status}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full ${statusColors[status]}`}></div>
                        <span className="text-sm font-medium text-slate-700">{status}</span>
                      </div>
                      <div className="text-sm text-slate-600">
                        {count} ({percentage}%)
                      </div>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${statusColors[status]}`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Priority Distribution */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-900 flex items-center">
                <BarChart3 className="w-5 h-5 mr-2" />
                Priority Distribution
              </h2>
            </div>
            
            <div className="space-y-4">
              {Object.entries(priorityDistribution).map(([priority, count]) => {
                const percentage = ((count / issues.length) * 100).toFixed(1);
                const priorityColors = {
                  'Critical': 'bg-red-500',
                  'High': 'bg-orange-500',
                  'Medium': 'bg-yellow-500',
                  'Low': 'bg-green-500'
                };
                
                return (
                  <div key={priority}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full ${priorityColors[priority]}`}></div>
                        <span className="text-sm font-medium text-slate-700">{priority}</span>
                      </div>
                      <div className="text-sm text-slate-600">
                        {count} ({percentage}%)
                      </div>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${priorityColors[priority]}`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Category Analysis */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-slate-900 flex items-center">
              <MapPin className="w-5 h-5 mr-2" />
              Top Issue Categories
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {categoryDistribution.map(([category, count], index) => {
              const percentage = ((count / issues.length) * 100).toFixed(1);
              const colors = [
                'bg-blue-500', 'bg-green-500', 'bg-amber-500', 'bg-red-500',
                'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500'
              ];
              
              return (
                <div key={category} className="stat-card">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600 truncate">{category}</p>
                      <p className="text-2xl font-bold text-slate-900">{count}</p>
                      <p className="text-sm text-slate-500">{percentage}% of total</p>
                    </div>
                    <div className={`w-12 h-12 ${colors[index]} bg-opacity-10 rounded-lg flex items-center justify-center`}>
                      <div className={`w-6 h-6 ${colors[index]} rounded`}></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Activity Trends */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-slate-900 flex items-center">
              <TrendingUp className="w-5 h-5 mr-2" />
              Recent Activity (Last 30 Days)
            </h2>
            <div className="flex space-x-2">
              {['7d', '30d', 'all'].map(period => (
                <button
                  key={period}
                  onClick={() => setTimeFilter(period)}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    timeFilter === period
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {period === 'all' ? 'All Time' : period.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {Object.keys(recentTrends).length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-7 gap-2 text-xs text-slate-500 mb-2">
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div>Sat</div>
                <div>Sun</div>
              </div>
              
              <div className="text-center py-8 text-slate-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p>Activity trend visualization would be implemented here</p>
                <p className="text-sm mt-2">
                  {Object.keys(recentTrends).length} days with reported issues
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              <TrendingUp className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>No recent activity data available</p>
            </div>
          )}
        </div>

        {/* Community Impact */}
        <div className="mt-8 bg-gradient-to-r from-amber-500 to-amber-600 rounded-xl shadow-lg text-white p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-90" />
              <p className="text-3xl font-bold mb-1">1,247</p>
              <p className="text-amber-100">Active Citizens</p>
            </div>
            <div className="text-center">
              <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-90" />
              <p className="text-3xl font-bold mb-1">{analytics.resolved_issues || 0}</p>
              <p className="text-amber-100">Issues Resolved</p>
            </div>
            <div className="text-center">
              <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-90" />
              <p className="text-3xl font-bold mb-1">{analytics.resolution_rate || 0}%</p>
              <p className="text-amber-100">Success Rate</p>
            </div>
          </div>
          <div className="text-center mt-6">
            <h3 className="text-xl font-semibold mb-2">Making a Difference Together</h3>
            <p className="text-amber-100">
              CivicResolve has helped improve community infrastructure and quality of life
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;