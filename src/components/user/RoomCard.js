import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Wifi, Car, Coffee } from 'lucide-react';

const RoomCard = ({ room }) => {
  const amenityIcons = {
    'WiFi': Wifi,
    'Parking': Car,
    'Coffee': Coffee,
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <div className="h-48 bg-gray-300 flex items-center justify-center">
        <p className="text-gray-600">Room Image</p>
      </div>
      
      <div className="p-6">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-semibold text-gray-900">{room.type}</h3>
          <span className="text-2xl font-bold text-primary-600">${room.price}</span>
        </div>
        
        <p className="text-gray-600 mb-4 line-clamp-2">{room.description}</p>
        
        <div className="flex items-center mb-4">
          <Users size={16} className="text-gray-400 mr-2" />
          <span className="text-sm text-gray-600">Max {room.maxOccupancy} guests</span>
        </div>

        {/* Amenities */}
        {room.amenities && room.amenities.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {room.amenities.slice(0, 3).map((amenity, index) => {
              const Icon = amenityIcons[amenity];
              return (
                <span key={index} className="flex items-center bg-gray-100 px-2 py-1 rounded-full text-xs text-gray-600">
                  {Icon && <Icon size={12} className="mr-1" />}
                  {amenity}
                </span>
              );
            })}
            {room.amenities.length > 3 && (
              <span className="bg-gray-100 px-2 py-1 rounded-full text-xs text-gray-600">
                +{room.amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        <div className="flex space-x-2">
          <Link
            to={`/booking?roomId=${room.id}`}
            className="flex-1 bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 transition duration-300 text-center"
          >
            Book Now
          </Link>
          <button className="px-4 py-2 border border-primary-600 text-primary-600 rounded-md hover:bg-primary-50 transition duration-300">
            Details
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoomCard;