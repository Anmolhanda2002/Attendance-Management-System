import React, { Suspense, useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";
import { CSpinner, useColorModes } from "@coreui/react";
import "./scss/style.scss";
import { useDispatch } from "react-redux";
import Admin from "./layout/Admin";
import PrivateRoute from "./privatePages/Privaterouting";
import UnauthorizedPage from "./privatePages/Unauthorized";
import Forgetpassword from "./views/pages/ForgetPasswordlogin/Forgetpassword";
import Confirmpassword from "./views/pages/ForgetPasswordlogin/Confirmpassword";
import DefaultLayout from "./layout/DefaultLayout";
import HRLayout from "../src/layout/HRLayout";
import { RequestFCMToken } from "./FirebaseUtils/Firebase";
import { fetchAndSetIp } from "./utils/fetchAndSetIp";
const Login = React.lazy(() => import("./views/pages/login/Login"));
// const Register = React.lazy(() => import("./views/pages/register/Register"));
const Page404 = React.lazy(() => import("./views/pages/page404/Page404"));
const Page500 = React.lazy(() => import("./views/pages/page500/Page500"));
const EmployeeLayout = React.lazy(() => import("./layout/Employeelayout"));

import "../src/scss/css/ADDDepartment&Designation.css";
import "../src/scss/css/button.css";
import "../src/scss/css/HeaderDiv.css";
import "../src/scss/css/MultiForm.css";
import "../src/scss/css/SingleForm.css";
import "../src/scss/css/table.css";
import axiosInstance from "./components/utils/AxiosIntance";

const App = () => {
  const theme = useSelector((state) => state.theme);
  const { isColorModeSet, setColorMode } = useColorModes("paneltheme");
  const storedTheme = useSelector((state) => state.theme);
  const [fcmToken, setfcmToken] = useState(null);

  // RequestFCMToken().then(token => console.log("FCM Token:", token));

  useEffect(() => {
    const fectchFcMtoken = async () => {
      const fcmtoken = await RequestFCMToken();
      setfcmToken(fcmtoken);
      // console.log(fcmToken)
    };
    fectchFcMtoken();
  });

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const theme = urlParams.get("theme")?.match(/^[A-Za-z0-9\s]+/)?.[0];

    if (theme) {
      setColorMode(theme);
    } else if (!isColorModeSet()) {
      setColorMode(storedTheme);
    }
  }, [isColorModeSet, setColorMode, storedTheme]);

  const dispatch = useDispatch();

  useEffect(() => {
    const savedTheme = localStorage.getItem("paneltheme") || "light";
    dispatch({ type: "set", theme: savedTheme });
  }, [dispatch]);

  useEffect(() => {
    fetchAndSetIp();
  }, []);

  useEffect(() => {
    document.body.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    const id = localStorage.getItem("id");
    const role = localStorage.getItem("role");

    if (id && role) {
      axiosInstance
        .get("/admin/checkAuthenticateUser", {
          params: { id, role },
        })
        .then((res) => {
          // console.log("✅ Authorized:", res.data);
          // Continue normal flow
        })
        .catch((err) => {
          console.error("⛔ Unauthorized:", err.response?.data);

          if (err.response?.status === 401) {
            // Clear localStorage on unauthorized
            localStorage.removeItem("id");
            localStorage.removeItem("role");

            // Or wipe everything:
            // localStorage.clear();

            console.log("🔑 Cleared localStorage due to unauthorized access.");
          } else {
            // Optional: handle other errors
            console.error("Something else went wrong!");
          }
        });
    } else {
      // Optional: handle missing id/role too
      console.warn("No id/role found in localStorage.");
    }
  }, []);

     
  return (
    <BrowserRouter>
      <Suspense
      // fallback={
      //   <div className="pt-3 text-center">
      //     <CSpinner color="primary" variant="grow" />
      //   </div>
      // }
      >
        <Routes>
          <Route path="*" name="default" element={<DefaultLayout />} />
          <Route path="/404" name="Page 404" element={<Page404 />} />
          <Route path="/" name="Login Page" element={<Login />} />
          <Route path="/build" name="Login Page" element={<Login />} />
          <Route path="/login" name="Login Page" element={<Login />} />
          <Route
            path="/forgetpassword"
            name="Forget Password"
            element={<Forgetpassword />}
          />

          <Route path="/500" name="Page 500" element={<Page500 />} />
          <Route
            path="/user/employee"
            element={
              <PrivateRoute
                element={EmployeeLayout}
                allowedRoles={["Employee", "TeamLeader", "Manager"]}
              />
            }
          />
          <Route
            path="/user/hr"
            element={<PrivateRoute element={HRLayout} allowedRoles={["HR"]} />}
          />
          <Route
            path="/user/admin"
            element={<PrivateRoute element={Admin} allowedRoles={["Admin"]} />}
          />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route
            path="/confirmpassword"
            name="Confirm Password"
            element={<Confirmpassword />}
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
