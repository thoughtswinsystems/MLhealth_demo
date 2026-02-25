import React from "react";

export const ForgotPasswordLink: React.FC = () => {
  return (
    <a
      href="#"
      className="text-sm text-blue-600 hover:text-blue-800 font-medium"
      onClick={(e) => {
        e.preventDefault();
        // Add your forgot password logic here
        console.log("Forgot password clicked");
      }}
    >
      Forgot Password?
    </a>
  );
};
