import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeft, Calendar, Clock, CheckCircle, XCircle, Loader } from 'lucide-react';

interface Show {
  id: string;
  name: string;
  startTime: string;
  totalSeats: number;
  bookedSeats: number[];
  createdAt: string;
}

interface Booking {
  id: string;
  showId: string;
  seats: number[];
  status: 'PENDING' | 'CONFIRMED' | 'FAILED';
  timestamp: string;
}

interface AppState {
  shows: Show[];
  bookings: Booking[];
  isAdmin: boolean;
}

interface AppContextType extends AppState {
  addShow: (show: Omit<Show, 'id' | 'bookedSeats' | 'createdAt'>) => void;
  bookSeats: (showId: string, seats: number[]) => Promise<void>;
  toggleAdmin: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

const STORAGE_KEYS = {
  SHOWS: 'ticket_booking_shows',
  BOOKINGS: 'ticket_booking_bookings',
};

const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [shows, setShows] = useState<Show[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const savedShows = localStorage.getItem(STORAGE_KEYS.SHOWS);
    const savedBookings = localStorage.getItem(STORAGE_KEYS.BOOKINGS);

    if (savedShows) setShows(JSON.parse(savedShows));
    if (savedBookings) setBookings(JSON.parse(savedBookings));
  }, []);

  useEffect(() => {
    if (shows.length > 0) {
      localStorage.setItem(STORAGE_KEYS.SHOWS, JSON.stringify(shows));
    }
  }, [shows]);

  useEffect(() => {
    if (bookings.length > 0) {
      localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
    }
  }, [bookings]);

  const addShow = (showData: Omit<Show, 'id' | 'bookedSeats' | 'createdAt'>) => {
    const newShow: Show = {
      ...showData,
      id: Date.now().toString(),
      bookedSeats: [],
      createdAt: new Date().toISOString(),
    };
    setShows(prev => [...prev, newShow]);
  };

  const bookSeats = async (showId: string, seats: number[]): Promise<void> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const show = shows.find(s => s.id === showId);
        if (!show) {
          reject(new Error('Show not found'));
          return;
        }

        const hasConflict = seats.some(seat => show.bookedSeats.includes(seat));
        if (hasConflict) {
          const booking: Booking = {
            id: Date.now().toString(),
            showId,
            seats,
            status: 'FAILED',
            timestamp: new Date().toISOString(),
          };
          setBookings(prev => [...prev, booking]);
          reject(new Error('Some seats are already booked'));
          return;
        }

        setShows(prev =>
          prev.map(s =>
            s.id === showId
              ? { ...s, bookedSeats: [...s.bookedSeats, ...seats] }
              : s
          )
        );

        const booking: Booking = {
          id: Date.now().toString(),
          showId,
          seats,
          status: 'CONFIRMED',
          timestamp: new Date().toISOString(),
        };
        setBookings(prev => [...prev, booking]);
        resolve();
      }, 1000);
    });
  };

  const toggleAdmin = () => setIsAdmin(prev => !prev);

  return (
    <AppContext.Provider
      value={{ shows, bookings, isAdmin, addShow, bookSeats, toggleAdmin }}
    >
      {children}
    </AppContext.Provider>
  );
};

const AdminDashboard: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { shows, addShow } = useApp();
  const [formData, setFormData] = useState({
    name: '',
    startTime: '',
    totalSeats: 20,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showSuccess, setShowSuccess] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Movie name is required';
    if (!formData.startTime) newErrors.startTime = 'Start time is required';
    if (formData.totalSeats < 1) {
      newErrors.totalSeats = 'Total seats must be at least 1';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    addShow(formData);
    setFormData({ name: '', startTime: '', totalSeats: 20 });
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={onBack}
          className="mb-4 flex items-center gap-2 text-gray-700 hover:text-gray-900 transition"
        >
          <ChevronLeft size={20} />
          Back to User View
        </button>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>

          <div className="space-y-4 mb-8">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Movie Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Enter movie name"
              />
              {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Time
              </label>
              <input
                type="datetime-local"
                value={formData.startTime}
                onChange={e => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              {errors.startTime && <p className="text-red-500 text-sm mt-1">{errors.startTime}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Total Seats
              </label>
              <input
                type="number"
                value={formData.totalSeats}
                onChange={e => setFormData({ ...formData, totalSeats: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                min="1"
              />
              {errors.totalSeats && <p className="text-red-500 text-sm mt-1">{errors.totalSeats}</p>}
            </div>

            <button
              onClick={handleSubmit}
              className="w-full bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700 transition font-medium"
            >
              Create Show
            </button>
          </div>

          {showSuccess && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
              Successfully created!
            </div>
          )}

          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              All Movie Shows ({shows.length})
            </h2>
            {shows.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No shows created yet</p>
            ) : (
              <div className="space-y-3">
                {shows.map(show => (
                  <div key={show.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-lg text-gray-800">{show.name}</h3>
                        <p className="text-sm text-gray-600">Movie Show</p>
                      </div>
                      <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                        {show.bookedSeats.length}/{show.totalSeats} booked
                      </span>
                    </div>
                    <div className="mt-2 flex gap-4 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <Calendar size={16} />
                        {new Date(show.startTime).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={16} />
                        {new Date(show.startTime).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const ShowsList: React.FC<{ onSelectShow: (showId: string) => void }> = ({ onSelectShow }) => {
  const { shows } = useApp();

  const availableShows = shows.filter(show => show.bookedSeats.length < show.totalSeats);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-800 mb-8 text-center">
          Available Movie Shows
        </h1>

        {availableShows.length === 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <p className="text-gray-500 text-lg">No available shows at the moment</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {availableShows.map(show => (
              <div
                key={show.id}
                onClick={() => onSelectShow(show.id)}
                className="bg-white rounded-lg shadow-lg p-6 cursor-pointer hover:shadow-xl transition transform hover:-translate-y-1"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800">{show.name}</h2>
                    <span className="inline-block mt-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                      Movie
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-purple-600">
                      {show.totalSeats - show.bookedSeats.length}
                    </p>
                    <p className="text-sm text-gray-600">seats left</p>
                  </div>
                </div>

                <div className="flex gap-6 text-gray-700">
                  <div className="flex items-center gap-2">
                    <Calendar size={20} className="text-purple-600" />
                    <span>{new Date(show.startTime).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={20} className="text-purple-600" />
                    <span>{new Date(show.startTime).toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const BookingPage: React.FC<{ showId: string; onBack: () => void }> = ({ showId, onBack }) => {
  const { shows, bookSeats } = useApp();
  const show = shows.find(s => s.id === showId);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!show) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4 flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-gray-700 mb-4">Show not found</p>
          <button onClick={onBack} className="text-purple-600 hover:text-purple-700">
            Go back
          </button>
        </div>
      </div>
    );
  }

  const handleSeatClick = (seatNumber: number) => {
    if (show.bookedSeats.includes(seatNumber)) return;

    setSelectedSeats(prev =>
      prev.includes(seatNumber)
        ? prev.filter(s => s !== seatNumber)
        : [...prev, seatNumber]
    );
  };

  const handleBooking = async () => {
    if (selectedSeats.length === 0) {
      setError('Please select at least one seat');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await bookSeats(showId, selectedSeats);
      setSuccess(true);
      setSelectedSeats([]);
      setTimeout(() => {
        onBack();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setIsLoading(false);
    }
  };

  const rows = Math.ceil(show.totalSeats / 5);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={onBack}
          className="mb-4 flex items-center gap-2 text-gray-700 hover:text-gray-900 transition"
        >
          <ChevronLeft size={20} />
          Back
        </button>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">{show.name}</h1>
          <div className="flex gap-6 text-gray-600">
            <div className="flex items-center gap-2">
              <Calendar size={18} />
              <span>{new Date(show.startTime).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={18} />
              <span>{new Date(show.startTime).toLocaleTimeString()}</span>
            </div>
          </div>
        </div>

        {success ? (
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <CheckCircle size={64} className="text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Booking Confirmed!</h2>
            <p className="text-gray-600">Redirecting...</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Select Your Seats</h2>
              <div className="flex gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                  <span>Available</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-purple-600 rounded"></div>
                  <span>Selected</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-red-400 rounded"></div>
                  <span>Booked</span>
                </div>
              </div>
            </div>

            <div className="mb-6 space-y-2">
              {Array.from({ length: rows }).map((_, rowIndex) => (
                <div key={rowIndex} className="flex gap-2 justify-center">
                  {Array.from({ length: 5 }).map((_, colIndex) => {
                    const seatNumber = rowIndex * 5 + colIndex + 1;
                    if (seatNumber > show.totalSeats) return null;

                    const isBooked = show.bookedSeats.includes(seatNumber);
                    const isSelected = selectedSeats.includes(seatNumber);

                    return (
                      <button
                        key={seatNumber}
                        onClick={() => handleSeatClick(seatNumber)}
                        disabled={isBooked}
                        className={`w-12 h-12 rounded font-medium transition ${
                          isBooked
                            ? 'bg-red-400 cursor-not-allowed text-white'
                            : isSelected
                            ? 'bg-purple-600 text-white transform scale-110'
                            : 'bg-gray-200 hover:bg-gray-300'
                        }`}
                      >
                        {seatNumber}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {error && (
              <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded flex items-center gap-2">
                <XCircle size={20} />
                {error}
              </div>
            )}

            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-600">Selected Seats:</p>
                <p className="text-2xl font-bold text-purple-600">
                  {selectedSeats.length > 0 ? selectedSeats.sort((a, b) => a - b).join(', ') : 'None'}
                </p>
              </div>
              <button
                onClick={handleBooking}
                disabled={isLoading || selectedSeats.length === 0}
                className="bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isLoading && <Loader className="animate-spin" size={20} />}
                {isLoading ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const { isAdmin, toggleAdmin } = useApp();
  const [currentView, setCurrentView] = useState<'list' | 'booking'>('list');
  const [selectedShowId, setSelectedShowId] = useState<string | null>(null);

  const handleSelectShow = (showId: string) => {
    setSelectedShowId(showId);
    setCurrentView('booking');
  };

  const handleBackToList = () => {
    setCurrentView('list');
    setSelectedShowId(null);
  };

  return (
    <>
      <button
        onClick={toggleAdmin}
        className="fixed top-4 right-4 z-50 bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition shadow-lg"
      >
        {isAdmin ? 'Switch to User' : 'Switch to Admin'}
      </button>

      {isAdmin ? (
        <AdminDashboard onBack={toggleAdmin} />
      ) : currentView === 'list' ? (
        <ShowsList onSelectShow={handleSelectShow} />
      ) : (
        selectedShowId && (
          <BookingPage showId={selectedShowId} onBack={handleBackToList} />
        )
      )}
    </>
  );
};

export default function Root() {
  return (
    <AppProvider>
      <App />
    </AppProvider>
  );
}
