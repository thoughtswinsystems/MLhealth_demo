/* This code snippet is a JavaScript React component that represents a login page. Here's a breakdown
of what it does: */
import Signin from "@/components/loginComponents/Signin";
import React, { Suspense } from "react";

const LoginPage = () => {
  return (
    <div>
      <Suspense fallback={<div>Loading...</div>}>
        <Signin />
      </Suspense>
    </div>
  );
};

export default LoginPage;
