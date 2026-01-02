"use client";

import { useEffect, useState, use, useRef } from "react";
import {
  LiveKitRoom,
  useTracks,
  ParticipantTile,
  TrackReferenceOrPlaceholder,
  useRoomContext,
  useConnectionState,
  useLocalParticipant,
  useRemoteParticipants,
  Chat,
  RoomAudioRenderer,
  useMediaDevices,
  useChat,
  ChatEntry
} from "@livekit/components-react";
import {
  Track,
  Participant,
  DataPacket_Kind,
  ChatMessage
} from "livekit-client";
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  PhoneOff,
  Copy,
  Users,
  MessageSquare,
  X,
  Check,
  SwitchCamera,
  MonitorUp,
  MoreVertical,
  ShieldCheck,
  ChevronUp,
  ChevronDown,
  Settings,
  Hand,
  Smile,
  Sparkles,
  Bot,
  Send,
  Loader2
} from "lucide-react";
import "@livekit/components-styles";

export default function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: roomId } = use(params);
  const [token, setToken] = useState("");
  const [username] = useState(`user-${Math.floor(Math.random() * 1000)}`);

  useEffect(() => {
    (async () => {
      try {
        console.log("Fetching token for room:", roomId);
        const resp = await fetch(`/api/livekit/token?room=${roomId}&username=${username}`);
        if (!resp.ok) {
          const err = await resp.json();
          throw new Error(err.error || "Failed to fetch token");
        }
        const data = await resp.json();
        console.log("Token received, connecting...");
        setToken(data.token);
      } catch (e) {
        console.error("Token fetch error:", e);
      }
    })();
  }, [roomId, username]);

  if (token === "") {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center dark">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#6366F1] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white font-medium">Connecting to LiveKit SFU...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dark h-screen overflow-hidden bg-[#0F172A]">
      <LiveKitRoom
        video={true}
        audio={true}
        token={token}
        serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
        connectOptions={{ autoSubscribe: true }}
        onDisconnected={() => {
          console.log("Disconnected from LiveKit");
          setToken("");
        }}
        onError={(e) => console.error("LiveKit Room Error:", e)}
        data-lk-theme="default"
        className="h-full border-none"
      >
        <CustomMeetingUI roomId={roomId} />
      </LiveKitRoom>
    </div>
  );
}

