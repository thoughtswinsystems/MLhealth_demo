"use client";
import dynamic from "next/dynamic";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { showError, showSuccess } from "@/utils/toastUtils";
import { useChat } from "@/context_api/chatContext";
import {
  getChatAppV2ById,
  getChatHistory,
  getChatResponseV2,
  getChatSessionsByChatAppId,
  createChatSession,
} from "@/api/chatApp";
import { ChatSource } from "@/components/chat-app/chatSource.jsx";
import { MarkdownViewer } from "../ui/markdown-viewer";
import { MAX_QUERY_LENGTH } from "@/lib/file-constants";
import { useUser } from "@/context_api/userContext";
import NewAvatar from "../ui/newAvatar";
import { isChunkNavigationInProgress } from "@/components/chat-app/chatSourceViewer";
import {
  identifyUserFromObject,
  hashString,
  captureEvent,
} from "@/utils/posthogUtils";
const GraphResponseComponent = dynamic(
  () => import("@/components/chat-app/graphResponse"),
  { ssr: false },
);
import SqlDatatableComponent from "./sqlDatatable";
import { Button } from "../ui/button";

const ThinkingIndicator = ({ isProcessing }) => {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  const thinkingMessages = [
    "Analyzing your question",
    "Searching through knowledge base",
    "Processing context information",
    "Generating comprehensive response",
    "Almost there...",
    "Finalizing answer",
  ];

  useEffect(() => {
    if (isProcessing) {
      const interval = setInterval(() => {
        setCurrentMessageIndex((prev) => (prev + 1) % thinkingMessages.length);
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [isProcessing, thinkingMessages.length]);

  return (
    <div className="flex items-center">
      <span className="text-gray-500 text-sm font-medium animate-pulse">
        {thinkingMessages[currentMessageIndex]}
      </span>
    </div>
  );
};

const ChatBoxComponentV2 = () => {
  const [queryInput, setQueryInput] = useState("");
  const [lastQueryInput, setLastQueryInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [chatConversation, setChatConversation] = useState([]);
  const [isChatMissing, setIsChatMissing] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const conversationRef = useRef(null);
  const plotInteractionRef = useRef(false);
  const mutationObserverRef = useRef(null);
  const inputTextAreaRef = useRef(null);
  const contextToggleRef = useRef(null);
  const tableViewToggleRef = useRef(null);
  const contextElementRefs = useRef({});
  const tableElementRefs = useRef({});
  const { user } = useUser();

  const {
    chatSessionID,
    setChatResponse,
    chatAppId,
    setFirstQuery,
    setChatAppName,
    chatAppName,
    setChatAppType,
    chatAppType,
    setChatSessionName,
    setChatSessionID,
    setIsLoading,
  } = useChat();

  const extractTextBeforeGraph = (responseText) => {
    if (!responseText || typeof responseText !== "string") return "";

    const scriptMatch = responseText.match(
      /<!DOCTYPE html|<html|<script|```html|var data = \[|var layout = {|data = \[|layout = {|Plotly\.newPlot/i,
    );

    if (scriptMatch) {
      const textBeforeGraph = responseText
        .substring(0, scriptMatch.index)
        .trim();
      return textBeforeGraph;
    }

    return responseText;
  };

  const containsGraphData = (responseText) => {
    if (!responseText || typeof responseText !== "string") return false;

    return (
      responseText.includes("<script") ||
      responseText.includes("Plotly.newPlot") ||
      responseText.includes("plotly") ||
      responseText.includes("var data = [") ||
      responseText.includes("var layout = {") ||
      responseText.includes("data = [") ||
      responseText.includes("layout = {")
    );
  };

  // Function to extract text content without HTML/script tags for TTS
  const extractTextContent = (responseText) => {
    if (!responseText) return "";

    // Remove HTML tags and script content
    const withoutScripts = responseText.replace(
      /<script[^>]*>[\s\S]*?<\/script>/gi,
      "",
    );
    const withoutHTML = withoutScripts.replace(/<[^>]*>/g, "");

    // Clean up extra whitespace
    return withoutHTML.replace(/\s+/g, " ").trim();
  };

  useEffect(() => {
    if (chatAppId && user && user.clientId) {
      console.log("fetchChatApplication useEffect triggered with:", {
        chatAppId,
        user,
      });
      fetchChatApplication(chatAppId);
    } else {
      console.log(
        "Skipping fetchChatApplication - missing chatAppId or user:",
        { chatAppId, user },
      );
      // Set loading to false if conditions are not met
      setIsLoading(false);
    }
  }, [chatAppId, user]);

  useEffect(() => {
    const loadChatSessionAndHistory = async () => {
      console.log("useEffect triggered with:", {
        chatAppId,
        chatSessionID,
        chatAppType,
        user,
      });

      if (!chatAppId || !chatAppType || !user || !user.clientId) {
        setIsLoading(false); // Set loading to false if conditions are not met
        return;
      }

      try {
        let sessionId = chatSessionID;

        // If no session ID, get the latest session or create a new one
        if (!sessionId) {
          console.log("No session ID, getting or creating session");
          // First, try to get existing sessions
          const sessions = await getChatSessionsByChatAppId(chatAppId, 1);
          console.log("Chat sessions response:", sessions);

          if (sessions?.items && sessions.items.length > 0) {
            // Use the latest session
            sessionId = sessions.items[0].id;
            console.log("Using existing session ID:", sessionId);
            setChatSessionID(sessionId);
          } else {
            // No existing sessions, create a new one
            console.log("No existing sessions, creating new one");
            const newSession = await createChatSession(chatAppId);
            console.log("New session created:", newSession);
            if (newSession?.id) {
              sessionId = newSession.id;
              setChatSessionID(sessionId);
            }
          }
        } else {
          console.log("Using existing session ID:", sessionId);
        }

        // Now get chat history with the session ID
        if (sessionId) {
          console.log("Getting chat history for session:", sessionId);
          getChatSessionHistory();
        }

        // Set loading to false after all session/history operations complete
        setIsLoading(false);
      } catch (error) {
        console.error("Error loading chat session and history:", error);
        setIsLoading(false); // Set loading to false even on error
      }
    };

    loadChatSessionAndHistory();
  }, [chatAppId, chatSessionID, chatAppType, user]);

  useEffect(() => {
    console.log("User context updated:", user);
    console.log("User clientId:", user?.clientId);
    console.log("User email:", user?.email);
  }, [user]);

  // Set client-side flag to prevent hydration errors
  useEffect(() => {
    setIsClient(true);
  }, []);

  const getChatSessionHistory = async () => {
    if (!chatAppId || !chatSessionID) {
      console.log(
        "Skipping getChatSessionHistory - missing chatAppId or chatSessionID",
      );
      return;
    }

    if (isLoadingHistory) {
      console.log("Already loading history, skipping duplicate call");
      return;
    }

    setIsLoadingHistory(true);
    console.log("Calling getChatHistory with:", { chatAppId, chatSessionID });
    try {
      const res = await getChatHistory(chatAppId, chatSessionID);
      console.log("chatHistoryStore", res);

      // Check if res.items exists and is an array
      if (!res || !res.items || !Array.isArray(res.items)) {
        console.log(
          "No chat history items found or invalid response structure:",
          res,
        );
        setChatConversation([]);
        return;
      }

      const histories = res.items.map((r) => {
        // Validate that the item has required properties
        if (!r || typeof r !== "object") {
          console.error("Invalid chat history item:", r);
          return {
            query: "Invalid query",
            response: [{ response: "No response available" }],
            isResponseCopied: false,
            showContext: false,
            contexts: [],
            showTable: false,
            tableData: [],
          };
        }

        let parsedResponse;
        try {
          // Try to parse the llm_response, handle both string and object cases
          parsedResponse =
            typeof r.llm_response === "string"
              ? JSON.parse(r.llm_response)
              : r.llm_response;
        } catch (parseError) {
          console.error(
            "Error parsing llm_response:",
            parseError,
            r.llm_response,
          );
          // Fallback to a default structure if parsing fails
          parsedResponse = {
            responses: [
              { response: r.llm_response || "No response available" },
            ],
          };
        }

        let context = [];
        let tableData = [];
        let hasStructuredContext = false;

        r.contexts?.forEach((c) => {
          const toolName = c?.tool_name;

          if (toolName === "perform_vector_search") {
            const unstructured = c?.content?.aggregated || [];
            context = [...context, ...unstructured];
          }

          if (toolName === "process_sql_chat_app") {
            hasStructuredContext = true;
            const generatedSql = c?.content?.generated_sql || "";
            if (generatedSql) {
              context.push({
                generated_sql: generatedSql,
              });
            }
            const sqlTableData = c?.content?.table_data || [];
            if (sqlTableData.length > 0) {
              tableData.push(sqlTableData);
            }
          }
        });

        return {
          query: r.user_query,
          response: parsedResponse.responses || [
            { response: "No response available" },
          ],
          isResponseCopied: false,
          showContext: false,
          contexts: context,
          showTable: false,
          tableData:
            hasStructuredContext && tableData.length > 0 ? tableData : [],
        };
      });

      console.log("fetched histories", histories);
      setChatConversation(histories);
    } catch (error) {
      console.error("Error in getChatSessionHistory:", error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    const scrollToEnd = () => {
      if (
        conversationRef.current &&
        !plotInteractionRef.current &&
        contextToggleRef.current === null &&
        tableViewToggleRef.current === null
      ) {
        conversationRef.current.scrollTo({
          top: conversationRef.current.scrollHeight,
          behavior: "smooth",
        });
      } else {
        console.log("🚫 Skipping scroll due to plot interaction");
      }
    };

    const scrollToContext = (index) => {
      const contextElement = contextElementRefs.current[index];
      if (contextElement && conversationRef.current) {
        contextElement.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }
    };

    // Skip scrolling if chunk navigation is in progress
    if (isChunkNavigationInProgress()) {
      return;
    }

    // Check if a specific context was just toggled
    if (contextToggleRef.current !== null) {
      const toggledIndex = contextToggleRef.current;
      // Only scroll if the context is being opened (not closed)
      if (chatConversation[toggledIndex]?.showContext) {
        setTimeout(() => scrollToContext(toggledIndex), 100);
      }
    } else {
      scrollToEnd();
    }

    // Scroll to the table if it was just toggled
    const scrollToTable = (index) => {
      const tableElement = tableElementRefs.current[index];
      if (tableElement && conversationRef.current) {
        tableElement.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }
    };

    // Check if a specific table was just toggled
    if (tableViewToggleRef.current !== null) {
      const toggledIndex = tableViewToggleRef.current;
      // Only scroll if the context is being opened (not closed)
      if (chatConversation[toggledIndex]?.showTable) {
        setTimeout(() => scrollToTable(toggledIndex), 100);
      }
    } else {
      scrollToEnd();
    }

    const observer = new MutationObserver((mutations) => {
      // Skip all scrolling if chunk navigation is in progress
      if (isChunkNavigationInProgress()) {
        return;
      }

      // Check if mutation is related to minor content changes
      const isMinorContentChange = mutations.every((mutation) => {
        // Skip text-only changes
        if (mutation.type === "characterData") {
          return true;
        }

        // Skip changes within ChatSourceViewer content area
        if (mutation.type === "childList") {
          const targetElement = mutation.target;
          if (
            (targetElement &&
              (targetElement.classList?.contains("text-gray-700") ||
                targetElement.closest(".text-gray-700") ||
                targetElement.classList?.contains("whitespace-pre-wrap") ||
                targetElement.closest(".whitespace-pre-wrap"))) ||
            targetElement.closest(".chat-source-container")
          ) {
            return true;
          }
        }

        return false;
      });

      if (isMinorContentChange) {
        // Don't scroll for minor content changes
        return;
      }

      // Check if context was recently toggled
      if (contextToggleRef.current !== null) {
        const toggledIndex = contextToggleRef.current;
        // Only scroll if the context is being opened (not closed)
        if (chatConversation[toggledIndex]?.showContext) {
          setTimeout(() => scrollToContext(toggledIndex), 100);
        }
      } else if (!plotInteractionRef.current) {
        scrollToEnd();
      }

      // Check if table was recently toggled
      if (tableViewToggleRef.current !== null) {
        const toggledIndex = tableViewToggleRef.current;
        // Only scroll if the table is being opened (not closed)
        if (chatConversation[toggledIndex]?.showTable) {
          setTimeout(() => scrollToTable(toggledIndex), 100);
        }
      } else if (!plotInteractionRef.current) {
        scrollToEnd();
      }
    });

    if (conversationRef.current) {
      observer.observe(conversationRef.current, {
        childList: true,
        subtree: true,
        characterData: true,
      });
      mutationObserverRef.current = observer;
    }
    return () => {
      observer.disconnect();
    };
  }, [chatConversation, lastQueryInput]);

  const handleCopyAction = async (selectedIdx) => {
    if (chatConversation[selectedIdx].isResponseCopied) return;
    try {
      const scrollPos = conversationRef.current.scrollTop;
      const updatedConversation = chatConversation.map((item, idx) =>
        selectedIdx === idx
          ? { ...item, isResponseCopied: !item.isResponseCopied }
          : item,
      );
      setChatConversation(updatedConversation);
      const response = chatConversation[selectedIdx].response;
      const textToCopy = Array.isArray(response)
        ? response.map((item) => item.response || "").join("\n")
        : response || "";

      if (!textToCopy.trim()) {
        showError("No valid text to copy");
        return;
      }
      await navigator.clipboard.writeText(textToCopy);

      // Track copy response event
      identifyUserFromObject(user);
      captureEvent("copy_response", {
        description: "Copy text response generated by agent",
      });

      showSuccess("Copied to clipboard!");
      conversationRef.current.scrollTop = scrollPos;
      setTimeout(() => {
        setChatConversation((prev) =>
          prev.map((item, idx) =>
            selectedIdx === idx ? { ...item, isResponseCopied: false } : item,
          ),
        );
      }, 6000);
    } catch (err) {
      console.log("Failed to copy!", err);
    }
  };

  const validateInputLength = (inputText) => {
    if (inputText.length > MAX_QUERY_LENGTH) {
      showError(`The input you submitted was too long.`);
      return false;
    }
    return true;
  };

  const toggleContextView = (selectedIdx) => {
    contextToggleRef.current = selectedIdx;
    const isShowingContext = !chatConversation[selectedIdx].showContext;

    setChatConversation((prev) =>
      prev.map((item, idx) =>
        selectedIdx === idx
          ? { ...item, showContext: !item.showContext }
          : item,
      ),
    );

    // Track context chunk viewed event when opening context
    if (isShowingContext) {
      identifyUserFromObject(user);
      captureEvent("context_chunk_viewed", {
        chunk_type: "context",
        user_id_hash: hashString(user?.clientId || ""),
        description: "User clicks on or expands a context chunk",
      });
    }

    setTimeout(() => {
      contextToggleRef.current = null;
    }, 1500);
  };

  const toggleTableView = (selectedIdx) => {
    tableViewToggleRef.current = selectedIdx;
    setChatConversation((prev) =>
      prev.map((item, idx) =>
        selectedIdx === idx ? { ...item, showTable: !item.showTable } : item,
      ),
    );
    setTimeout(() => {
      tableViewToggleRef.current = null;
    }, 1500);
  };

  const fetchChatApplication = async (chatAppId) => {
    if (chatAppId && user) {
      try {
        const workspaceId = user.clientId;
        console.log("fetchChatApplication - user:", user);
        console.log("fetchChatApplication - workspaceId:", workspaceId);
        console.log("fetchChatApplication - chatAppId:", chatAppId);

        if (!workspaceId) {
          console.error("No workspace ID available - user.clientId is missing");
          setIsChatMissing(true);
          setIsLoading(false); // Set loading to false when workspaceId is missing
          return;
        }

        const response = await getChatAppV2ById(workspaceId, chatAppId);
        console.log("Chat app response:", response);
        setChatAppType(response?.chat_app_type);
        setChatAppName(response?.name);
        // Don't set loading to false here - let the session/history loading complete first
      } catch (error) {
        console.error(
          "Error fetching chat app:",
          error.response?.data || error.message,
        );
        console.error("Full error:", error);
        setIsChatMissing(true);
        setIsLoading(false); // Set loading to false even on error
      }
    } else {
      console.log(
        "fetchChatApplication - Skipping: chatAppId or user is missing",
        { chatAppId, user },
      );
    }
  };

  const handleTextInputChange = (event) => {
    setQueryInput(event.target.value);
  };

  const handleEnterKey = (event) => {
    if (event.key === "Enter" && queryInput.trim() !== "" && !isChatMissing) {
      event.preventDefault();

      if (!validateInputLength(queryInput)) {
        return;
      }

      fetchQueryResponse(queryInput, false);
    }
  };

  const initiateChat = () => {
    if (queryInput.trim() === "" || isChatMissing) return;

    if (!validateInputLength(queryInput)) {
      return;
    }

    fetchQueryResponse(queryInput, false);
  };

  useEffect(() => {
    const container = conversationRef.current;
    if (!container) return;

    const handleMouseMove = (e) => {
      const target = e.target;
      const isOnPlot = !!target.closest(".js-plotly-plot");
      if (isOnPlot && !plotInteractionRef.current) {
        plotInteractionRef.current = true;
      } else if (!isOnPlot && plotInteractionRef.current) {
        plotInteractionRef.current = false;
      }
    };

    container.addEventListener("mousemove", handleMouseMove);
    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  const fetchQueryResponse = async (inputText, isAudio) => {
    if (isChatMissing) return;

    if (!validateInputLength(inputText)) {
      return;
    }

    try {
      setIsProcessing(true);
      setLastQueryInput(inputText);
      setQueryInput("");

      // Track question asked event
      identifyUserFromObject(user);
      const startTime = Date.now();
      captureEvent("question_asked", {
        chat_id_hash: hashString(chatAppId || ""),
        message_length_bucket:
          inputText.length <= 50
            ? "short"
            : inputText.length <= 200
              ? "medium"
              : "long",
        input_type: "text",
        user_id_hash: hashString(user?.clientId || ""),
        description: "User sends a message in enter question",
      });

      const queryReply = await getChatResponseV2(
        { chatAppId, chatSessionID, chatAppId },
        inputText,
      );

      const responseTime = Date.now() - startTime;

      // Track response received event
      captureEvent("response_received", {
        chat_id_hash: hashString(chatAppId || ""),
        response_type: queryReply.tableData?.length > 0 ? "table" : "text",
        time_to_response_ms: responseTime,
        description: "Agent sends back a response",
      });

      setIsProcessing(false);
      setChatResponse(queryReply);
      updateChatConversation(inputText, queryReply);

      // Update chat session name if backend returned an updated title
      if (queryReply?.updatedSessionTitle) {
        setChatSessionName(queryReply.updatedSessionTitle);
      }
    } catch (error) {
      console.error("Error:", error);
      if (error.response?.status === 404) {
        setIsChatMissing(true);
      } else if (error.response?.status === 500) {
        showError(
          error.response?.data?.detail ||
            "Something went wrong. Please try again.",
        );
      } else {
        showError("An error occurred. Please try again later.");
      }
      setIsProcessing(false);
    }
  };

  const updateChatConversation = (inputText, response) => {
    if (isChatMissing) return;
    console.log("response", response);
    const newHistoryEntry = {
      query: inputText,
      response: response.response,
      isResponseCopied: false,
      showContext: false,
      contexts: response.context,
      showTable: false,
      tableData: response.tableData || [],
    };
    console.log("new history", newHistoryEntry);
    if (chatConversation.length === 0) {
      setFirstQuery(true);
    } else {
      setFirstQuery(false);
    }
    setChatConversation((prev) => [...prev, newHistoryEntry]);
  };

  if (isChatMissing) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Chat App Not Found
          </h1>
          <p className="text-gray-600">Please check the URL and try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={"flex flex-col h-full w-full overflow-hidden"}
      style={{ backgroundColor: "#F4F9FE" }}
    >
      <div
        ref={conversationRef}
        className="flex-1 overflow-y-auto flex flex-col gap-1.5 px-[20px] py-[8px] min-w-0"
        style={{
          scrollbarWidth: "auto",
          scrollbarColor: "#CBD5E1 #F1F5F9",
          backgroundColor: "#F4F9FE",
        }}
      >
        {chatConversation.map((historyEntry, index) => {
          return (
            <div key={index} className={"flex flex-col gap-2 min-w-0"}>
              <div
                className={
                  "user-query flex flex-row-reverse items-start gap-2 min-w-0"
                }
              >
                {/* <NewAvatar title={user?.fullName} /> */}
                <div className="bg-white p-1 rounded-full">
                  <Image
                    src={"/assets/chat/userIcon.svg"}
                    width={"20"}
                    height={"20"}
                    alt={"Avatar"}
                  />
                </div>
                <div className="inline-block bg-blue-600 text-white text-xs py-[8px] px-[12px] rounded-[8px] ml-12 break-words whitespace-pre-wrap max-w-[85%] overflow-hidden">
                  {historyEntry.query}
                </div>
              </div>
              <div
                className={
                  "query-response flex gap-2 items-start max-w-[85%] min-w-0"
                }
              >
                <div className="bg-white p-1 rounded-full">
                  <Image
                    src={"/assets/chat/AIbot.svg"}
                    className="rounded-full"
                    width={20}
                    height={20}
                    alt="Avatar"
                  />
                </div>
                <div className={"flex flex-col flex-1 min-w-0"}>
                  <div
                    className="bg-white text-black text-xs leading-4 text-justify py-[8px] px-[12px] break-words rounded-[8px] whitespace-pre-wrap overflow-hidden"
                    style={{
                      boxShadow: "none",
                    }}
                  >
                    {historyEntry.response?.length > 1 ? (
                      <ul className="list-disc pl-4">
                        {historyEntry.response.map((item, idx) => (
                          <li key={idx}>
                            {containsGraphData(item.response) ? (
                              <div>
                                {extractTextBeforeGraph(item.response) && (
                                  <div className="mb-4">
                                    <MarkdownViewer
                                      mdText={extractTextBeforeGraph(
                                        item.response,
                                      )}
                                    />
                                  </div>
                                )}
                                <GraphResponseComponent
                                  responseText={item.response}
                                />
                              </div>
                            ) : (
                              <MarkdownViewer mdText={item.response} />
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <>
                        {containsGraphData(
                          historyEntry.response[0].response,
                        ) ? (
                          <div>
                            {extractTextBeforeGraph(
                              historyEntry.response[0].response,
                            ) && (
                              <div className="mb-4">
                                <MarkdownViewer
                                  mdText={extractTextBeforeGraph(
                                    historyEntry.response[0].response,
                                  )}
                                />
                              </div>
                            )}
                            <GraphResponseComponent
                              responseText={historyEntry.response[0].response}
                            />
                          </div>
                        ) : (
                          <MarkdownViewer
                            mdText={
                              historyEntry.response[0].response ||
                              "No response available"
                            }
                          />
                        )}
                      </>
                    )}
                  </div>
                  {/* <div className="text-gray-400 text-xs mt-1 ml-3">
                    {new Date().toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div> */}
                  {historyEntry.showContext && (
                    <div ref={(el) => (contextElementRefs.current[index] = el)}>
                      <ChatSource contexts={historyEntry.contexts} />
                    </div>
                  )}
                  {historyEntry.showTable && (
                    <div ref={(el) => (tableElementRefs.current[index] = el)}>
                      <SqlDatatableComponent
                        tableData={historyEntry.tableData}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {isProcessing && (
          <div className={"flex flex-col gap-2 w-full min-w-0"}>
            <div
              className={
                "user-query flex flex-row-reverse items-start gap-2 min-w-0"
              }
            >
              <div className="bg-white p-1 rounded-full">
                <Image
                  src={"/assets/chat/userIcon.svg"}
                  width={"20"}
                  height={"20"}
                  alt={"Avatar"}
                />
              </div>
              <div
                className={
                  "inline-block bg-blue-600 text-white text-xs py-[8px] px-[12px] rounded-[8px] ml-12 break-words whitespace-pre-wrap max-w-[85%] overflow-hidden"
                }
              >
                {lastQueryInput}
              </div>
            </div>
            <div
              className={
                "query-response flex gap-2 items-start max-w-[85%] min-w-0"
              }
            >
              <div className="bg-white p-1 rounded-full">
                <Image
                  src={"/assets/chat/AIbot.svg"}
                  width={"20"}
                  height={"20"}
                  alt={"Avatar"}
                />
              </div>
              <div className={"flex flex-col flex-1 min-w-0"}>
                <div
                  className={
                    "bg-white text-black text-xs leading-4 text-justify py-[8px] px-[12px] break-words rounded-[8px] whitespace-pre-wrap overflow-hidden"
                  }
                >
                  <ThinkingIndicator isProcessing={isProcessing} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <div
        className="max-w-[calc(100%)] flex flex-col items-center gap-1 px-[24px] pt-2 pb-1"
        style={{ backgroundColor: "#F4F9FE" }}
      >
        <div className="w-full flex items-center gap-2">
          <div className="border border-solid border-gray-300 relative flex-1 flex items-center px-2 py-0.5 bg-white rounded-[8px] shadow-sm">
            {isClient ? (
              <textarea
                ref={inputTextAreaRef}
                disabled={isProcessing}
                placeholder="Type your question about the data..."
                onChange={handleTextInputChange}
                onKeyDown={handleEnterKey}
                value={queryInput}
                className="w-full text-sm text-gray-800 bg-transparent px-2 py-1 rounded-[8px] focus:outline-none resize-none overflow-y-auto flex-grow placeholder-gray-500"
                style={{
                  whiteSpace: "pre-wrap",
                  lineHeight: "12px",
                  minHeight: "16px",
                  maxHeight: "32px",
                }}
              />
            ) : (
              <div className="w-full text-sm text-gray-800 bg-transparent px-2 py-1 rounded-[8px] flex-grow placeholder-gray-500 min-h-[16px] max-h-[32px] flex items-center">
                <span className="text-gray-500">
                  Type your question about the data...
                </span>
              </div>
            )}
          </div>
          {isClient ? (
            <button
              disabled={queryInput.trim() === "" || isProcessing}
              onClick={initiateChat}
              className={`flex items-center justify-center w-8 h-8 rounded-[6px] transition-all ${
                queryInput.trim() === "" || isProcessing
                  ? "opacity-50 cursor-not-allowed bg-[#2563EB]"
                  : "bg-[#2563EB] cursor-pointer"
              }`}
            >
              <Image
                src="/assets/chat/send.svg"
                alt="Send"
                width={25}
                height={25}
              />
            </button>
          ) : (
            <div className="flex items-center justify-center w-8 h-8 rounded-[6px] opacity-50">
              <div className="w-6 h-6 bg-blue-600 rounded"></div>
            </div>
          )}
        </div>
        <div className="text-gray-400 text-xs text-center">
          Press Enter to send, Shift + Enter for new line
        </div>
      </div>
    </div>
  );
};
export default ChatBoxComponentV2;
