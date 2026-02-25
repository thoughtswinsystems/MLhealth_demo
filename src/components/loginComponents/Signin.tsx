"use client";
import React, { useEffect, useState } from "react";
// Removed unused imports: bgimage, icon, Image
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, SubmitHandler } from "react-hook-form";
import { Button } from "../ui/button";
import { useUser } from "@/context_api/userContext";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import { Input } from "../ui/input";
import { useRouter, useSearchParams } from "next/navigation";
import { checkForFirstTime, verifyMailId, loginApi } from "@/api/login";
import { showError, showSuccess } from "@/utils/toastUtils";
// import { ForgotPasswordLink } from "@/components/loginComponents/ForgotPassword";
import { decodeToken } from "@/components/utility/decodeJwtToken";
import { constants } from "@/lib/constants";
import { removeCookie, setCookie } from "@/utils/cookieHelper";
import PageLoader from "@/components/ui/pageLoader";
import { LoginResponse, UserLoginSchema, UserLoginType } from "@/types/Users";
import Image from "next/image";
// Removed unused import: ERROR_MSG
import {
  identifyUserFromObject,
  hashString,
  captureEvent,
} from "@/utils/posthogUtils";

import brandLogo from "@/assets/icons/BrandLogo.svg";

const Signin: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const router = useRouter();
  const { setUser } = useUser();
  const searchParams = useSearchParams();

  const form = useForm<UserLoginType>({
    resolver: zodResolver(UserLoginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const loginWithLoginRadius = async (
    payload: { vtoken?: string },
    action: "verifyEmail" | "login",
  ) => {
    setLoading(true);
    let firstTimeUser = false;
    let access_token = "";
    removeCookie(constants.AUTH_TOKEN);
    removeCookie(constants.REFRESH_TOKEN);
    removeCookie(constants.JWT_TOKEN);

    try {
      const response = await verifyMailId(payload);

      if (response?.status === 200) {
        access_token = response?.data?.access_token;
        setCookie(constants.AUTH_TOKEN, access_token);
        // setCookie(constants.REFRESH_TOKEN, refresh_token);
        const res = await checkForFirstTime({ email: response?.data?.email });
        firstTimeUser = res?.data?.IsPasswordResetRequired;
        if (firstTimeUser) {
          removeCookie(constants.AUTH_TOKEN);
          sessionStorage.setItem(constants.AUTH_TOKEN, access_token);
          router.push("/reset-password");
          return;
        }
      }
    } catch (error: unknown) {
      setLoading(false);
      setPageLoading(false);
      const errorMessage =
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response &&
        error.response.data &&
        typeof error.response.data === "object" &&
        "detail" in error.response.data
          ? (error.response.data.detail as string)
          : "Login failed";
      if (action === "verifyEmail") {
        console.log("error in verify email", error);
        showError(errorMessage);
      } else {
        showError(errorMessage);
      }
    }
  };

  useEffect(() => {
    if (searchParams.size && searchParams.get("vtoken")) {
      const vtoken = searchParams.get("vtoken");
      const payload = { vtoken: vtoken || undefined };
      if (vtoken) {
        loginWithLoginRadius(payload, "verifyEmail");
      }
    } else {
      setPageLoading(false);
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const redirectToDashboard = (jwtToken: string) => {
    const userDetails = decodeToken(jwtToken);
    // console
    setUser(userDetails);
    localStorage.setItem(constants.USER, JSON.stringify(userDetails));

    // Track login success event
    identifyUserFromObject(userDetails);
    captureEvent("login_success", {
      user_id_hash: hashString(userDetails?.clientId || ""),
      login_method: "email_password",
      org_id_hash: hashString(userDetails?.orgId || ""),
      description: "Login completed",
    });

    // Redirect to workspace page instead of directly to chat app
    router.push("/workspace");
    showSuccess("Login successful");
  };

  const mfaLogin: SubmitHandler<UserLoginType> = async (values) => {
    setLoading(true);
    removeCookie(constants.AUTH_TOKEN);
    removeCookie(constants.REFRESH_TOKEN);
    removeCookie(constants.JWT_TOKEN);
    localStorage.removeItem(constants.USER);
    try {
      const response: LoginResponse = await loginApi(values);
      setLoading(false);
      // Removed sensitive login response logging for security
      if (
        !response.isMfaEnabled &&
        response.FirstLogin &&
        !response.jwt_token
      ) {
        sessionStorage.setItem(constants.AUTH_TOKEN, response.access_token);
        router.push("/reset-password");
        return;
      }
      if (!response.isMfaEnabled) {
        setCookie(constants.AUTH_TOKEN, response.access_token);
        setCookie(constants.REFRESH_TOKEN, response.refresh_token);
        setCookie(constants.JWT_TOKEN, response.jwt_token || "");

        redirectToDashboard(response.jwt_token || "");
      } else {
        sessionStorage.setItem(constants.AUTH_TOKEN, response.access_token);
        if (response.QrCode && response.QrCode != "null")
          sessionStorage.setItem("qrCode", response.QrCode);
        if (
          response.secondFactorAuthenticationToken &&
          response.secondFactorAuthenticationToken != "null"
        )
          sessionStorage.setItem(
            "secondFactorAuthenticationToken",
            response.secondFactorAuthenticationToken,
          );
        router.push("/authenticator-setup");
      }
    } catch (error: unknown) {
      setLoading(false);
      console.log("error in login", error);
      const errorMessage =
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response &&
        error.response.data &&
        typeof error.response.data === "object" &&
        "detail" in error.response.data
          ? (error.response.data.detail as string)
          : "Login failed";
      showError(errorMessage);
    }
  };

  return (
    <>
      {pageLoading && <PageLoader />}
      {!pageLoading && (
        <div className="min-h-screen w-full bg-gradient-to-b from-blue-600 via-blue-500 via-blue-400 to-cyan-400 flex flex-col p-4">
          {/* Main Container */}
          <div className="flex-1 flex items-center justify-center">
            <div className="w-full max-w-md">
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

              {/* Login Form */}
              <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-[12px] p-6 lg:p-8 shadow-lg">
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(mfaLogin)}
                    className="space-y-6"
                  >
                    {/* Username Field */}
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-medium text-base lg:text-lg block mb-3">
                            Username or Email ID
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="Loisbecket@gmail.com"
                              className="h-12 lg:h-14 px-4 border-0 rouunded-[8px] bg-white bg-opacity-90 backdrop-blur-sm text-gray-800 placeholder-gray-500 focus:ring-2 focus:ring-white focus:bg-opacity-100 transition-all text-base lg:text-lg font-medium"
                              {...field}
                              onChange={(e) =>
                                field.onChange(e.target.value.trim())
                              }
                            />
                          </FormControl>
                          <FormMessage className="text-yellow-200 text-sm mt-2" />
                        </FormItem>
                      )}
                    />

                    {/* Password Field */}
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white font-medium text-base lg:text-lg block mb-3">
                            Password
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="*******"
                              className="h-12 lg:h-14 px-4 border-0 rounded-[8px] bg-white bg-opacity-90 backdrop-blur-sm text-gray-800 placeholder-gray-500 focus:ring-2 focus:ring-white focus:bg-opacity-100 transition-all text-base lg:text-lg font-medium"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage className="text-yellow-200 text-sm mt-2" />
                        </FormItem>
                      )}
                    />

                    {/* Forgot Password */}
                    <div className="text-right">
                      <a
                        href="#"
                        className="text-white hover:text-blue-100 transition-colors text-base lg:text-lg underline"
                      >
                        Forgot Password?
                      </a>
                    </div>

                    {/* Sign In Button */}
                    <Button
                      type="submit"
                      className="w-full h-12 lg:h-14 bg-blue-600 hover:bg-blue-700 text-white font-semibold rouunded-[8px] transition-colors duration-200 text-base lg:text-lg shadow-lg"
                      disabled={loading}
                    >
                      {loading ? (
                        <div className="flex items-center gap-3">
                          <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                          Signing in...
                        </div>
                      ) : (
                        "Sign In"
                      )}
                    </Button>
                  </form>
                </Form>
              </div>
            </div>
          </div>

          {/* Footer Logos - Sticky to bottom on mobile */}
          <div className="flex justify-center items-center space-x-6 mt-4 lg:mt-8 pb-4">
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
          {/* Background decorative elements with SVG */}
          <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
            {/* SVG Background */}
            <div className="absolute inset-0 opacity-30"></div>

            {/* Additional gradient overlay for better readability */}
            <div className="absolute inset-0 bg-gradient-to-b from-blue-500/20 via-transparent to-cyan-400/20"></div>
          </div>
        </div>
      )}
    </>
  );
};

export default Signin;
