// components/admin/RoomManagement.js - Fixed Complete Room Management
import React, { useState, useEffect } from 'react';
import { roomAPI, handleAPIError, handleAPISuccess } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { useForm } from 'react-hook-form';
import { 
  Search, Plus, Edit, Trash2, Bed, X, Upload, Eye, 
  DollarSign, Users, CheckCircle, XCircle, Star,
  Wifi, Car, Coffee, Tv, AirVent, Bath, Phone
} from 'lucide-react';

const RoomManagement = () => {
  const [rooms, setRooms] = useState([]);
  const [filteredRooms, setFilteredRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [operationLoading, setOperationLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [priceFilter, setPriceFilter] = useState({ min: '', max: '' });
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [selectedRoom, setSelectedRoom] = useState(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm();
  const watchAvailable = watch('available');

  useEffect(() => {
    fetchRooms();
  }, []);

  useEffect(() => {
    filterRooms();
  }, [rooms, searchTerm, typeFilter, priceFilter, statusFilter]);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const response = await roomAPI.getAllRooms();
      setRooms(response.data);
      setFilteredRooms(response.data);
    } catch (error) {
      handleAPIError(error, 'Failed to fetch rooms');
    } finally {
      setLoading(false);
    }
  };

  const filterRooms = () => {
    let filtered = [...rooms];

    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(room =>
        room.roomNumber?.toLowerCase().includes(searchLower) ||
        room.type?.toLowerCase().includes(searchLower) ||
        room.description?.toLowerCase().includes(searchLower)
      );
    }

    // Type filter
    if (typeFilter) {
      filtered = filtered.filter(room => room.type === typeFilter);
    }

    // Price filter
    if (priceFilter.min) {
      filtered = filtered.filter(room => room.price >= parseFloat(priceFilter.min));
    }
    if (priceFilter.max) {
      filtered = filtered.filter(room => room.price <= parseFloat(priceFilter.max));
    }

    // Status filter
    if (statusFilter !== '') {
      filtered = filtered.filter(room => 
        statusFilter === 'available' ? room.available : !room.available
      );
    }

    setFilteredRooms(filtered);
  };

  const handleOpenModal = (room = null) => {
    setEditingRoom(room);
    if (room) {
      setValue('roomNumber', room.roomNumber || '');
      setValue('type', room.type || '');
      setValue('price', room.price || '');
      setValue('description', room.description || '');
      setValue('maxOccupancy', room.maxOccupancy || 1);
      setValue('available', room.available);
      setValue('amenities', room.amenities?.join(', ') || '');
    } else {
      reset({
        roomNumber: '',
        type: '',
        price: '',
        description: '',
        maxOccupancy: 1,
        available: true,
        amenities: ''
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingRoom(null);
    reset();
  };

  const handleViewRoom = (room) => {
    setSelectedRoom(room);
    setShowViewModal(true);
  };

  const onSubmit = async (data) => {
    try {
      setOperationLoading(true);
      
      const roomData = {
        roomNumber: data.roomNumber,
        type: data.type,
        price: parseFloat(data.price),
        description: data.description || '',
        maxOccupancy: parseInt(data.maxOccupancy),
        available: Boolean(data.available),
        amenities: data.amenities 
          ? data.amenities.split(',').map(a => a.trim()).filter(a => a)
          : [],
        imageUrls: [] // Will be handled by separate image upload
      };

      if (editingRoom) {
        await roomAPI.updateRoom(editingRoom.id, roomData);
        handleAPISuccess('Room updated successfully');
      } else {
        await roomAPI.createRoom(roomData);
        handleAPISuccess('Room created successfully');
      }

      fetchRooms();
      handleCloseModal();
    } catch (error) {
      handleAPIError(error, editingRoom ? 'Failed to update room' : 'Failed to create room');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleDeleteRoom = async (roomId, roomNumber) => {
    const confirmMessage = `Are you sure you want to delete Room ${roomNumber}? This action cannot be undone.`;
    
    if (window.confirm(confirmMessage)) {
      try {
        setOperationLoading(true);
        await roomAPI.deleteRoom(roomId);
        handleAPISuccess('Room deleted successfully');
        fetchRooms();
      } catch (error) {
        handleAPIError(error, 'Failed to delete room');
      } finally {
        setOperationLoading(false);
      }
    }
  };

  const handleToggleAvailability = async (roomId, currentStatus) => {
    try {
      setOperationLoading(true);
      const newStatus = !currentStatus;
      await roomAPI.updateRoom(roomId, { available: newStatus });
      handleAPISuccess(`Room ${newStatus ? 'made available' : 'made unavailable'} successfully`);
      fetchRooms();
    } catch (error) {
      handleAPIError(error, 'Failed to update room availability');
    } finally {
      setOperationLoading(false);
    }
  };

  const handleImageUpload = async (roomId, file) => {
    try {
      setOperationLoading(true);
      await roomAPI.uploadRoomImage(roomId, file);
      handleAPISuccess('Room image uploaded successfully');
      fetchRooms();
    } catch (error) {
      handleAPIError(error, 'Failed to upload room image');
    } finally {
      setOperationLoading(false);
    }
  };

  const getRoomStats = () => {
    return {
      total: rooms.length,
      available: rooms.filter(r => r.available).length,
      unavailable: rooms.filter(r => !r.available).length,
      byType: rooms.reduce((acc, room) => {
        acc[room.type] = (acc[room.type] || 0) + 1;
        return acc;
      }, {}),
      avgPrice: rooms.length > 0 
        ? (rooms.reduce((sum, room) => sum + room.price, 0) / rooms.length).toFixed(2)
        : 0
    };
  };

  const getAmenityIcon = (amenity) => {
    const amenityIcons = {
      'WIFI': Wifi,
      'PARKING': Car,
      'COFFEE': Coffee,
      'TV': Tv,
      'AC': AirVent,
      'BATHROOM': Bath,
      'PHONE': Phone,
      'ROOM_SERVICE': Star,
    };
    return amenityIcons[amenity.toUpperCase()] || Star;
  };

  const roomTypes = [...new Set(rooms.map(room => room.type))];
  const stats = getRoomStats();

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Room Management</h2>
          <p className="text-gray-600">Manage hotel rooms, rates, and availability</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          disabled={operationLoading}
          className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 flex items-center disabled:opacity-50"
        >
          <Plus size={16} className="mr-2" />
          Add Room
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-gray-600">Total Rooms</h3>
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-green-600">Available</h3>
          <p className="text-2xl font-bold text-green-900">{stats.available}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-red-600">Unavailable</h3>
          <p className="text-2xl font-bold text-red-900">{stats.unavailable}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-purple-600">Avg. Price</h3>
          <p className="text-2xl font-bold text-purple-900">${stats.avgPrice}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search rooms..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All Types</option>
            {roomTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Min Price"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            value={priceFilter.min}
            onChange={(e) => setPriceFilter({ ...priceFilter, min: e.target.value })}
          />

          <input
            type="number"
            placeholder="Max Price"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            value={priceFilter.max}
            onChange={(e) => setPriceFilter({ ...priceFilter, max: e.target.value })}
          />

          <select
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </div>
        <div className="mt-4">
          <p className="text-sm text-gray-600">
            Showing {filteredRooms.length} of {rooms.length} rooms
          </p>
        </div>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredRooms.map((room) => (
          <div key={room.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
            <div className="h-48 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative">
              <Bed className="text-gray-400" size={48} />
              {room.imageUrls && room.imageUrls.length > 0 && (
                <img 
                  src={room.imageUrls[0]} 
                  alt={`Room ${room.roomNumber}`}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute top-2 right-2">
                <button
                  onClick={() => handleToggleAvailability(room.id, room.available)}
                  disabled={operationLoading}
                  className={`px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                    room.available 
                      ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                      : 'bg-red-100 text-red-800 hover:bg-red-200'
                  } disabled:opacity-50`}
                >
                  {room.available ? (
                    <>
                      <CheckCircle size={12} className="inline mr-1" />
                      Available
                    </>
                  ) : (
                    <>
                      <XCircle size={12} className="inline mr-1" />
                      Unavailable
                    </>
                  )}
                </button>
              </div>
            </div>
            
            <div className="p-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Room {room.roomNumber}
                  </h3>
                  <p className="text-sm text-gray-600">{room.type}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-primary-600">${room.price}</p>
                  <p className="text-xs text-gray-500">per night</p>
                </div>
              </div>
              
              <p className="text-sm text-gray-500 mb-3 line-clamp-2 h-10">
                {room.description || 'No description available'}
              </p>
              
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center text-sm text-gray-600">
                  <Users size={14} className="mr-1" />
                  Max {room.maxOccupancy} guests
                </div>
                <div className="text-sm text-gray-500">
                  ID: {room.id}
                </div>
              </div>

              {/* Amenities */}
              {room.amenities && room.amenities.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {room.amenities.slice(0, 4).map((amenity, index) => {
                    const IconComponent = getAmenityIcon(amenity);
                    return (
                      <span
                        key={index}
                        className="flex items-center bg-gray-100 px-2 py-1 rounded-full text-xs text-gray-600"
                        title={amenity}
                      >
                        <IconComponent size={12} className="mr-1" />
                        {amenity.length > 8 ? amenity.substring(0, 8) + '...' : amenity}
                      </span>
                    );
                  })}
                  {room.amenities.length > 4 && (
                    <span className="bg-gray-100 px-2 py-1 rounded-full text-xs text-gray-600">
                      +{room.amenities.length - 4}
                    </span>
                  )}
                </div>
              )}

              <div className="flex space-x-2">
                <button
                  onClick={() => handleViewRoom(room)}
                  className="flex-1 bg-blue-50 text-blue-700 py-2 px-3 rounded-md hover:bg-blue-100 flex items-center justify-center text-sm"
                >
                  <Eye size={14} className="mr-1" />
                  View
                </button>
                <button
                  onClick={() => handleOpenModal(room)}
                  disabled={operationLoading}
                  className="flex-1 bg-indigo-50 text-indigo-700 py-2 px-3 rounded-md hover:bg-indigo-100 flex items-center justify-center text-sm disabled:opacity-50"
                >
                  <Edit size={14} className="mr-1" />
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteRoom(room.id, room.roomNumber)}
                  disabled={operationLoading}
                  className="flex-1 bg-red-50 text-red-700 py-2 px-3 rounded-md hover:bg-red-100 flex items-center justify-center text-sm disabled:opacity-50"
                >
                  <Trash2 size={14} className="mr-1" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredRooms.length === 0 && (
        <div className="text-center py-12">
          <Bed className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No rooms found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm || typeFilter || priceFilter.min || priceFilter.max || statusFilter 
              ? 'No rooms match your search criteria.' 
              : 'No rooms have been created yet.'}
          </p>
          {!searchTerm && !typeFilter && !priceFilter.min && !priceFilter.max && !statusFilter && (
            <button
              onClick={() => handleOpenModal()}
              className="mt-4 bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
            >
              Add First Room
            </button>
          )}
        </div>
      )}

      {/* Add/Edit Room Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-10 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
              </h3>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Room Number *
                  </label>
                  <input
                    {...register('roomNumber', { required: 'Room number is required' })}
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    placeholder="e.g., 101, A-15"
                  />
                  {errors.roomNumber && (
                    <p className="mt-1 text-sm text-red-600">{errors.roomNumber.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Room Type *
                  </label>
                  <select
                    {...register('type', { required: 'Room type is required' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="">Select Type</option>
                    <option value="Single">Single</option>
                    <option value="Double">Double</option>
                    <option value="Twin">Twin</option>
                    <option value="Suite">Suite</option>
                    <option value="Deluxe">Deluxe</option>
                    <option value="Family">Family</option>
                    <option value="Executive">Executive</option>
                    <option value="Presidential">Presidential</option>
                  </select>
                  {errors.type && (
                    <p className="mt-1 text-sm text-red-600">{errors.type.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price per Night ($) *
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-3 text-gray-400" size={16} />
                    <input
                      {...register('price', { 
                        required: 'Price is required',
                        min: { value: 0, message: 'Price must be positive' },
                        valueAsNumber: true
                      })}
                      type="number"
                      step="0.01"
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                      placeholder="0.00"
                    />
                  </div>
                  {errors.price && (
                    <p className="mt-1 text-sm text-red-600">{errors.price.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Occupancy *
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3 top-3 text-gray-400" size={16} />
                    <input
                      {...register('maxOccupancy', { 
                        required: 'Max occupancy is required',
                        min: { value: 1, message: 'Must be at least 1' },
                        valueAsNumber: true
                      })}
                      type="number"
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                      placeholder="1"
                    />
                  </div>
                  {errors.maxOccupancy && (
                    <p className="mt-1 text-sm text-red-600">{errors.maxOccupancy.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  {...register('description')}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Describe the room features, view, etc..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Amenities
                </label>
                <input
                  {...register('amenities')}
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  placeholder="WiFi, TV, AC, Minibar (comma separated)"
                />
                <p className="mt-1 text-xs text-gray-500">Enter amenities separated by commas</p>
              </div>

              <div className="flex items-center space-x-3">
                <input
                  {...register('available')}
                  type="checkbox"
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label className="text-sm text-gray-700">
                  Room is available for booking
                </label>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={operationLoading}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center"
                >
                  {operationLoading ? <LoadingSpinner size="small" /> : (editingRoom ? 'Update Room' : 'Create Room')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Room Details Modal */}
      {showViewModal && selectedRoom && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-10 mx-auto p-5 border w-full max-w-3xl shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">
                Room {selectedRoom.roomNumber} Details
              </h3>
              <button
                onClick={() => setShowViewModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Room Image */}
              <div className="space-y-4">
                <div className="h-64 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
                  {selectedRoom.imageUrls && selectedRoom.imageUrls.length > 0 ? (
                    <img 
                      src={selectedRoom.imageUrls[0]} 
                      alt={`Room ${selectedRoom.roomNumber}`}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <div className="text-center">
                      <Bed className="mx-auto text-gray-400 mb-2" size={48} />
                      <p className="text-gray-500">No image available</p>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center justify-center">
                  <label className="cursor-pointer bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 flex items-center">
                    <Upload size={16} className="mr-2" />
                    Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files[0]) {
                          handleImageUpload(selectedRoom.id, e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Room Details */}
              <div className="space-y-6">
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-3">Basic Information</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Room Number:</span>
                      <span className="font-medium">{selectedRoom.roomNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Type:</span>
                      <span className="font-medium">{selectedRoom.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Price per night:</span>
                      <span className="font-medium text-primary-600">${selectedRoom.price}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Max Occupancy:</span>
                      <span className="font-medium">{selectedRoom.maxOccupancy} guests</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status:</span>
                      <span className={`font-medium ${selectedRoom.available ? 'text-green-600' : 'text-red-600'}`}>
                        {selectedRoom.available ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedRoom.description && (
                  <div>
                    <h4 className="text-lg font-semibold text-gray-900 mb-3">Description</h4>
                    <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">
                      {selectedRoom.description}
                    </p>
                  </div>
                )}

                {selectedRoom.amenities && selectedRoom.amenities.length > 0 && (
                  <div>
                    <h4 className="text-lg font-semibold text-gray-900 mb-3">Amenities</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedRoom.amenities.map((amenity, index) => {
                        const IconComponent = getAmenityIcon(amenity);
                        return (
                          <div key={index} className="flex items-center bg-gray-50 p-2 rounded-lg">
                            <IconComponent size={16} className="mr-2 text-primary-600" />
                            <span className="text-sm text-gray-700">{amenity}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex space-x-3 pt-6 mt-6 border-t">
              <button
                onClick={() => {
                  setShowViewModal(false);
                  handleOpenModal(selectedRoom);
                }}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
              >
                Edit Room
              </button>
              <button
                onClick={() => setShowViewModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomManagement;