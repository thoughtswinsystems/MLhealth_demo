"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { Plus_Jakarta_Sans } from "next/font/google";
import Image from "next/image";
import { Button } from "@/components/ui/button";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600"],
});

const WorkspacePage = () => {
  const router = useRouter();

  const handleAssistantSelect = (assistantType: string) => {
    if (assistantType === "sarvam") {
      router.push(
        `/chatApp/${process.env.NEXT_PUBLIC_SARVAM_CHAT_APP_ID}?chatAppType=${assistantType}`,
      );
    } else if (assistantType === "bharatgen") {
      router.push(
        `/chatApp/${process.env.NEXT_PUBLIC_BHARATGEN_CHAT_APP_ID}?chatAppType=${assistantType}`,
      );
    }
  };

  return (
    <div
      className={`min-h-screen w-full bg-gradient-to-b from-blue-600 via-blue-500 via-blue-400 to-cyan-400 flex flex-col p-4 ${plusJakartaSans.className}`}
    >
      {/* Main Container */}
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-4xl">
          {/* Header Section */}
          <div className="text-center flex items-center justify-center text-white mb-6 lg:mb-12">
            <Image
              src="/assets/chat/headerLogo.svg"
              alt="Amplifi Logo"
              width={300}
              height={32}
              className="fill-current w-[220px] h-auto sm:w-[300px]"
            />
          </div>

          {/* English Subtitle */}
          <p className="text-xl text-white mb-12 opacity-90 text-center">
            Choose the Assistant You'd Like to Chat With
          </p>

          {/* Assistant Selection Cards */}
          <div className="grid grid-cols-1 gap-6 lg:gap-8 mb-8 justify-center">
            {/* Sarvam AI */}
            <button
              onClick={() => handleAssistantSelect("sarvam")}
              className="w-full max-w-md mx-auto bg-white bg-opacity-20 backdrop-blur-sm rounded-[12px] p-8 lg:p-12 shadow-lg hover:bg-opacity-30 transition-all duration-300 hover:scale-105"
              style={{ height: "202px" }}
            >
              <div className="text-center">
                <h3 className="text-xl lg:text-2xl font-semibold text-white mb-2">
                  Sarvam AI
                </h3>
              </div>
            </button>

            {/* BharatGen
            <button
              onClick={() => handleAssistantSelect("bharatgen")}
              className="w-full bg-white bg-opacity-20 backdrop-blur-sm rounded-[12px] p-8 lg:p-12 shadow-lg hover:bg-opacity-30 transition-all duration-300 hover:scale-105"
              style={{ height: "202px" }}
            >
              <div className="text-center">
                <h3 className="text-xl lg:text-2xl font-semibold text-white mb-2">
                  BharatGen
                </h3>
              </div>
            </button> */}
          </div>
        </div>
      </div>

      {/* Footer Section */}
      <div className="flex items-center justify-center gap-8 pb-4">
        <div className="text-white">
          <Image
            src="/assets/chat/amplifiLogo.svg"
            alt="Amplifi Logo"
            width={100}
            height={32}
            className="fill-current"
          />
        </div>
        <div className="text-white">
          <Image
            src="/assets/chat/tws_logo.svg"
            alt="ThoughtsWin Logo"
            width={140}
            height={32}
            className="fill-current"
          />
        </div>
      </div>

      {/* Background decorative elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        {/* SVG Background */}
        <div className="absolute inset-0 opacity-30"></div>

        {/* Additional gradient overlay for better readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-blue-500/20 via-transparent to-cyan-400/20"></div>
      </div>
    </div>
  );
};

export default WorkspacePage;
