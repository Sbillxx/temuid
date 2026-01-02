import { useState } from "react";
import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  MonitorUp, 
  PhoneOff, 
  Copy, 
  Users, 
  MessageSquare,
  X,
  Check,
  SwitchCamera
} from "lucide-react";

interface RoomPageProps {
  meetingId: string;
  onLeave: () => void;
}

interface Participant {
  id: string;
  name: string;
  isMuted: boolean;
  isVideoOff: boolean;
}

export function RoomPage({ meetingId, onLeave }: RoomPageProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [copied, setCopied] = useState(false);

  // Mock participants
  const [participants] = useState<Participant[]>([
    { id: "1", name: "You", isMuted: false, isVideoOff: false },
    { id: "2", name: "Sarah Chen", isMuted: false, isVideoOff: false },
    { id: "3", name: "Marcus Rodriguez", isMuted: true, isVideoOff: false },
    { id: "4", name: "Emily Watson", isMuted: false, isVideoOff: false },
  ]);

  const handleCopyMeetingId = () => {
    navigator.clipboard.writeText(meetingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#0F172A] relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A]" />
      
      {/* Top Bar */}
      <div className="relative z-20 p-4 sm:p-6">
        <div className="glass rounded-2xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-gray-400">Meeting ID:</span>
              <span className="text-white font-mono">{meetingId}</span>
              <button
                onClick={handleCopyMeetingId}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors duration-200"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#10B981]" />
                ) : (
                  <Copy className="w-4 h-4 text-gray-400 hover:text-white" />
                )}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-gray-400">
              <Users className="w-5 h-5" />
              <span>{participants.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Video Grid */}
      <div className="relative z-10 px-4 sm:px-6 pb-32">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-7xl mx-auto">
          {participants.map((participant, index) => (
            <div
              key={participant.id}
              className="relative aspect-video rounded-3xl overflow-hidden glass group hover:scale-[1.02] transition-all duration-300"
            >
              {/* Mock video background with gradient */}
              <div 
                className={`absolute inset-0 ${
                  index === 0 ? 'bg-gradient-to-br from-[#6366F1] to-[#4F46E5]' :
                  index === 1 ? 'bg-gradient-to-br from-[#10B981] to-[#059669]' :
                  index === 2 ? 'bg-gradient-to-br from-[#F59E0B] to-[#D97706]' :
                  'bg-gradient-to-br from-[#EC4899] to-[#DB2777]'
                }`}
              >
                {/* Simulated video effect */}
                <div className="absolute inset-0 opacity-20" 
                     style={{ 
                       backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.5' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` 
                     }} 
                />
              </div>

              {/* Participant info overlay */}
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                <div className="glass-strong px-4 py-2 rounded-xl flex items-center gap-2">
                  <span className="text-white">{participant.name}</span>
                  {participant.isMuted && (
                    <div className="bg-red-500/90 p-1.5 rounded-lg">
                      <MicOff className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
              </div>

              {/* Video off overlay */}
              {participant.isVideoOff && (
                <div className="absolute inset-0 bg-[#1E293B] flex items-center justify-center">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#6366F1] to-[#4F46E5] flex items-center justify-center">
                    <span className="text-2xl text-white font-semibold">
                      {participant.name.charAt(0)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Floating Bottom Navigation Bar */}
      <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 w-[95%] sm:w-auto max-w-full">
        <div className="glass-strong rounded-2xl sm:rounded-3xl px-3 sm:px-6 py-3 sm:py-4 shadow-2xl overflow-x-auto">
          <div className="flex items-center gap-2 sm:gap-3 justify-center min-w-max">
            {/* Mute Button */}
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl transition-all duration-300 touch-manipulation ${
                isMuted 
                  ? 'bg-red-500 hover:bg-red-600 text-white' 
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? <MicOff className="w-5 h-5 sm:w-6 sm:h-6" /> : <Mic className="w-5 h-5 sm:w-6 sm:h-6" />}
            </button>

            {/* Video Button */}
            <button
              onClick={() => setIsVideoOff(!isVideoOff)}
              className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl transition-all duration-300 touch-manipulation ${
                isVideoOff 
                  ? 'bg-red-500 hover:bg-red-600 text-white' 
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              aria-label={isVideoOff ? "Turn on camera" : "Turn off camera"}
            >
              {isVideoOff ? <VideoOff className="w-5 h-5 sm:w-6 sm:h-6" /> : <Video className="w-5 h-5 sm:w-6 sm:h-6" />}
            </button>

            {/* Flip Camera Button */}
            <button
              className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-all duration-300 touch-manipulation"
              aria-label="Flip camera"
            >
              <SwitchCamera className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Screen Share Button */}
            <button
              onClick={() => setIsScreenSharing(!isScreenSharing)}
              className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl transition-all duration-300 touch-manipulation ${
                isScreenSharing 
                  ? 'bg-[#10B981] hover:bg-[#059669] text-white glow-emerald' 
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              aria-label={isScreenSharing ? "Stop sharing" : "Share screen"}
            >
              <MonitorUp className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Divider */}
            <div className="w-px h-8 sm:h-10 bg-white/20 mx-0.5 sm:mx-1" />

            {/* Chat Button */}
            <button
              onClick={() => setShowChat(!showChat)}
              className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-all duration-300 relative touch-manipulation"
              aria-label="Toggle chat"
            >
              <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="absolute -top-0.5 sm:-top-1 -right-0.5 sm:-right-1 w-4 h-4 sm:w-5 sm:h-5 bg-[#10B981] rounded-full flex items-center justify-center text-[10px] sm:text-xs">
                3
              </span>
            </button>

            {/* Participants Button */}
            <button
              onClick={() => setShowParticipants(!showParticipants)}
              className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-all duration-300 touch-manipulation"
              aria-label="Toggle participants"
            >
              <Users className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Divider */}
            <div className="w-px h-8 sm:h-10 bg-white/20 mx-0.5 sm:mx-1" />

            {/* Leave Button */}
            <button
              onClick={onLeave}
              className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-red-500 hover:bg-red-600 text-white transition-all duration-300 touch-manipulation"
              aria-label="Leave meeting"
            >
              <PhoneOff className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Chat Sidebar */}
      {showChat && (
        <div className="fixed right-0 top-0 bottom-0 w-80 sm:w-96 z-40 p-4 sm:p-6 animate-slide-in-right">
          <div className="glass-strong rounded-3xl h-full flex flex-col p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl text-white">Chat</h3>
              <button
                onClick={() => setShowChat(false)}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-4 mb-4">
              {/* Mock chat messages */}
              <div className="space-y-3">
                <div className="bg-white/5 rounded-2xl p-4">
                  <div className="text-sm text-[#10B981] mb-1">Sarah Chen</div>
                  <div className="text-gray-300">Hey everyone! Great to see you all.</div>
                </div>
                <div className="bg-white/5 rounded-2xl p-4">
                  <div className="text-sm text-[#F59E0B] mb-1">Marcus Rodriguez</div>
                  <div className="text-gray-300">Can everyone see my screen?</div>
                </div>
                <div className="bg-white/5 rounded-2xl p-4">
                  <div className="text-sm text-[#EC4899] mb-1">Emily Watson</div>
                  <div className="text-gray-300">Yes, looks perfect! 👍</div>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Type a message..."
                className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-[#6366F1] transition-colors"
              />
              <button className="bg-gradient-to-r from-[#6366F1] to-[#4F46E5] px-6 py-3 rounded-2xl text-white hover:scale-105 transition-transform">
                Send
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Participants Sidebar */}
      {showParticipants && (
        <div className="fixed right-0 top-0 bottom-0 w-80 sm:w-96 z-40 p-4 sm:p-6 animate-slide-in-right">
          <div className="glass-strong rounded-3xl h-full flex flex-col p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl text-white">Participants ({participants.length})</h3>
              <button
                onClick={() => setShowParticipants(false)}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-2">
              {participants.map((participant, index) => (
                <div key={participant.id} className="bg-white/5 rounded-2xl p-4 flex items-center gap-3">
                  <div 
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      index === 0 ? 'bg-gradient-to-br from-[#6366F1] to-[#4F46E5]' :
                      index === 1 ? 'bg-gradient-to-br from-[#10B981] to-[#059669]' :
                      index === 2 ? 'bg-gradient-to-br from-[#F59E0B] to-[#D97706]' :
                      'bg-gradient-to-br from-[#EC4899] to-[#DB2777]'
                    }`}
                  >
                    <span className="text-white font-medium">{participant.name.charAt(0)}</span>
                  </div>
                  <div className="flex-1">
                    <div className="text-white">{participant.name}</div>
                  </div>
                  <div className="flex gap-2">
                    {participant.isMuted && (
                      <div className="bg-red-500/20 p-2 rounded-lg">
                        <MicOff className="w-4 h-4 text-red-400" />
                      </div>
                    )}
                    {!participant.isMuted && (
                      <div className="bg-[#10B981]/20 p-2 rounded-lg">
                        <Mic className="w-4 h-4 text-[#10B981]" />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}