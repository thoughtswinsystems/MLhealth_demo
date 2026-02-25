"use client";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { showError, showSuccess } from "@/utils/toastUtils";
import { useChat } from "@/context_api/chatContext";
import { getChatAppById, getChatHistory, getChatResponse } from "@/api/chatApp";
import { ChatSource } from "@/components/chat-app/chatSource.jsx";
import { constants } from "@/lib/constants";
import SqlDatatable from "@/components/chat-app/sqlDatatable.jsx";
import PlotlyGraphComponent from "@/components/chat-app/plotlyGraph.jsx";
import { MarkdownViewer } from "@/components/ui/markdown-viewer";
import { MAX_QUERY_LENGTH } from "@/lib/file-constants";
import { useUser } from "@/context_api/userContext";
import NewAvatar from "../ui/newAvatar";

const ChatBoxComponent = () => {
  const [query, setQuery] = useState("");
  const [lastQuery, setLastQuery] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [isChatNotFound, setIsChatNotFound] = useState(false);
  const divRef = useRef(null);
  const isInteractingWithPlot = useRef(false);
  const observerRef = useRef(null);
  const textareaRef = useRef(null);
  const { user } = useUser();

  const {
    chatSessionID,
    chatSessionName,
    setChatResponse,
    setChatSource,
    chatAppId,
    setFirstQuery,
    setChatAppName,
    chatAppType,
    setChatAppType,
    isLoading,
    setIsLoading,
  } = useChat();

  useEffect(() => {
    if (chatAppId) {
      getChatApp(chatAppId);
    } else {
      console.log("Skipping getChatApp - missing chatAppId or workspaceId");
      // Set loading to false if chatAppId is not available
      setIsLoading(false);
    }
  }, [chatAppId, getChatApp]);

  // Consolidated useEffect for handling chat session changes
  useEffect(() => {
    if (chatSessionID && chatAppType) {
      getChatSessionHistory();
    } else {
      // Clear chat history when no session is selected
      setChatHistory([]);
      setFirstQuery(false);
      setIsLoading(false); // Set loading to false if conditions are not met
    }
  }, [chatSessionID, chatAppType, getChatSessionHistory, setFirstQuery]);

  useEffect(() => {
    const scrollToBottom = () => {
      if (divRef.current && !isHoveringPlot.current) {
        divRef.current.scrollTo({
          top: divRef.current.scrollHeight,
          behavior: "smooth",
        });
      } else {
        console.log("🚫 Skipping scroll because mouse is on plot");
      }
    };

    scrollToBottom();

    const observer = new MutationObserver(scrollToBottom);

    if (divRef.current) {
      observer.observe(divRef.current, {
        childList: true,
        subtree: true,
      });
      observerRef.current = observer;
    }

    return () => {
      observer.disconnect();
    };
  }, [chatHistory, lastQuery]);

  const handleCopy = async (selectedIndex) => {
    if (chatHistory[selectedIndex].isResponseCopied) return; // Prevent multiple clicks
    try {
      const scrollPosition = divRef.current.scrollTop;
      const newChatHistory = chatHistory.map((item, index) =>
        selectedIndex === index
          ? { ...item, isResponseCopied: !item.isResponseCopied }
          : item,
      );
      setChatHistory(newChatHistory);
      await navigator.clipboard.writeText(chatHistory[selectedIndex].response);
      showSuccess("Copied to clipboard!");
      divRef.current.scrollTop = scrollPosition;
      setTimeout(() => {
        setChatHistory((prevItems) =>
          prevItems.map((item, index) =>
            selectedIndex === index
              ? { ...item, isResponseCopied: false }
              : item,
          ),
        );
      }, 6000);
    } catch (err) {
      console.log("Failed to copy!", err);
    }
  };

  const validateQueryLength = (inputText) => {
    if (inputText.length > MAX_QUERY_LENGTH) {
      showError(`The input you submitted was too long.`);
      return false;
    }
    return true;
  };

  const showContext = (selectedIndex) => {
    setChatHistory((prevItems) =>
      prevItems.map((item, index) => {
        if (selectedIndex === index) {
          return { ...item, showContext: !item.showContext };
        }
        return item;
      }),
    );
  };

  const getChatSessionHistory = async () => {
    const res = await getChatHistory(chatAppId, chatSessionID);
    const histories = res.items.map((r) => {
      if (chatAppType === constants.UNSTRUCTURED_CHAT_APP) {
        return {
          query: r.user_query,
          response: r.llm_response,
          contexts: [],
          isResponseCopied: false,
          showContext: false,
          isSql: false,
        };
      } else if (constants.SQL_CHAT_APP === chatAppType) {
        const sqlResponse = JSON.parse(r.llm_response);
        try {
          console.log(sqlResponse);
          return {
            query: r.user_query,
            tableData: JSON.parse(sqlResponse.answer) || [],
            graphPlot:
              sqlResponse?.plotly_figure &&
              JSON.parse(sqlResponse.plotly_figure),
            sqlGeneratedQuery: sqlResponse.generated_sql,
            isResponseCopied: false,
            showGraph: false,
            isSql: true,
          };
        } catch (e) {
          console.error(e);
          return {
            query: r.user_query,
            response: sqlResponse.answer,
            showContext: false,
            isSql: false,
          };
        }
      }
    });
    console.log(histories);
    setChatHistory(histories);
    setIsLoading(false); // Set loading to false after chat history is loaded
  };

  const getChatApp = async (chatAppId) => {
    if (chatAppId) {
      try {
        // bug on backend as no workspace id check is implemented
        const response = await getChatAppById(chatAppId, chatAppId);
        setChatAppType(response?.chat_app_type);
        setChatAppName(response?.name);
        setIsLoading(false); // Set loading to false once chat app data is fetched
      } catch (error) {
        console.error(
          "Error fetching chat app:",
          error.response?.data || error.message,
        );
        setIsChatNotFound(true);
        setIsLoading(false); // Set loading to false even on error
      }
    }
  };

  const inputTextChangeHandler = (event) => {
    setQuery(event.target.value);
  };

  const queryEnterHandler = (event) => {
    if (event.key === "Enter" && query.trim() !== "" && !isChatNotFound) {
      event.preventDefault(); // Prevent default behavior (new line)

      if (!validateQueryLength(query)) {
        return;
      }

      getQueryResponse(query, false); // Call backend API
    }
  };

  const chatWithBot = () => {
    if (query.trim() === "" || isChatNotFound) return;

    if (!validateQueryLength(query)) {
      return;
    }

    getQueryResponse(query, false);
  };

  const isHoveringPlot = useRef(false);
  useEffect(() => {
    const container = divRef.current;
    if (!container) return;

    const handleMouseMove = (e) => {
      const target = e.target;
      const isOnPlot = !!target.closest(".js-plotly-plot");

      if (isOnPlot && !isHoveringPlot.current) {
        isHoveringPlot.current = true;
      } else if (!isOnPlot && isHoveringPlot.current) {
        isHoveringPlot.current = false;
      }
    };

    container.addEventListener("mousemove", handleMouseMove);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  const resetResponse = () => {
    setQueryResponse(null);
    setChatResponse(null);
    setChatSource(null);
    setQuery("");
    setChatHistory([]);
    setFirstQuery(false);
  };

  const clearChatHistory = () => {
    setChatHistory([]);
    setFirstQuery(false);
    setQuery("");
    setLastQuery("");
  };

  // Function to call the backend API
  const getQueryResponse = async (inputText, isAudio) => {
    if (isChatNotFound) return;

    if (!validateQueryLength(inputText)) {
      return;
    }

    try {
      setIsLoading(true);
      setLastQuery(inputText);
      setQuery("");
      const queryResponse = await getChatResponse(
        { chatAppId, chatSessionID },
        inputText,
      );
      setIsLoading(false);
      setChatResponse(queryResponse);
      updateChatHistory(inputText, queryResponse);
    } catch (error) {
      console.error("Error:", error);
      if (error.response?.status === 404) {
        setIsChatNotFound(true);
      } else if (error.response?.status === 500) {
        showError(
          error.response?.data?.detail ||
            "Something went wrong. Please try again.",
        );
      } else {
        showError("An error occurred. Please try again later.");
      }
      setIsLoading(false);
    }
  };

  const updateChatHistory = (inputText, response) => {
    if (isChatNotFound) return;

    let newHistory;
    if (chatAppType === constants.UNSTRUCTURED_CHAT_APP) {
      newHistory = {
        query: inputText,
        response: response.response,
        contexts: response.contexts,
        isResponseCopied: false,
        showContext: false,
        isSql: false,
      };
    } else {
      console.log(response);
      try {
        newHistory = {
          query: inputText,
          tableData: JSON.parse(response.response) || [],
          graphPlot: response?.plotGraph && JSON.parse(response.plotGraph),
          sqlGeneratedQuery: response.sqlQuery,
          isResponseCopied: false,
          showGraph: false,
          isSql: true,
        };
      } catch (e) {
        console.error(e);
        newHistory = {
          query: inputText,
          response: response.response,
          showContext: false,
          isSql: false,
        };
      }
    }
    if (chatHistory.length === 0) {
      setFirstQuery(true);
    } else {
      setFirstQuery(false);
    }
    setChatHistory((prev) => [...prev, newHistory]);
  };

  if (isChatNotFound) {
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
      className="flex flex-col h-full"
      style={{ backgroundColor: "#F4F9FE" }}
    >
      {/* Chat Messages Scrollable Area */}
      <div
        ref={divRef}
        className="flex-1 overflow-y-auto flex flex-col gap-1.5 px-[20px] py-[8px]"
        style={{
          scrollbarWidth: "auto",
          scrollbarColor: "#CBD5E1 #F1F5F9",
          backgroundColor: "#F4F9FE",
        }}
      >
        {chatHistory.map((history, index) => (
          <div key={index} className="flex flex-col gap-2">
            {/* User Query */}
            <div className="user-query flex flex-row-reverse items-start gap-2">
              <NewAvatar title={user?.fullName} />
              <div className="inline-block bg-blue-600 text-white text-xs py-[8px] px-[12px] rounded-[8px] ml-12 break-all whitespace-pre-wrap max-w-[85%]">
                {history.query}
              </div>
            </div>

            {/* Bot Response */}
            <div className="query-response flex gap-2 items-start max-w-[85%]">
              <div className="bg-blue-500 p-1 rounded-full">
                <Image
                  src="/assets/chat/AIbot.svg"
                  className="rounded-full"
                  width={40}
                  height={40}
                  alt="Avatar"
                />
              </div>
              <div className="flex flex-col">
                {/* Markdown / SQL / Plotly */}
                {!history.isSql && (
                  <div
                    className="bg-gray-800 text-white text-xs leading-4 text-justify py-[8px] px-[12px] rounded-[8px] "
                    style={{
                      border: "1px solid #374151",
                      boxShadow: "none",
                    }}
                  >
                    <MarkdownViewer mdText={history.response} />
                  </div>
                )}

                {/* <div className="text-gray-400 text-xs mt-1 ml-3">
                  {new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div> */}

                {history.isSql && (
                  <div className="mb-2">
                    <SqlDatatable tableData={history.tableData || []} />
                  </div>
                )}

                {history.graphPlot && (
                  <PlotlyGraphComponent chartData={history.graphPlot} />
                )}

                {/* Context */}
                {history.showContext && (
                  <ChatSource contexts={history.contexts} />
                )}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex flex-col gap-2 w-full">
            <div className="user-query flex flex-row-reverse items-start gap-2">
              <NewAvatar title={user?.fullName} />
              <div className="bg-[#374AF1] text-white p-4 rounded-[16px]">
                {lastQuery}
              </div>
            </div>
            <div className="query-response flex gap-2 items-start">
              <div className="bg-blue-500 p-1 rounded-full">
                <Image
                  src="/assets/chat/AIbot.svg"
                  width={40}
                  height={40}
                  alt="Avatar"
                />
              </div>
              <div className="flex flex-col">
                {/* <span className="font-semibold">System</span> */}
                <div className="bg-white text-[#475569] leading-6 text-justify p-5 rounded-3xl">
                  Loading...
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div
        className="max-w-[calc(100%)] flex flex-col items-center gap-1 px-[24px] pt-2 pb-1"
        style={{ backgroundColor: "#F4F9FE" }}
      >
        <div className="border border-solid border-gray-300 relative w-full flex items-center px-2 py-0.5 bg-white rounded-[8px] shadow-sm">
          <textarea
            ref={textareaRef}
            disabled={isLoading}
            placeholder="Type your question about the data..."
            onChange={inputTextChangeHandler}
            onKeyDown={queryEnterHandler}
            value={query}
            className="w-full text-sm text-gray-800 bg-transparent px-2 py-1 rounded-[8px] focus:outline-none resize-none overflow-y-auto flex-grow placeholder-gray-500"
            style={{
              minHeight: "16px",
              maxHeight: "32px",
              whiteSpace: "pre-wrap",
              lineHeight: "12px",
            }}
          />

          <button
            disabled={query.trim() === "" || isLoading}
            onClick={chatWithBot}
            className={`flex items-center justify-center w-8 h-8 bg-blue-700 hover:bg-blue-600 rounded-[6px] transition-all ${
              query.trim() === "" ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            <Image
              src={"/assets/chat/send.svg"}
              alt="Send"
              width={40}
              height={40}
            />
          </button>
        </div>

        <div className="text-[#6B7280] text-sm text-center">
          The bot can make mistakes. Please double check the responses.
        </div>
      </div>
    </div>
  );
};

export default ChatBoxComponent;
