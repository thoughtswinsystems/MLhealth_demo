"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { useUser } from "@/context_api/userContext";
import Image from "next/image";

import {
  createChatSession,
  getChatAppV2ById,
  getChatSessionsByChatAppId,
} from "@/api/chatApp";
import { Button } from "@/components/ui/button";

interface ChatLayoutProps {
  children: React.ReactNode;
}

const ChatLayout = ({ children }: ChatLayoutProps) => {
  const router = useRouter();
  const { chatAppId } = useParams();
  const { user } = useUser();
  const [workspaceName, setWorkspaceName] = useState("");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [disableButton, setDisableButton] = useState(false);

  useEffect(() => {
    const fetchWorkspaceInfo = async () => {
      if (chatAppId && user?.clientId) {
        // Handle not-found case separately
        if (chatAppId === "not-found") {
          setWorkspaceName("Chat App Not Found");
          setOrgId(user.clientId);
          setIsLoading(false);
          return;
        }

        try {
          // Fetch chat app details to get the actual name
          const chatAppData = await getChatAppV2ById(
            user.clientId,
            chatAppId as string,
          );
          if (chatAppData?.name) {
            setWorkspaceName(chatAppData.name);
          } else {
            // Fallback to a default name if API call fails
            setWorkspaceName("Chat App");
          }
        } catch (error) {
          console.error("Error fetching chat app details:", error);
          // Fallback to a default name if API call fails
          setWorkspaceName("Chat App");
        }

        // Use clientId as orgId
        setOrgId(user.clientId);
        setIsLoading(false);
      }
    };

    fetchWorkspaceInfo();
  }, [chatAppId, user]);

  const handleCreateChatSession = async () => {
    if (!disableButton && chatAppId && chatAppId !== "not-found") {
      setDisableButton(true);
      try {
        const res = await createChatSession(chatAppId as string);
        console.log("New chat session created:", res);

        // Refresh the page to show the new chat session
        // This will trigger the chat components to refetch their data
        window.location.reload();
      } catch (error) {
        console.error("Error creating chat session:", error);
        setDisableButton(false);
      }
    }
  };

  const handleBackClick = () => {
    if (orgId) {
      router.push(`/login`);
    }
  };

  return (
    <div
      className="flex flex-col h-screen"
      style={{ backgroundColor: "#F4F9FE" }}
    >
      <div
        className="bg-blue-600 relative px-6 py-4"
        style={{
          backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: "20px 20px",
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center mt-[-2px]">
            <Image
              src="/assets/chat/chatAppLogo.svg"
              alt="Amplifi Logo"
              width={100}
              height={32}
              className="fill-current w-[100px] h-auto sm:w-[120px]"
            />
          </div>

          <div className="flex items-center">
            <Button
              variant={"dataset"}
              onClick={handleCreateChatSession}
              disabled={disableButton || chatAppId === "not-found"}
              className={`flex items-center gap-2 
    px-3 py-1.5 sm:px-4 sm:py-2 
    rounded-lg transition-all duration-200 border border-blue-400
    ${
      disableButton || chatAppId === "not-found"
        ? "opacity-50 cursor-not-allowed bg-blue-500"
        : "hover:bg-blue-500 cursor-pointer bg-blue-400"
    }`}
            >
              <RefreshCw
                size={13} // smaller default
                className="text-white sm:size-15"
              />
              <span className="text-white text-xs sm:text-sm font-medium font-sans">
                New Conversation
              </span>
            </Button>
          </div>
        </div>
      </div>

      {/* Chat Content */}
      <div className="flex-1 flex flex-col overflow-hidden">{children}</div>
    </div>
  );
};

export default ChatLayout;
