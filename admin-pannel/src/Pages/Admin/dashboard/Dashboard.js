import React, { useEffect, useState } from "react";
import "./Dashobard.css";
import ActiveUser from "../../../assets/myimages/check.png";
import TotalUser from "../../../assets/myimages/group.png";
import LeaveUser from "../../../assets/myimages/leave.png";
import RemoteUser from "../../../assets/myimages/globe.png";
import axiosInstance from "../../../components/utils/AxiosIntance";
import ShowMessage from "../../../utils/Messagebox/ShowMessage";
import Spinner from "../../../utils/Spinner";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { motion } from "framer-motion";
import moment from "moment";
const AdminDashboard = () => {
  const navigate = useNavigate();
  const [alluser, setAllUser] = useState(0);
  const [activeuser, setActiveUser] = useState(0);
  const [counttodaypresent, settodaypresent] = useState(0);
  const [countapproveleave, setcountapproveleave] = useState(0);
  const [remotework, setremotework] = useState(0);
  const [showMessage, setShowMessage] = useState(false);
  const [messageContent, setMessageContent] = useState("");
  const [loading, setloading] = useState(true);
  const theme = useSelector((state) => state.theme);
  const isLogin = localStorage.getItem("islogin") === "true";
  const [upcomingbirthday, setupcomingbirthday] = useState([]);
  const [leavedashboard, setleavedashboard] = useState([]);
  const Role = localStorage.getItem("role");

  
   useEffect(() => {
       document.body.classList.toggle("dark", theme === "dark");
     }, [theme]);
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const totalUsers = await axiosInstance.get(`/user/totaluser`);
        setAllUser(totalUsers.data);
        const activeUsers = await axiosInstance.get(`/user/allactiveuser`);
        setActiveUser(activeUsers.data);
        const todaypresent = await axiosInstance.get(
          `/admin/counttodaypresent`
        );
        settodaypresent(todaypresent.data.count);
        const countApprovedLeaves = await axiosInstance.get(
          `/admin/countapproveleave`
        );
        setcountapproveleave(countApprovedLeaves.data.count);
        // console.log(countApprovedLeaves.data.count);

        // upcoming Birthday
        const upcomingbirthdayresponse = await axiosInstance.get(
          `/admin/getupcomingbirthday`
        );
        const upComingBirthday = upcomingbirthdayresponse.data;

        setupcomingbirthday(upComingBirthday);
        // leave data

        const leaveresponse = await axiosInstance.get(
          "/admin/dashboardLeavedata"
        );
        const leavedata = leaveresponse.data;
        setleavedashboard(leavedata);

        setMessageContent("Data fetched successfully!");
        setShowMessage(true);
      } catch (error) {
        console.log("Error fetching data:", error);
        setMessageContent("Failed to fetch data.");
        setShowMessage(true);
      } finally {
        setloading(false);
      }
    };

    const FetchRemoteWork = async () => {
      try {
        const remote = await axiosInstance.get("/admin/countRemotework");
        setremotework(remote.data.count);
      } catch (error) {}
    };

    const showMessageData = async () => {
      if (!isLogin) return;

      try {
        const response = await axiosInstance.get(
          `/api/message/showmessage/${localStorage.getItem("id")}`
        );
        if (response.data.length > 0) {
          setMessageContent(response.data[0].message);
          setShowMessage(true);
        }
      } catch (error) {
        // console.error("Error fetching messages:", error);
      }
    };

    fetchUserData();
    showMessageData();
    FetchRemoteWork();
  }, [isLogin]);

  const containerVariants = {
    hidden: { opacity: 0, x: -50 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        staggerChildren: 0.2, // Delay each card animation
        duration: 0.6,
      },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  const TotalEmployee = () => {
    if (Role == "Admin") {
      navigate("/allemployee");
    } else if (Role == "HR") {
      navigate("/hremployeeshow");
    }
  };

  const PresentEmployee = () => {
    if (Role == "Admin") {
      navigate("/attendance");
    }else if( Role == "HR") {
      navigate("/hremployeeattendance");
    }
  };

  const TodayLeave = () => {
    if (Role == "Admin") {
    navigate("/attendance?employee=todayleave");}
    else if (Role == "HR") {
      navigate("/hremployeeattendance?employee=todayleave");
    }
  };

  const Remotework = () => {
    if(Role == "Admin"){
    navigate("/allemployee?employee=remote");
    }else if (Role == "HR") { 
      navigate("/hremployeeshow?employee=remote");
    }
  };

  return (
    <div>
      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="dashboard-container">
            {!isLogin && showMessage && (
              <ShowMessage
                message={messageContent}
                onClose={() => setShowMessage(false)}
              />
            )}

            <div className="dashboard-card" onClick={TotalEmployee} style={{ backgroundColor:
          theme === "dark" ? "#2c343e" : "#6260ff",}}>
              <div className="dashboard-card-content">
                <img
                  src={TotalUser}
                  alt="Active Users"
                  className="dashboard-image"
                />
                <div className="dashboard-info">
                  <div className="dashboard-user-number">{activeuser}</div>
                  <div className="dashboard-label">Total Active Employees</div>
                </div>
              </div>
            </div>

            <div className="dashboard-card" onClick={PresentEmployee} style={{ backgroundColor:
          theme === "dark" ? "#2c343e" : "#28a745",}}>
              <div className="dashboard-card-content">
                <img
                  src={ActiveUser}
                  alt="Present"
                  className="dashboard-image"
                />
                <div className="dashboard-info">
                  <div className="dashboard-user-number">
                    {counttodaypresent}
                  </div>
                  <div className="dashboard-label">Today Present Employees</div>
                </div>
              </div>
              <hr style={{ color: "black" }} />
            </div>

            <div className="dashboard-card" onClick={TodayLeave} style={{ backgroundColor:
          theme === "dark" ? "#2c343e" : "#e14f4c",}}>
              <div className="dashboard-card-content">
                <img
                  src={LeaveUser}
                  alt="Leave"
                  className="dashboard-image"
                  style={{ color: "white" }}
                />
                <div className="dashboard-info">
                  <div className="dashboard-user-number">
                    {countapproveleave}
                  </div>
                  <div className="dashboard-label">Today Leave</div>
                </div>
              </div>
            </div>

            <div className="dashboard-card" onClick={Remotework} style={{ backgroundColor:
          theme === "dark" ? "#2c343e" : "#efc702",}}>
              <div className="dashboard-card-content">
                <img
                  src={RemoteUser}
                  alt="Remote Work"
                  className="dashboard-image"
                />
                <div className="dashboard-info">
                  <div className="dashboard-user-number">{remotework}</div>
                  <div className="dashboard-label">Remote Work</div>
                </div>
              </div>
            </div>
          </div>

          <div className="row upcoming-birthday-container">
            {/* Upcoming Birthdays */}
            <div className="col-md-6 mb-3">
              <div className="upcoming-birthday-card">
                <h4 className="upcoming-birthday-title">
                  🎉 This Month Birthdays
                </h4>
                <div className="upcoming-birthday-list">
                  {upcomingbirthday && upcomingbirthday.length > 0 ? (
                    upcomingbirthday.map((upbirt, index) => (
                      <div key={index} className="upcoming-birthday-item">
                        <span>
                          👤 {upbirt.first_name} {upbirt.middle_name}{" "}
                          {upbirt.last_name} ({upbirt.designationDetails.designation_name})
                        </span>
                        <span>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              whiteSpace: "nowrap",
                            }}
                          >
                            <span>
                              📅{" "}
                              {moment(upbirt.date_of_birth).format(
                                "D MMMM YYYY"
                              )}
                            </span>
                          </div>
                        </span>
                      </div>
                    ))
                  ) : (
                    <div style={{ textAlign: "center" }}>
                      No birthday this month
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Leave Data */}
            <div className="col-md-6 mb-3">
              <div className="upcoming-birthday-card">
                <h4 className="upcoming-birthday-title">
                  📆 Leave Data This Month
                </h4>
                <div className="upcoming-birthday-list">
                  {leavedashboard && leavedashboard.length > 0 ? (
                    leavedashboard.map((leave) => (
                      <div key={leave.id} className="upcoming-birthday-item">
                        <span>
                          👤{" "} {leave.userDetails.first_name}{" "}
                          {leave.userDetails?.middle_name}{" "}
                          {leave.userDetails.last_name} (
                          {leave.userDetails.designationDetails?.designation_name})
                        </span>
                        <span>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                              whiteSpace: "nowrap",
                            }}
                          >
                            <span>
                              📅{" "}{moment(leave.start_date).format("D MMMM YYYY")}
                              {leave.end_date !== null && (
                                <>
                                  {" "}
                                  to{" "}
                                  {moment(leave.end_date).format("D MMMM YYYY")}
                                </>
                              )}
                            </span>
                          </div>
                        </span>
                      </div>
                    ))
                  ) : (
                    <div style={{ textAlign: "center" }}>
                      No leaves this month
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
