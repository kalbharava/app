import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  User, 
  MessageSquare, 
  ThumbsUp, 
  Clock,
  CheckCircle,
  AlertCircle,
  Send,
  Image as ImageIcon,
  Tag,
  UserCheck,
  Settings
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { useAuth, useSocket } from '../App';
import 'leaflet/dist/leaflet.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const IssueDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [commenting, setCommenting] = useState(false);
  const [voting, setVoting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);

  useEffect(() => {
    fetchIssue();
    fetchComments();
  }, [id]);

  useEffect(() => {
    if (socket) {
      socket.on('issue:updated', (updatedIssue) => {
        if (updatedIssue.id === id) {
          setIssue(updatedIssue);
        }
      });

      socket.on('issue:commented', (data) => {
        if (data.issue_id === id) {
          setComments(prev => [...prev, data.comment]);
          setIssue(prev => prev ? { ...prev, comments: data.total_comments } : null);
        }
      });

      socket.on('issue:voted', (data) => {
        if (data.issue_id === id) {
          setIssue(prev => prev ? { ...prev, votes: data.votes } : null);
        }
      });

      return () => {
        socket.off('issue:updated');
        socket.off('issue:commented');
        socket.off('issue:voted');
      };
    }
  }, [socket, id]);

  const fetchIssue = async () => {
    try {
      const response = await axios.get(`${API}/issues/${id}`);
      setIssue(response.data);
    } catch (error) {
      toast.error('Issue not found');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const response = await axios.get(`${API}/issues/${id}/comments`);
      setComments(response.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const handleVote = async () => {
    if (!user) {
      toast.error('Please login to vote');
      return;
    }

    setVoting(true);
    try {
      const response = await axios.post(`${API}/issues/${id}/vote`);
      setIssue(prev => ({ ...prev, votes: response.data.votes }));
      setHasVoted(!hasVoted);
      toast.success(response.data.message);
    } catch (error) {
      toast.error('Failed to vote');
    } finally {
      setVoting(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to comment');
      return;
    }

    if (!newComment.trim()) {
      toast.error('Please enter a comment');
      return;
    }

    setCommenting(true);
    try {
      const response = await axios.post(`${API}/issues/${id}/comment`, {
        text: newComment
      });
      setComments(prev => [...prev, response.data]);
      setNewComment('');
      toast.success('Comment added');
    } catch (error) {
      toast.error('Failed to add comment');
    } finally {
      setCommenting(false);
    }
  };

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

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Resolved':
        return <CheckCircle className="w-5 h-5" />;
      case 'In Progress':
        return <Clock className="w-5 h-5" />;
      default:
        return <AlertCircle className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-8">
            <div className="animate-pulse">
              <div className="skeleton h-8 w-3/4 mb-4"></div>
              <div className="skeleton h-4 w-full mb-2"></div>
              <div className="skeleton h-4 w-2/3 mb-4"></div>
              <div className="skeleton h-64 w-full"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Issue Not Found</h2>
            <p className="text-slate-600">The issue you're looking for doesn't exist.</p>
            <Link to="/" className="btn-primary mt-4 inline-flex items-center">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </button>
        </div>

        {/* Main Issue Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden mb-6">
          {/* Header */}
          <div className="p-6 border-b border-slate-100">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between space-y-4 md:space-y-0">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-3">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getPriorityClass(issue.priority)}`}>
                    {issue.priority}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-2 ${getStatusClass(issue.status)}`}>
                    {getStatusIcon(issue.status)}
                    <span>{issue.status}</span>
                  </span>
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">
                  {issue.title}
                </h1>
                <p className="text-sm text-slate-500 font-mono">{issue.id}</p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleVote}
                  disabled={voting}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    hasVoted
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-600'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span>{issue.votes || 0}</span>
                </button>
                
                {user && (user.role === 'municipal_officer' || user.role === 'admin') && (
                  <button className="btn-secondary flex items-center">
                    <Settings className="w-4 h-4 mr-2" />
                    Manage
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Description */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-3">Description</h2>
              <p className="text-slate-700 leading-relaxed">{issue.description}</p>
            </div>

            {/* Images */}
            {issue.images && issue.images.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center">
                  <ImageIcon className="w-5 h-5 mr-2" />
                  Photos ({issue.images.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {issue.images.map((image, index) => (
                    <img
                      key={index}
                      src={image}
                      alt={`Issue photo ${index + 1}`}
                      className="w-full h-48 object-cover rounded-lg cursor-pointer hover:opacity-80 transition-opacity"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Meta Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Location */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-2 flex items-center">
                  <MapPin className="w-4 h-4 mr-2" />
                  Location
                </h3>
                <p className="text-slate-600 text-sm mb-3">{issue.location.address}</p>
                <div className="h-48 rounded-lg overflow-hidden">
                  <MapContainer
                    center={[issue.location.lat, issue.location.lng]}
                    zoom={15}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <Marker position={[issue.location.lat, issue.location.lng]} />
                  </MapContainer>
                </div>
              </div>

              {/* Details */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">Issue Details</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Category:</span>
                    <span className="font-medium">{issue.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Reported:</span>
                    <span className="font-medium">
                      {formatDistanceToNow(new Date(issue.reported_date), { addSuffix: true })}
                    </span>
                  </div>
                  {issue.reporter && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Reporter:</span>
                      <span className="font-medium">{issue.reporter.name || 'Anonymous'}</span>
                    </div>
                  )}
                  {issue.assigned_to && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Assigned to:</span>
                      <span className="font-medium">{issue.assigned_to}</span>
                    </div>
                  )}
                  {issue.estimated_resolution && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Est. Resolution:</span>
                      <span className="font-medium">{issue.estimated_resolution}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-600">Comments:</span>
                    <span className="font-medium">{issue.comments || 0}</span>
                  </div>
                </div>

                {/* Tags */}
                {issue.tags && issue.tags.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center">
                      <Tag className="w-4 h-4 mr-2" />
                      Tags
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {issue.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-amber-100 text-amber-700 text-xs rounded-full"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Status Timeline */}
            {issue.logs && issue.logs.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-slate-900 mb-3">Status Timeline</h2>
                <div className="space-y-3">
                  {issue.logs.map((log, index) => (
                    <div key={index} className="flex items-start space-x-3">
                      <div className={`w-2 h-2 rounded-full mt-2 ${
                        log.status === 'Resolved' ? 'bg-green-500' :
                        log.status === 'In Progress' ? 'bg-amber-500' :
                        log.status === 'Assigned' ? 'bg-blue-500' : 'bg-slate-400'
                      }`}></div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-900">{log.status}</span>
                          <span className="text-sm text-slate-500">
                            {formatDistanceToNow(new Date(log.at), { addSuffix: true })}
                          </span>
                        </div>
                        {log.note && (
                          <p className="text-sm text-slate-600 mt-1">{log.note}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Comments Section */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-xl font-semibold text-slate-900 mb-6 flex items-center">
            <MessageSquare className="w-5 h-5 mr-2" />
            Comments ({comments.length})
          </h2>

          {/* Add Comment Form */}
          {user ? (
            <form onSubmit={handleComment} className="mb-6">
              <div className="flex space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-sm font-medium">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="input-field resize-none"
                    rows={3}
                    placeholder="Add a comment..."
                  />
                  <div className="flex justify-end mt-3">
                    <button
                      type="submit"
                      disabled={commenting || !newComment.trim()}
                      className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {commenting ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      ) : (
                        <Send className="w-4 h-4 mr-2" />
                      )}
                      Comment
                    </button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <div className="mb-6 p-4 bg-slate-50 rounded-lg text-center">
              <p className="text-slate-600 mb-3">Please login to comment on this issue</p>
              <Link to="/login" className="btn-primary">
                Login
              </Link>
            </div>
          )}

          {/* Comments List */}
          <div className="space-y-6">
            {comments.length > 0 ? (
              comments.map((comment) => (
                <div key={comment.id} className="flex space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-medium text-slate-900">{comment.user_name}</span>
                      <span className="text-sm text-slate-500">
                        {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-slate-700">{comment.text}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No comments yet. Be the first to comment!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default IssueDetails;