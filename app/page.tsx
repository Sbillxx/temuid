"use client";

import { LandingPage } from "@/components/LandingPage";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";

export default function Home() {
  const router = useRouter();

  const handleCreateMeeting = () => {
    const newRoomId = uuidv4();
    router.push(`/room/${newRoomId}`);
  };

  const handleJoinMeeting = (id: string) => {
    if (id.trim()) {
      router.push(`/room/${id.trim()}`);
    }
  };

  return (
    <div className="dark">
      <LandingPage
        onCreateMeeting={handleCreateMeeting}
        onJoinMeeting={handleJoinMeeting}
      />
    </div>
  );
}
