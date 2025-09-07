import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import axios from 'axios';
import L from 'leaflet';
import { 
  Camera, 
  MapPin, 
  AlertTriangle, 
  Upload, 
  X, 
  Plus,
  Check,
  Eye,
  EyeOff
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../App';
import 'leaflet/dist/leaflet.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Fix for default markers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Location picker component
const LocationPicker = ({ position, setPosition }) => {
  useMapEvents({
    click: (e) => {
      setPosition([e.latlng.lat, e.latlng.lng]);
    },
  });

  return position ? <Marker position={position} /> : null;
};

const ReportIssue = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Redirect to login if not authenticated
  React.useEffect(() => {
    if (!user) {
      toast.error('Please login to report issues');
      navigate('/login');
    }
  }, [user, navigate]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    priority: 'Medium',
    anonymous: false,
    tags: []
  });
  const [location, setLocation] = useState({
    lat: 28.7041,
    lng: 77.1025,
    address: ''
  });
  const [mapPosition, setMapPosition] = useState([28.7041, 77.1025]);
  const [images, setImages] = useState([]);
  const [currentTag, setCurrentTag] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const categories = [
    'Street Lighting',
    'Sewage',
    'Waste Management', 
    'Roads',
    'Drainage',
    'Public Health',
    'Traffic',
    'Parks & Recreation',
    'Water Supply',
    'Public Transport',
    'Electricity',
    'Other'
  ];

  const priorities = [
    { value: 'Critical', label: 'Critical', color: 'text-red-600' },
    { value: 'High', label: 'High', color: 'text-orange-600' },
    { value: 'Medium', label: 'Medium', color: 'text-yellow-600' },
    { value: 'Low', label: 'Low', color: 'text-green-600' }
  ];

  // Handle location selection
  React.useEffect(() => {
    if (mapPosition) {
      setLocation(prev => ({
        ...prev,
        lat: mapPosition[0],
        lng: mapPosition[1]
      }));
      
      // Reverse geocoding (simplified - in production use proper geocoding service)
      setLocation(prev => ({
        ...prev,
        address: `Location: ${mapPosition[0].toFixed(4)}, ${mapPosition[1].toFixed(4)}`
      }));
    }
  }, [mapPosition]);

  // Image upload handling
  const onDrop = useCallback(async (acceptedFiles) => {
    const uploadPromises = acceptedFiles.map(async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      
      try {
        const response = await axios.post(`${API}/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data.image_url;
      } catch (error) {
        toast.error('Failed to upload image');
        return null;
      }
    });

    const uploadedUrls = await Promise.all(uploadPromises);
    const validUrls = uploadedUrls.filter(url => url !== null);
    setImages(prev => [...prev, ...validUrls]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif']
    },
    maxFiles: 5
  });

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const addTag = () => {
    if (currentTag.trim() && !formData.tags.includes(currentTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, currentTag.trim()]
      }));
      setCurrentTag('');
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.description.trim() || !formData.category) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!location.lat || !location.lng) {
      toast.error('Please select a location on the map');
      return;
    }

    setLoading(true);

    const issueData = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      priority: formData.priority,
      location: location,
      images: images,
      tags: formData.tags,
      anonymous: formData.anonymous
    };

    try {
      const response = await axios.post(`${API}/issues`, issueData);
      toast.success('Issue reported successfully!');
      navigate(`/issue/${response.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to report issue');
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (step === 1 && (!formData.title.trim() || !formData.description.trim() || !formData.category)) {
      toast.error('Please fill in all required fields');
      return;
    }
    setStep(step + 1);
  };

  const prevStep = () => {
    setStep(step - 1);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Report an Issue</h1>
          <p className="text-slate-600">
            Help improve your community by reporting civic issues
          </p>
        </div>

        {/* Progress Bar */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-slate-600">Step {step} of 3</span>
            <span className="text-sm text-slate-500">
              {step === 1 && 'Basic Information'}
              {step === 2 && 'Location & Media'}
              {step === 3 && 'Review & Submit'}
            </span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div 
              className="gradient-accent h-2 rounded-full transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            ></div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Step 1: Basic Information */}
          {step === 1 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 mb-6">
              <h2 className="text-xl font-semibold text-slate-900 mb-6">Basic Information</h2>
              
              <div className="space-y-6">
                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Issue Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    className="input-field"
                    placeholder="Brief description of the issue"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Detailed Description *
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={4}
                    className="input-field"
                    placeholder="Provide detailed information about the issue"
                    required
                  />
                </div>

                {/* Category and Priority */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Category *
                    </label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="input-field"
                      required
                    >
                      <option value="">Select a category</option>
                      {categories.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Priority Level
                    </label>
                    <select
                      name="priority"
                      value={formData.priority}
                      onChange={handleInputChange}
                      className="input-field"
                    >
                      {priorities.map(priority => (
                        <option key={priority.value} value={priority.value}>
                          {priority.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Tags (Optional)
                  </label>
                  <div className="flex space-x-2 mb-2">
                    <input
                      type="text"
                      value={currentTag}
                      onChange={(e) => setCurrentTag(e.target.value)}
                      className="input-field"
                      placeholder="Add a tag"
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    />
                    <button
                      type="button"
                      onClick={addTag}
                      className="btn-secondary flex items-center"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {formData.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 bg-amber-100 text-amber-700 text-sm rounded-full"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="ml-2 text-amber-500 hover:text-amber-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Anonymous Option */}
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="anonymous"
                    name="anonymous"
                    checked={formData.anonymous}
                    onChange={handleInputChange}
                    className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <label htmlFor="anonymous" className="text-sm text-slate-600">
                    Report anonymously
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Location & Media */}
          {step === 2 && (
            <div className="space-y-6">
              {/* Location Selection */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                <h2 className="text-xl font-semibold text-slate-900 mb-6">Location</h2>
                <p className="text-sm text-slate-600 mb-4">
                  Click on the map to select the exact location of the issue
                </p>
                
                <div className="mb-4">
                  <MapContainer
                    center={mapPosition}
                    zoom={13}
                    style={{ height: '400px', width: '100%', borderRadius: '8px' }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <LocationPicker position={mapPosition} setPosition={setMapPosition} />
                  </MapContainer>
                </div>

                <div className="flex items-center text-sm text-slate-600">
                  <MapPin className="w-4 h-4 mr-2" />
                  <span>{location.address || 'Click on the map to select location'}</span>
                </div>
              </div>

              {/* Image Upload */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                <h2 className="text-xl font-semibold text-slate-900 mb-6">Photos (Optional)</h2>
                
                <div
                  {...getRootProps()}
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                    isDragActive
                      ? 'border-amber-400 bg-amber-50'
                      : 'border-slate-300 hover:border-amber-400 hover:bg-slate-50'
                  }`}
                >
                  <input {...getInputProps()} />
                  <Camera className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  {isDragActive ? (
                    <p className="text-slate-600">Drop the images here...</p>
                  ) : (
                    <div>
                      <p className="text-slate-600 mb-2">
                        Drag & drop images here, or click to select
                      </p>
                      <p className="text-sm text-slate-500">
                        Upload up to 5 images (JPEG, PNG, GIF)
                      </p>
                    </div>
                  )}
                </div>

                {/* Image Preview */}
                {images.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-sm font-medium text-slate-700 mb-3">
                      Uploaded Images ({images.length}/5)
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {images.map((image, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={image}
                            alt={`Upload ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Review & Submit */}
          {step === 3 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
              <h2 className="text-xl font-semibold text-slate-900 mb-6">Review & Submit</h2>
              
              <div className="space-y-6">
                {/* Issue Summary */}
                <div className="border border-slate-200 rounded-lg p-4">
                  <h3 className="font-medium text-slate-900 mb-3">{formData.title}</h3>
                  <p className="text-slate-600 mb-4">{formData.description}</p>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-slate-700">Category:</span>
                      <span className="ml-2 text-slate-600">{formData.category}</span>
                    </div>
                    <div>
                      <span className="font-medium text-slate-700">Priority:</span>
                      <span className="ml-2 text-slate-600">{formData.priority}</span>
                    </div>
                  </div>
                  
                  {formData.tags.length > 0 && (
                    <div className="mt-3">
                      <span className="font-medium text-slate-700 text-sm">Tags:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {formData.tags.map((tag, index) => (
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

                {/* Location Summary */}
                <div className="border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center mb-2">
                    <MapPin className="w-4 h-4 text-slate-500 mr-2" />
                    <span className="font-medium text-slate-700">Location</span>
                  </div>
                  <p className="text-sm text-slate-600">{location.address}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Coordinates: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                  </p>
                </div>

                {/* Images Summary */}
                {images.length > 0 && (
                  <div className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center mb-3">
                      <Camera className="w-4 h-4 text-slate-500 mr-2" />
                      <span className="font-medium text-slate-700">
                        Photos ({images.length})
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {images.map((image, index) => (
                        <img
                          key={index}
                          src={image}
                          alt={`Upload ${index + 1}`}
                          className="w-full h-16 object-cover rounded"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Privacy Notice */}
                <div className="bg-slate-50 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    {formData.anonymous ? (
                      <EyeOff className="w-5 h-5 text-slate-500 mt-0.5" />
                    ) : (
                      <Eye className="w-5 h-5 text-slate-500 mt-0.5" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        {formData.anonymous ? 'Anonymous Report' : 'Public Report'}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        {formData.anonymous
                          ? 'Your identity will not be shown with this report'
                          : `This report will be attributed to ${user?.name}`
                        }
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between">
            {step > 1 && (
              <button
                type="button"
                onClick={prevStep}
                className="btn-secondary"
              >
                Previous
              </button>
            )}
            
            <div className="ml-auto">
              {step < 3 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="btn-primary"
                >
                  Next
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  ) : (
                    <Check className="w-5 h-5 mr-2" />
                  )}
                  Submit Report
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportIssue;