import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, Trash2, Home, Calendar, Clock, Tag, X } from 'lucide-react';

interface CleanupZone {
  id: string;
  src: string;
  label: string;
  deadline: string;
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [zones, setZones] = useState<CleanupZone[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState('');
  const [newDeadline, setNewDeadline] = useState('');

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setError(null);
    } catch (err) {
      setError("Camera access denied or not available. Please allow camera access to use this app.");
      console.error(err);
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      // Cleanup: stop camera tracks when component unmounts
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [startCamera]);

  const takeSnapshot = () => {
    if (!videoRef.current) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const context = canvas.getContext('2d');
    if (context) {
      context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      
      setPendingPhoto(dataUrl);
      setNewLabel('');
      
      // Default deadline to 1 hour from now for convenience
      const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
      const offset = oneHourFromNow.getTimezoneOffset() * 60000;
      const localISOTime = (new Date(oneHourFromNow.getTime() - offset)).toISOString().slice(0, 16);
      setNewDeadline(localISOTime);
    }
  };

  const saveZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPhoto) return;
    
    setZones(prev => [{
      id: Date.now().toString(),
      src: pendingPhoto,
      label: newLabel.trim() || `Zone ${prev.length + 1}`,
      deadline: newDeadline
    }, ...prev]);
    
    setPendingPhoto(null);
  };

  const cancelSnapshot = () => {
    setPendingPhoto(null);
  };

  const removeZone = (idToRemove: string) => {
    setZones(zones.filter(zone => zone.id !== idToRemove));
  };

  const formatDeadline = (dateString: string) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 font-sans p-4 sm:p-8 flex flex-col items-center">
      <div className="w-full max-w-xl bg-white shadow-xl rounded-3xl overflow-hidden pt-6 pb-2 px-4 sm:px-8 relative">
        <header className="mb-6 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-neutral-800 flex items-center justify-center gap-2">
            <Home className="w-8 h-8 text-blue-500" />
            Speedy Cleanup Cam
          </h1>
          <p className="text-neutral-500 mt-2 text-sm max-w-md mx-auto">
            Log messy areas, set a deadline, and create your visual to-do list.
          </p>
        </header>

        {error ? (
          <div className="bg-red-50 text-red-700 p-4 rounded-xl text-center border border-red-200">
            <p className="font-medium">{error}</p>
            <button 
              onClick={startCamera}
              className="mt-4 px-4 py-2 bg-red-100 hover:bg-red-200 text-red-800 rounded-lg text-sm font-semibold transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="relative group w-full bg-black rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-video shadow-inner">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
            {/* Camera Frame Overlay */}
            <div className="absolute inset-0 border-4 border-white/20 pointer-events-none rounded-2xl m-2 transition-all group-hover:border-white/40"></div>
            <button 
              onClick={takeSnapshot}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full font-bold text-lg shadow-lg shadow-blue-900/50 transition-all hover:scale-105 active:scale-95"
            >
              <Camera className="w-6 h-6" />
              Log Messy Area
            </button>
          </div>
        )}

        {/* Modal for adding label & deadline */}
        {pendingPhoto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl overflow-hidden w-full max-w-md shadow-2xl animate-in fade-in zoom-in-95 duration-200">
              <div className="relative aspect-video">
                <img src={pendingPhoto} alt="Snapshot Preview" className="w-full h-full object-cover" />
                <button 
                  onClick={cancelSnapshot}
                  className="absolute top-3 right-3 bg-white/90 hover:bg-neutral-200 text-neutral-700 p-2 rounded-full shadow-sm backdrop-blur-sm transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={saveZone} className="p-6">
                <h3 className="text-xl font-bold text-neutral-800 mb-4">Zone Details</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700 mb-1">
                      <Tag className="w-4 h-4" /> Zone Label
                    </label>
                    <input 
                      type="text" 
                      placeholder="e.g. Kitchen Counter" 
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700 mb-1">
                      <Clock className="w-4 h-4" /> Target Completion
                    </label>
                    <input 
                      type="datetime-local" 
                      value={newDeadline}
                      onChange={(e) => setNewDeadline(e.target.value)}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-neutral-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-8">
                  <button 
                    type="button" 
                    onClick={cancelSnapshot}
                    className="flex-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold py-3 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-500/30 transition-all"
                  >
                    Save Zone
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="mt-8 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-neutral-800">
              Your Cleanup List 
            </h3>
            <span className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              {zones.length} {zones.length === 1 ? 'zone' : 'zones'} left
            </span>
          </div>

          {zones.length === 0 ? (
           <div className="bg-neutral-50 border-2 border-dashed border-neutral-200 rounded-2xl p-8 text-center text-neutral-400">
              <Camera className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
              <p>No messy zones logged yet.<br/>Snap a photo to get started!</p>
           </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {zones.map((zone) => (
                <div key={zone.id} className="relative group rounded-xl overflow-hidden shadow-sm border border-neutral-200 bg-white flex flex-col">
                  <div className="relative aspect-video sm:aspect-[4/3] bg-neutral-100">
                    <img src={zone.src} alt={zone.label} className="w-full h-full object-cover" />
                    
                    <button 
                      onClick={() => removeZone(zone.id)}
                      className="absolute top-2 right-2 bg-white/90 hover:bg-red-500 hover:text-white text-neutral-700 p-2 rounded-full shadow-sm backdrop-blur-sm transition-all sm:opacity-0 sm:group-hover:opacity-100"
                      title="Mark as clean"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="p-3 bg-white border-t border-neutral-100">
                    <h4 className="font-bold text-neutral-800 truncate mb-1">{zone.label}</h4>
                    {zone.deadline ? (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-orange-600 bg-orange-50 w-fit px-2 py-1 rounded-md">
                        <Calendar className="w-3 h-3" />
                        {formatDeadline(zone.deadline)}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-500">
                        <Calendar className="w-3 h-3" />
                        No deadline
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
