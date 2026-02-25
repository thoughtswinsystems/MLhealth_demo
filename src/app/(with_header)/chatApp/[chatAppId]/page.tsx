"use client";
import React from "react";
import ChatBoxComponentV2 from "@/components/chat-app/chatboxV2.jsx";
import { ChatProvider } from "@/context_api/chatContext";
import { useParams, useRouter } from "next/navigation";
import { Plus_Jakarta_Sans } from "next/font/google";
import { useEffect } from "react";
import { useChat } from "@/context_api/chatContext";
import ChatBoxComponent from "@/components/chat-app/chatbox.jsx";
import { constants } from "@/lib/constants";
import { useSearchParams } from "next/navigation";
import { UserProvider, useUser } from "@/context_api/userContext";
import { Button } from "@/components/ui/button";
import { getChatAppV2ById } from "@/api/chatApp";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600"], // Choose specific font weights
});

const ChatApp: React.FC = () => {
  const { user } = useUser();
  const { chatAppId } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const chatAppType = searchParams.get("chatAppType");

  // Ensure chatAppId is a string
  const chatAppIdString = Array.isArray(chatAppId)
    ? chatAppId[0]
    : chatAppId || "";

  // Check if this is the "not-found" case
  const isNotFound = chatAppIdString === "not-found";

  return (
    <UserProvider>
      <div
        className={`flex flex-col h-full w-full ${plusJakartaSans.className}`}
        style={{ backgroundColor: "#F4F9FE" }}
      >
        {isNotFound ? (
          <div
            className="flex items-center justify-center h-full"
            style={{ backgroundColor: "#F4F9FE" }}
          >
            <div className="text-center">
              <div className="mb-6">
                <svg
                  className="w-16 h-16 text-gray-600 mx-auto mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.29-1.009-5.824-2.709M15 6.291A7.962 7.962 0 0012 5c-2.34 0-4.29 1.009-5.824 2.709"
                  />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                Chat App Not Found
              </h1>
              <p className="text-gray-600 mb-4">
                No chat applications are available for this workspace.
              </p>
              <Button
                variant={"dataset"}
                onClick={() => {
                  router.push(
                    `/chatApp/${process.env.NEXT_PUBLIC_CHAT_APP_ID}?chatAppType=agentic`,
                  );
                }}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                Go to Chat App
              </Button>
            </div>
          </div>
        ) : !chatAppIdString ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Chat App Not Found
              </h1>
              <p className="text-gray-600">
                Please check the URL and try again.
              </p>
            </div>
          </div>
        ) : (
          <ChatProvider chatId={chatAppIdString}>
            <ChatAppContent
              chatAppType={chatAppType}
              chatAppId={chatAppIdString}
            />
          </ChatProvider>
        )}
      </div>
    </UserProvider>
  );
};

interface ChatAppContentProps {
  chatAppType: string | null;
  chatAppId: string | undefined;
}

const ChatAppContent: React.FC<ChatAppContentProps> = ({
  chatAppType,
  chatAppId,
}) => {
  const { chatAppName, isLoading } = useChat();
  const { user } = useUser();

  useEffect(() => {
    const setDocumentTitle = async () => {
      if (chatAppId && user?.clientId && chatAppId !== "not-found") {
        try {
          // Fetch chat app details to get the actual name
          const chatAppData = await getChatAppV2ById(user.clientId, chatAppId);
          if (chatAppData?.name) {
            document.title = chatAppData.name;
          } else {
            // Fallback to a default title if API call fails
            document.title = "Chat App";
          }
        } catch (error) {
          console.error("Error fetching chat app details for title:", error);
          // Fallback to a default title if API call fails
          document.title = "Chat App";
        }
      } else {
        // Fallback for not-found or missing data
        document.title = "Chat App Not Found";
      }
    };

    setDocumentTitle();
  }, [chatAppId, user?.clientId]);

  // Show loading state while chat app data is being fetched
  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F4F9FE]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-black-400 text-lg">Loading chat application...</p>
          <p className="text-black-500 text-sm mt-2">
            Please wait while we fetch your data
          </p>
        </div>
      </div>
    );
  }

  console.log("🔍 ChatApp Debug:", {
    chatAppId,
    chatAppName,
    chatAppType,
  });

  return (
    <div className={"flex flex-col lg:flex-row h-full w-full"}>
      {chatAppType === constants.UNSTRUCTURED_CHAT_APP ||
      chatAppType === constants.SQL_CHAT_APP ? (
        <ChatBoxComponent />
      ) : (
        <ChatBoxComponentV2 />
      )}
    </div>
  );
};

export default ChatApp;
