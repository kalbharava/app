import React from 'react';
import { Link } from 'react-router-dom';
import { 
  MapPin, 
  Calendar, 
  User, 
  MessageSquare, 
  ThumbsUp, 
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const IssueCard = ({ issue, getPriorityClass, getStatusClass }) => {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'Resolved':
        return <CheckCircle className="w-4 h-4" />;
      case 'In Progress':
        return <Clock className="w-4 h-4" />;
      case 'Critical':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  return (
    <Link to={`/issue/${issue.id}`} className="block">
      <div className="issue-card group">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-2">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityClass(issue.priority)}`}>
                {issue.priority}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1 ${getStatusClass(issue.status)}`}>
                {getStatusIcon(issue.status)}
                <span>{issue.status}</span>
              </span>
            </div>
            <h3 className="font-semibold text-slate-900 text-lg leading-tight group-hover:text-amber-600 transition-colors">
              {issue.title}
            </h3>
          </div>
        </div>

        {/* Issue ID */}
        <p className="text-xs text-slate-500 font-mono mb-2">{issue.id}</p>

        {/* Description */}
        <p className="text-slate-600 text-sm mb-4 line-clamp-2">
          {issue.description}
        </p>

        {/* Image Preview */}
        {issue.images && issue.images.length > 0 && (
          <div className="mb-4">
            <img 
              src={issue.images[0]} 
              alt={issue.title}
              className="w-full h-32 object-cover rounded-lg"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
        )}

        {/* Location */}
        <div className="flex items-center text-slate-500 text-sm mb-3">
          <MapPin className="w-4 h-4 mr-1" />
          <span className="truncate">{issue.location.address}</span>
        </div>

        {/* Meta Information */}
        <div className="flex items-center justify-between text-sm text-slate-500 mb-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <ThumbsUp className="w-4 h-4" />
              <span>{issue.votes || 0}</span>
            </div>
            <div className="flex items-center space-x-1">
              <MessageSquare className="w-4 h-4" />
              <span>{issue.comments || 0}</span>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <Calendar className="w-4 h-4" />
            <span>
              {formatDistanceToNow(new Date(issue.reported_date), { addSuffix: true })}
            </span>
          </div>
        </div>

        {/* Reporter */}
        {issue.reporter && (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center">
                <User className="w-3 h-3 text-white" />
              </div>
              <span className="text-sm text-slate-600">
                {issue.reporter.name || 'Anonymous'}
              </span>
            </div>
            {issue.assigned_to && (
              <span className="text-xs text-amber-600 font-medium">
                Assigned to {issue.assigned_to}
              </span>
            )}
          </div>
        )}

        {/* Category Tag */}
        <div className="mt-3 pt-3 border-t border-slate-100">
          <span className="inline-block px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-full">
            {issue.category}
          </span>
          {issue.tags && issue.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {issue.tags.slice(0, 3).map((tag, index) => (
                <span 
                  key={index}
                  className="inline-block px-2 py-1 bg-amber-100 text-amber-700 text-xs rounded-full"
                >
                  #{tag}
                </span>
              ))}
              {issue.tags.length > 3 && (
                <span className="text-xs text-slate-500">
                  +{issue.tags.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* Progress indicator for assigned issues */}
        {issue.estimated_resolution && issue.status !== 'Resolved' && (
          <div className="mt-3 p-2 bg-blue-50 rounded-lg">
            <p className="text-xs text-blue-700 font-medium">
              Estimated Resolution: {issue.estimated_resolution}
            </p>
          </div>
        )}
      </div>
    </Link>
  );
};

export default IssueCard;