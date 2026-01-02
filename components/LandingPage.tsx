import { useState } from "react";
import { Video, ArrowRight, Sparkles } from "lucide-react";

interface LandingPageProps {
  onCreateMeeting: () => void;
  onJoinMeeting: (meetingId: string) => void;
}

export function LandingPage({ onCreateMeeting, onJoinMeeting }: LandingPageProps) {
  const [joinId, setJoinId] = useState("");

  const handleJoinMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinId.trim()) {
      onJoinMeeting(joinId);
    }
  };

  return (
    <div className="min-h-screen mesh-gradient relative overflow-hidden">
      {/* Noise texture overlay */}
      <div className="absolute inset-0 opacity-[0.015]" 
           style={{ 
             backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` 
           }} 
      />

      {/* Decorative gradient orbs */}
      <div className="absolute top-20 left-20 w-96 h-96 bg-[#6366F1] rounded-full blur-[120px] opacity-20 animate-pulse" />
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-[#10B981] rounded-full blur-[120px] opacity-20 animate-pulse" style={{ animationDelay: '1s' }} />

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <div className="text-center mb-16 animate-fade-in">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="relative">
              <Video className="w-12 h-12 text-[#6366F1]" strokeWidth={1.5} />
              <Sparkles className="w-5 h-5 text-[#10B981] absolute -top-1 -right-1" />
            </div>
          </div>
          <h1 className="text-5xl sm:text-7xl font-bold mb-4 bg-gradient-to-r from-white via-white to-gray-400 bg-clip-text text-transparent">
            Connect Instantly
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Experience seamless video meetings with crystal-clear quality and stunning design
          </p>
        </div>

        {/* Action Cards Container */}
        <div className="w-full max-w-md space-y-6">
          {/* Create Meeting Card */}
          <button
            onClick={onCreateMeeting}
            className="w-full glass-strong rounded-3xl p-8 border-2 border-[#6366F1] glow-indigo hover:scale-[1.02] transition-all duration-300 group"
          >
            <div className="flex items-center justify-between">
              <div className="text-left">
                <h3 className="text-2xl font-semibold text-white mb-2">Create Meeting</h3>
                <p className="text-gray-400">Start an instant video call</p>
              </div>
              <div className="bg-gradient-to-br from-[#6366F1] to-[#4F46E5] p-4 rounded-2xl group-hover:scale-110 transition-transform duration-300">
                <Video className="w-6 h-6 text-white" />
              </div>
            </div>
          </button>

          {/* Join Meeting Card */}
          <div className="glass rounded-3xl p-8">
            <form onSubmit={handleJoinMeeting}>
              <h3 className="text-2xl font-semibold text-white mb-6">Join Meeting</h3>
              <div className="space-y-4">
                <div className="relative">
                  <input
                    type="text"
                    value={joinId}
                    onChange={(e) => setJoinId(e.target.value)}
                    placeholder="Enter meeting ID"
                    className="w-full bg-[#1E293B] border-2 border-transparent rounded-2xl px-6 py-4 text-white placeholder-gray-500 outline-none focus:border-[#10B981] focus:glow-emerald transition-all duration-300"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!joinId.trim()}
                  className="w-full bg-gradient-to-r from-[#10B981] to-[#059669] hover:from-[#059669] hover:to-[#047857] disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white rounded-2xl px-6 py-4 flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.02]"
                >
                  Join Now
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-16 text-center text-gray-500">
          <p>Powered by WebRTC • End-to-end encrypted</p>
        </div>
      </div>
    </div>
  );
}
