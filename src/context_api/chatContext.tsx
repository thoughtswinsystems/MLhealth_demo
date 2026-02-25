"use client";
import React, { createContext, useContext, useRef, useState } from "react";

// Define the context type
interface ChatContextType {
  chatAppId: string;
  setChatAppName: React.Dispatch<React.SetStateAction<string>>;
  chatAppName: string;
  chatSessionID: string;
  setChatSessionID: React.Dispatch<React.SetStateAction<string>>;
  audioText: string;
  setAudioText: React.Dispatch<React.SetStateAction<string>>;
  chatSessionName: string;
  setChatSessionName: React.Dispatch<React.SetStateAction<string>>;
  chatResponse: any;
  setChatResponse: React.Dispatch<React.SetStateAction<any>>;
  chatSource: any;
  setChatSource: React.Dispatch<React.SetStateAction<any>>;
  firstQuery: boolean;
  setFirstQuery: React.Dispatch<React.SetStateAction<boolean>>;
  chatAppType: string;
  setChatAppType: React.Dispatch<React.SetStateAction<string>>;
  isLoading: boolean;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

// Create the context
const ChatContext = createContext<ChatContextType | undefined>(undefined);

// Define the provider component
interface ChatProviderProps {
  children: React.ReactNode;
  chatId: string;
}

export const ChatProvider: React.FC<ChatProviderProps> = ({
  children,
  chatId,
}) => {
  const [chatAppId] = useState<string>(chatId); // Shared state
  const [chatSessionID, setChatSessionID] = useState<string>(""); // Shared state
  const [chatSessionName, setChatSessionName] = useState<string>(""); // Shared state
  const [chatAppType, setChatAppType] = useState<string>(""); // Shared state
  const [chatResponse, setChatResponse] = useState<any>(null); // Shared state
  const [chatSource, setChatSource] = useState<any>(null); // Shared state
  const [audioText, setAudioText] = useState<string>("");
  const [firstQuery, setFirstQuery] = useState<boolean>(false);
  const [chatAppName, setChatAppName] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true); // Start with loading true

  // Fallback timeout to ensure loading is set to false
  React.useEffect(() => {
    const timeout = setTimeout(() => {
      setIsLoading(false);
    }, 10000); // 10 second timeout

    return () => clearTimeout(timeout);
  }, []);
  return (
    <ChatContext.Provider
      value={{
        chatAppId,
        setChatAppName,
        chatAppName,
        chatSessionID,
        setChatSessionID,
        audioText,
        setAudioText,
        chatSessionName,
        setChatSessionName,
        chatResponse,
        setChatResponse,
        chatSource,
        setChatSource,
        firstQuery,
        setFirstQuery,
        chatAppType,
        setChatAppType,
        isLoading,
        setIsLoading,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

// Custom hook to use the context
export const useChat = (): ChatContextType => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
};