function CustomMeetingUI({ roomId }: { roomId: string }) {
  const room = useRoomContext();
  const connectionState = useConnectionState();
  const [showChat, setShowChat] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [copied, setCopied] = useState(false);
  const [debugInfo, setDebugInfo] = useState(false);
  const [showAi, setShowAi] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState("");

  // Reactions state
  const [activeReactions, setActiveReactions] = useState<{ sid: string, emoji: string, id: number }[]>([]);

  // Chat tracking
  const { chatMessages } = useChat();
  const [unreadCount, setUnreadCount] = useState(0);
  const lastViewedMessageCount = useRef(0);

  useEffect(() => {
    if (showChat) {
      setUnreadCount(0);
      lastViewedMessageCount.current = chatMessages.length;
    } else {
      const newMessages = chatMessages.length - lastViewedMessageCount.current;
      if (newMessages > 0) {
        setUnreadCount(newMessages);
      }
    }
  }, [chatMessages.length, showChat]);

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ]
  );

  useEffect(() => {
    // Listen for emoji reactions (Data Channel)
    const handleDataReceived = (payload: Uint8Array, participant?: Participant) => {
      const decoder = new TextDecoder();
      const message = decoder.decode(payload);
      console.log("📡 [Data Received]", { from: participant?.identity, message });

      try {
        const data = JSON.parse(message);
        if (data.type === 'reaction' && participant) {
          const reactionId = Date.now();
          setActiveReactions(prev => [...prev, { sid: participant.sid, emoji: data.emoji, id: reactionId }]);

          // Auto remove after 3s
          setTimeout(() => {
            setActiveReactions(prev => prev.filter(r => r.id !== reactionId));
          }, 3000);
        }
      } catch (e) {
        // Not a JSON or not a reaction
      }
    };

    room.on('dataReceived', handleDataReceived);
    return () => {
      room.off('dataReceived', handleDataReceived);
    };
  }, [room]);

  const { localParticipant } = useLocalParticipant();
  const remoteParticipants = useRemoteParticipants();

  // Screen Share detection for Presenter Mode
  const screenShareTrack = tracks.find(t => t.source === Track.Source.ScreenShare);
  const presenterCameraTrack = screenShareTrack
    ? tracks.find(t => t.participant.identity === screenShareTrack.participant.identity && t.source === Track.Source.Camera)
    : null;

  const otherTracks = tracks.filter(t => {
    if (screenShareTrack) {
      if (t === screenShareTrack) return false;
      if (t === presenterCameraTrack) return false;
    }
    return true;
  });

  const handleCopyMeetingId = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAskAi = async (type: "summary" | "chat", customPrompt?: string) => {
    setAiLoading(true);
    setShowAi(true);
    try {
      // Map LiveKit chat messages to simple format
      const history = chatMessages.map(m => ({
        sender: m.from?.identity || "Unknown",
        message: m.message
      }));

      const prompt = type === "summary"
        ? "Ringkaskan percakapan di atas menjadi poin-poin penting."
        : (customPrompt || "Apa yang bisa kamu bantu?");

      const resp = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, history, type })
      });

      const data = await resp.json();
      if (data.error) throw new Error(data.error);
      setAiResponse(data.message);
    } catch (e: any) {
      setAiResponse(`⚠️ Error: ${e.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="relative h-full w-full flex flex-col items-stretch overflow-hidden">
      {/* Remote Audio Playback (No UI) */}
      <RoomAudioRenderer />

      {/* Background mesh animate */}
      <div className="absolute inset-0 mesh-gradient opacity-30 pointer-events-none" />

      {/* Top Bar */}
      <div className="relative z-20 p-4 sm:p-6 flex-shrink-0">
        <div className="glass rounded-2xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-gray-400">Meeting ID:</span>
              <span className="text-white font-mono">{roomId}</span>
              <button
                onClick={handleCopyMeetingId}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors duration-200"
              >
                {copied ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4 text-gray-400 hover:text-white" />}
              </button>
            </div>
            {/* Connection Status Debug */}
            <div className="flex items-center gap-2 ml-4">
              <div className={`w-2 h-2 rounded-full ${connectionState === 'connected' ? 'bg-green-500' : 'bg-yellow-500 animate-pulse'}`} />
              <span className="text-[10px] text-gray-500 uppercase tracking-widest">{connectionState}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setDebugInfo(!debugInfo)}
              className="text-[10px] text-gray-500 hover:text-white underline decoration-dotted"
            >
              Env Info
            </button>
            <div className="flex items-center gap-2 text-gray-400">
              <Users className="w-5 h-5" />
              <span>{remoteParticipants.length + 1}</span>
            </div>
          </div>
        </div>
        {debugInfo && (
          <div className="mt-2 p-2 glass rounded-lg text-[10px] font-mono text-gray-400 truncate">
            URL: {process.env.NEXT_PUBLIC_LIVEKIT_URL || "NOT_SET"} | PK: {process.env.LIVEKIT_API_KEY?.substring(0, 5)}...
          </div>
        )}
      </div>

      {/* Main Content (Grid + Sidebars) */}
      <div className="flex-grow relative flex min-h-0 overflow-hidden px-4 sm:px-6 pb-32">
        <div className="flex-grow relative flex flex-col lg:flex-row gap-6 overflow-hidden">

          {/* Main Area: Screen Share (Presenter Mode) or Grid */}
          <div className="flex-grow relative overflow-hidden">
            {screenShareTrack ? (
              <div className="h-full w-full relative group">
                {/* The Shared Screen */}
                <div className="h-full w-full rounded-3xl overflow-hidden glass border border-white/10 shadow-2xl">
                  <ParticipantTile trackRef={screenShareTrack} className="h-full w-full object-contain bg-black/60" />
                </div>

                {/* PiP Overlay: Presenter Camera */}
                {presenterCameraTrack && (
                  <div className="absolute bottom-6 right-6 w-48 sm:w-72 aspect-video rounded-2xl overflow-hidden border-2 border-white/20 shadow-[-10px_10px_30px_rgba(0,0,0,0.5)] z-40 glass-strong">
                    <ParticipantTile trackRef={presenterCameraTrack} className="h-full w-full object-cover" />
                    <div className="absolute bottom-2 left-2 px-3 py-1 glass rounded-lg text-[10px] text-white font-medium flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      {presenterCameraTrack.participant.identity} (Presenter)
                    </div>
                    {/* Floating Reactions for Presenter */}
                    <div className="absolute inset-0 pointer-events-none overflow-hidden">
                      {activeReactions.filter(r => r.sid === presenterCameraTrack.participant.sid).map(r => (
                        <span key={r.id} className="absolute bottom-4 left-1/2 -translate-x-1/2 text-4xl animate-float-up z-50">
                          {r.emoji}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Standard Grid Layout */
              <div className="h-full w-full overflow-y-auto scrollbar-hide px-2">
                <div className="flex flex-wrap items-center justify-center gap-6 max-w-7xl mx-auto py-8">
                  {tracks.map((trackRef) => (
                    <div key={`${trackRef.participant.identity}-${trackRef.source}`} className="w-full sm:w-[calc(50%-1.5rem)] lg:w-[calc(33.33%-1.5rem)] max-w-md">
                      <CustomParticipantTile
                        trackRef={trackRef}
                        reactions={activeReactions.filter(r => r.sid === trackRef.participant.sid)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar Area: Participants list when sharing screen */}
          {screenShareTrack && otherTracks.length > 0 && !showParticipants && (
            <div className="w-full lg:w-64 h-32 lg:h-full flex-shrink-0 flex flex-row lg:flex-col gap-4 overflow-x-auto lg:overflow-y-auto scrollbar-hide">
              {otherTracks.map((trackRef) => (
                <div key={`${trackRef.participant.identity}-${trackRef.source}`} className="w-48 lg:w-full aspect-video flex-shrink-0">
                  <CustomParticipantTile
                    trackRef={trackRef}
                    reactions={activeReactions.filter(r => r.sid === trackRef.participant.sid)}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Participants Sidebar */}
          {showParticipants && (
            <div className="w-full lg:w-80 h-full lg:ml-4 glass rounded-3xl overflow-hidden flex flex-col flex-shrink-0 border-l border-white/10">
              <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                <h3 className="text-white font-medium flex items-center gap-2">
                  <Users className="w-4 h-4" /> Participants ({remoteParticipants.length + 1})
                </h3>
                <button onClick={() => setShowParticipants(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <CustomParticipantsList />
            </div>
          )}

          {/* Chat Sidebar */}
          {showChat && (
            <div className="w-full lg:w-96 h-full lg:ml-4 glass rounded-2xl overflow-hidden flex flex-col flex-shrink-0 border border-white/10 shadow-2xl animate-in slide-in-from-right-8 duration-300">
              <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/10">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#6366F1]/20 rounded-xl">
                    <MessageSquare className="w-4 h-4 text-[#6366F1]" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium text-sm">Meeting Chat</h3>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Sync via WebRTC</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAskAi("summary")}
                    className="p-2 hover:bg-[#6366F1]/20 rounded-xl transition-all group relative"
                    title="Summarize with AI"
                  >
                    <Sparkles className="w-4 h-4 text-[#6366F1] group-hover:scale-110 duration-200" />
                    <span className="absolute -top-8 right-0 bg-black text-[10px] text-white px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap">AI Summary</span>
                  </button>
                  <button onClick={() => setShowChat(false)} className="p-2 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* AI Insight Panel */}
              {showAi && (
                <div className="mx-4 mt-4 glass-strong p-4 rounded-2xl border border-[#6366F1]/30 bg-[#6366F1]/5 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-[#6366F1] rounded-lg">
                        <Bot className="w-3.5 h-3.5 text-white" />
                      </div>
                      <span className="text-xs font-bold text-white uppercase tracking-tight">Qwen 2.5 Assistant</span>
                    </div>
                    <button onClick={() => setShowAi(false)} className="text-gray-500 hover:text-white">
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="max-h-48 overflow-y-auto scrollbar-hide text-sm text-gray-200 leading-relaxed custom-markdown">
                    {aiLoading ? (
                      <div className="flex flex-col items-center py-6 gap-3">
                        <Loader2 className="w-6 h-6 text-[#6366F1] animate-spin" />
                        <span className="text-[11px] text-[#6366F1] font-medium animate-pulse">Analysing meeting context...</span>
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap">{aiResponse}</div>
                    )}
                  </div>

                  {!aiLoading && (
                    <div className="mt-3 pt-3 border-t border-white/10 flex justify-end">
                      <button
                        onClick={() => handleAskAi("summary")}
                        className="text-[10px] font-bold text-[#6366F1] hover:text-white uppercase flex items-center gap-1 transition-colors"
                      >
                        <Loader2 className={`w-3 h-3 ${aiLoading ? 'animate-spin' : 'hidden'}`} />
                        Refresh Summary
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex-grow flex flex-col min-h-0">
                <Chat />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Bottom Navigation Bar */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 w-auto">
        <CustomControlBar
          onToggleChat={() => {
            setShowChat(!showChat);
            setShowParticipants(false);
          }}
          onToggleParticipants={() => {
            setShowParticipants(!showParticipants);
            setShowChat(false);
          }}
          isChatOpen={showChat}
          isParticipantsOpen={showParticipants}
          isScreenSharing={localParticipant.isScreenShareEnabled}
          unreadMessages={unreadCount}
        />
      </div>
    </div>
  );
}

function CustomParticipantsList() {
  const { localParticipant } = useLocalParticipant();
  const remoteParticipants = useRemoteParticipants();

  const allParticipants = [localParticipant, ...remoteParticipants];

  return (
    <div className="flex-grow overflow-y-auto p-4 space-y-3 scrollbar-hide">
      {allParticipants.map((p) => {
        let metadata = {};
        try {
          metadata = p.metadata ? JSON.parse(p.metadata) : {};
        } catch (e) {
          metadata = {};
        }
        const isHandRaised = (metadata as any).handRaised === true;

        return (
          <div key={p.sid} className="glass p-3 rounded-2xl flex items-center justify-between group hover:bg-white/10 transition-colors duration-200">
            <div className="flex items-center gap-3">
              {/* Avatar Placeholder */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white relative ${p.isSpeaking ? 'ring-2 ring-[#6366F1] animate-pulse' : 'bg-white/5'}`}>
                {p.identity.charAt(0).toUpperCase()}
                {/* Speaker Indicator Dot */}
                {p.isSpeaking && <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#6366F1] rounded-full border-2 border-[#1E293B]" />}
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-white text-sm font-medium flex items-center gap-1">
                    {p.identity} {p.isLocal && <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded-md text-gray-400">You</span>}
                  </span>
                  {isHandRaised && <Hand className="w-3 h-3 text-yellow-400" />}
                </div>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider">
                  {p.isSpeaking ? 'Speaking...' : isHandRaised ? 'Hand Raised' : 'Joined'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-gray-500">
                {p.isMicrophoneEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-red-500/70" />}
                {p.isCameraEnabled ? <VideoIcon className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5 text-red-500/70" />}
              </div>
              <button className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded-lg transition-all duration-200">
                <MoreVertical className="w-4 h-4 text-gray-400" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CustomParticipantTile({
  trackRef,
  reactions = []
}: {
  trackRef: TrackReferenceOrPlaceholder,
  reactions?: { sid: string, emoji: string, id: number }[]
}) {
  const isLocal = trackRef.participant instanceof Participant && trackRef.participant.isLocal;
  let metadata = {};
  try {
    metadata = trackRef.participant.metadata ? JSON.parse(trackRef.participant.metadata) : {};
  } catch (e) {
    metadata = {};
  }
  const isHandRaised = (metadata as any).handRaised === true;

  return (
    <div className={`relative aspect-video rounded-3xl overflow-hidden glass transition-all duration-300 ring-2 ring-white/10 shadow-xl ${trackRef.participant.isSpeaking ? 'ring-[#6366F1]/50 shadow-[0_0_20px_rgba(99,102,241,0.3)]' : ''}`}>
      <div className="h-full w-full [&>video]:scale-x-[1] [&>video]:transform-none">
        <ParticipantTile
          trackRef={trackRef}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="absolute bottom-4 left-4 z-10 pointer-events-none">
        <div className="glass-strong px-4 py-2 rounded-xl flex items-center gap-2 backdrop-blur-md">
          <span className="text-white text-sm font-medium flex items-center gap-2">
            {isLocal ? 'You' : trackRef.participant.identity}
            {isHandRaised && <Hand className="w-3 h-3 text-yellow-400 fill-yellow-400" />}
          </span>
          {trackRef.participant.isMicrophoneEnabled === false && (
            <MicOff className="w-3 h-3 text-red-500" />
          )}
        </div>
      </div>

      {/* Floating Reactions overlay */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
        {reactions.map(r => (
          <span key={r.id} className="text-6xl animate-float-up absolute bottom-12 z-50">
            {r.emoji}
          </span>
        ))}
      </div>

      {/* Speaker Aura effect */}
      {trackRef.participant.isSpeaking && (
        <div className="absolute inset-0 pointer-events-none ring-4 ring-[#6366F1]/40 animate-pulse rounded-3xl" />
      )}
    </div>
  );
}

function CustomControlBar({
  onToggleChat,
  onToggleParticipants,
  isChatOpen,
  isParticipantsOpen,
  isScreenSharing,
  unreadMessages = 0
}: {
  onToggleChat: () => void,
  onToggleParticipants: () => void,
  isChatOpen: boolean,
  isParticipantsOpen: boolean,
  isScreenSharing: boolean,
  unreadMessages?: number
}) {
  const { localParticipant } = useLocalParticipant();
  const room = useRoomContext();

  const [showMicPicker, setShowMicPicker] = useState(false);
  const [showCamPicker, setShowCamPicker] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  const audioDevices = useMediaDevices({ kind: 'audioinput' });
  const videoDevices = useMediaDevices({ kind: 'videoinput' });

  const isMuted = !localParticipant.isMicrophoneEnabled;
  const isCameraOff = !localParticipant.isCameraEnabled;

  let metadata = {};
  try {
    metadata = localParticipant.metadata ? JSON.parse(localParticipant.metadata) : {};
  } catch (e) {
    metadata = {};
  }
  const isHandRaised = (metadata as any).handRaised === true;

  const toggleMute = () => {
    localParticipant.setMicrophoneEnabled(isMuted);
  };

  const toggleCamera = () => {
    localParticipant.setCameraEnabled(isCameraOff);
  };

  const toggleScreenShare = () => {
    localParticipant.setScreenShareEnabled(!isScreenSharing);
  };

  const toggleHandRaise = () => {
    const newStatus = !isHandRaised;
    localParticipant.setMetadata(JSON.stringify({ ...metadata, handRaised: newStatus }));
  };

  const sendReaction = (emoji: string) => {
    const encoder = new TextEncoder();
    const data = encoder.encode(JSON.stringify({ type: 'reaction', emoji }));
    room.localParticipant.publishData(data, { reliable: true });
    setShowReactions(false);
  };

  const handleDeviceChange = async (kind: MediaDeviceKind, deviceId: string) => {
    if (kind === 'audioinput') {
      await room.switchActiveDevice(kind, deviceId);
      setShowMicPicker(false);
    } else if (kind === 'videoinput') {
      await room.switchActiveDevice(kind, deviceId);
      setShowCamPicker(false);
    }
  };

  const leaveRoom = async () => {
    await room.disconnect();
    window.location.href = "/";
  };

  const emojis = ['🔥', '❤️', '👏', '😂', '😮', '🚀', '🙌', '💯'];

  return (
    <div className="glass-strong rounded-full px-6 py-4 shadow-2xl backdrop-blur-xl border border-white/10 relative">
      <div className="flex items-center gap-4">

        {/* Mute + Picker */}
        <div className="relative">
          <div className="flex items-center">
            <button
              onClick={toggleMute}
              className={`p-4 rounded-l-full transition-all duration-300 transform active:scale-95 ${isMuted ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'bg-white/10 hover:bg-white/20 text-white'}`}
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>
            <button
              onClick={() => {
                setShowMicPicker(!showMicPicker);
                setShowCamPicker(false);
                setShowReactions(false);
              }}
              className={`p-4 h-14 rounded-r-full border-l border-white/10 transition-all duration-300 ${showMicPicker ? 'bg-[#6366F1] text-white' : 'bg-white/10 hover:bg-white/20 text-white'}`}
            >
              <ChevronUp className={`w-4 h-4 transition-transform duration-300 ${showMicPicker ? 'rotate-0' : 'rotate-180'}`} />
            </button>
          </div>
          {showMicPicker && (
            <div className="absolute bottom-20 left-0 w-64 glass-strong rounded-2xl p-2 shadow-2xl border border-white/10 z-50 animate-in fade-in slide-in-from-bottom-4 duration-200">
              <div className="px-3 py-2 border-b border-white/10 mb-1 flex items-center justify-between">
                <span className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">Select Microphone</span>
              </div>
              <div className="max-h-48 overflow-y-auto scrollbar-hide py-1">
                {audioDevices.map((device) => (
                  <button key={device.deviceId} onClick={() => handleDeviceChange('audioinput', device.deviceId)}
                    className="w-full text-left px-3 py-2 rounded-xl text-sm text-white hover:bg-[#6366F1] transition-all flex items-center justify-between"
                  >
                    <span className="truncate pr-2">{device.label || `Mic ${device.deviceId.substring(0, 5)}`}</span>
                    {localParticipant.getTrackPublications().some(tp => tp.track?.mediaStreamTrack?.label === device.label) && <Check className="w-3.5 h-3.5 text-green-400" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Camera + Picker */}
        <div className="relative">
          <div className="flex items-center">
            <button
              onClick={toggleCamera}
              className={`p-4 rounded-l-full transition-all duration-300 transform active:scale-95 ${isCameraOff ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'bg-white/10 hover:bg-white/20 text-white'}`}
              title={isCameraOff ? "Turn Camera On" : "Turn Camera Off"}
            >
              {isCameraOff ? <VideoOff className="w-6 h-6" /> : <VideoIcon className="w-6 h-6" />}
            </button>
            <button
              onClick={() => {
                setShowCamPicker(!showCamPicker);
                setShowMicPicker(false);
                setShowReactions(false);
              }}
              className={`p-4 h-14 rounded-r-full border-l border-white/10 transition-all duration-300 ${showCamPicker ? 'bg-[#6366F1] text-white' : 'bg-white/10 hover:bg-white/20 text-white'}`}
            >
              <ChevronUp className={`w-4 h-4 transition-transform duration-300 ${showCamPicker ? 'rotate-0' : 'rotate-180'}`} />
            </button>
          </div>
          {showCamPicker && (
            <div className="absolute bottom-20 left-0 w-64 glass-strong rounded-2xl p-2 shadow-2xl border border-white/10 z-50 animate-in fade-in slide-in-from-bottom-4 duration-200">
              <div className="px-3 py-2 border-b border-white/10 mb-1 flex items-center justify-between">
                <span className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">Select Camera</span>
              </div>
              <div className="max-h-48 overflow-y-auto scrollbar-hide py-1">
                {videoDevices.map((device) => (
                  <button key={device.deviceId} onClick={() => handleDeviceChange('videoinput', device.deviceId)}
                    className="w-full text-left px-3 py-2 rounded-xl text-sm text-white hover:bg-[#6366F1] transition-all flex items-center justify-between"
                  >
                    <span className="truncate pr-2">{device.label || `Camera ${device.deviceId.substring(0, 5)}`}</span>
                    {localParticipant.getTrackPublications().some(tp => tp.track?.mediaStreamTrack?.label === device.label) && <Check className="w-3.5 h-3.5 text-green-400" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Hand Raise */}
        <button
          onClick={toggleHandRaise}
          className={`p-4 rounded-full transition-all duration-300 transform hover:scale-110 active:scale-95 ${isHandRaised ? 'bg-yellow-500 text-white shadow-lg shadow-yellow-500/30' : 'bg-white/10 hover:bg-white/20 text-white'}`}
          title={isHandRaised ? "Lower Hand" : "Raise Hand"}
        >
          <Hand className="w-6 h-6" />
        </button>

        {/* Reactions */}
        <div className="relative">
          <button
            onClick={() => {
              setShowReactions(!showReactions);
              setShowMicPicker(false);
              setShowCamPicker(false);
            }}
            className={`p-4 rounded-full transition-all duration-300 transform hover:scale-110 active:scale-95 ${showReactions ? 'bg-pink-500 text-white shadow-lg shadow-pink-500/30' : 'bg-white/10 hover:bg-white/20 text-white'}`}
            title="Send Reaction"
          >
            <Smile className="w-6 h-6" />
          </button>

          {showReactions && (
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-1 p-2 glass-strong rounded-2xl shadow-2xl border border-white/10 z-50 animate-in fade-in zoom-in-95 duration-200">
              {emojis.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => sendReaction(emoji)}
                  className="w-10 h-10 flex items-center justify-center hover:bg-white/10 rounded-xl text-2xl transition-all hover:scale-125 active:scale-90"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Screen Share */}
        <button
          onClick={toggleScreenShare}
          className={`p-4 rounded-full transition-all duration-300 transform hover:scale-110 active:scale-95 ${isScreenSharing ? 'bg-[#10B981] text-white shadow-lg shadow-[#10B981]/30' : 'bg-white/10 hover:bg-white/20 text-white'}`}
          title={isScreenSharing ? "Stop Sharing" : "Share Screen"}
        >
          <MonitorUp className="w-6 h-6" />
        </button>

        <div className="w-px h-10 bg-white/20 mx-1" />

        {/* Chat & Participants */}
        <button onClick={onToggleChat}
          className={`p-4 rounded-full transition-all duration-300 relative transform hover:scale-110 ${isChatOpen ? 'bg-[#6366F1] text-white' : 'bg-white/10 text-white'}`}>
          <MessageSquare className="w-6 h-6" />
          {unreadMessages > 0 && !isChatOpen && (
            <span className="absolute top-0 right-0 w-5 h-5 bg-[#10B981] rounded-full flex items-center justify-center text-[10px] font-bold border-2 border-[#1E293B] animate-pulse">
              {unreadMessages > 9 ? '9+' : unreadMessages}
            </span>
          )}
        </button>

        <button onClick={onToggleParticipants}
          className={`p-4 rounded-full transition-all duration-300 transform hover:scale-110 ${isParticipantsOpen ? 'bg-[#6366F1] text-white' : 'bg-white/10 text-white'}`}>
          <Users className="w-6 h-6" />
        </button>

        <div className="w-px h-10 bg-white/20 mx-1" />

        {/* Leave */}
        <button onClick={leaveRoom}
          className="p-4 rounded-full bg-red-600 hover:bg-red-700 text-white transition-all shadow-lg transform hover:scale-110 hover:rotate-12">
          <PhoneOff className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
