import React, { useEffect, useRef, useState } from "react";
import { FaCamera } from "react-icons/fa";
import axios from "axios";
import "./detail.css";
import getSwalTheme from "../../../utils/Swaltheme";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../components/utils/AxiosIntance";
import ShowMessage from "../../../utils/Messagebox/ShowMessage";
import Spinner from "../../../utils/Spinner";
import defaultImage from "../../../assets/default.jpeg";
import FemaleImage from "../../../assets/FemaleDefault.jpg";
import BirthdayVedioShow from "./BirthdayVedioShow/BirthdayVedioShow";
import BirthdayVedio from "../../../assets/BirthdayVedio.mp4";
import TimeDiffDisplay from "./TimeDiff";
const convertTo12HourFormat = (time) => {
  if (!time) return "N/A";
  const [hours, minutes, seconds] = time.split(":");
  const parsedHours = parseInt(hours, 10); //========================
  // routes/attendance.js
  const modifier = parsedHours >= 12 ? "PM" : "AM";
  const normalizedHours = parsedHours % 12 || 12;
  return `${normalizedHours}:${minutes}:${seconds} ${modifier}`;
};

const today = new Date().toISOString().split("T")[0];

const Detailemployee = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [logip, setIpAddress] = useState("");
  const [user, setUser] = useState(null);
  const [userAttendance, setUserAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);
  const id = localStorage.getItem("id");
  const [showMessage, setShowMessage] = useState(false);
  const [messageContent, setMessageContent] = useState("");
  const [leavedata, setuserleave] = useState({});
  const Swal = getSwalTheme();
  const [showBirthdayMessage, setBirthdayMessage] = useState(false);
  const [countleavePolicy, setcountLeavePolicy] = useState({});
  const [buttonloading, setbuttonloading] = useState(false);
  const logid = localStorage.getItem("id");
  const asClientLogin = localStorage.getItem("asClientLogin");
  const [adminid, setadminid] = useState("");
  const [admintoken, setadmintoken] = useState("");
  const tokenadmin = localStorage.getItem("admintoken");
  const idadmin = localStorage.getItem("adminid");
  useEffect(() => {
    function AsClientLogin() {
      if (asClientLogin) {
        setadmintoken(tokenadmin);
        setadminid(idadmin);
      }
    }
    AsClientLogin();
  });

  useEffect(() => {
    const fetchPolicyLeave = async () => {
      try {
        const result = await axiosInstance.get(
          `/admin/countleavepolicy/${id}`,
          {}
        );
        setcountLeavePolicy(result.data);
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    };

    fetchPolicyLeave();
  }, [id]);

  // console.log("countleavePolicy", countleavePolicy);
  useEffect(() => {
    const fetchIpAddress = async () => {
      try {
        const response = await axios.get("https://api.ipify.org?format=json");
        setIpAddress(response.data.ip);
      } catch (error) {
        console.error("Error fetching IP address:", error);
      }
    };
    fetchIpAddress();
  }, []);

  const fetchData = async () => {
    try {
      const userResult = await axiosInstance.get(`/api/hr/gethrdata/${id}`);
      setUser(userResult.data.user);
      const user = userResult.data?.user;

      const dateofbirth = user?.date_of_birth;

      if (dateofbirth) {
        // Split the string 'YYYY-MM-DD'
        const dobParts = dateofbirth.split("-");
        const dobMonth = parseInt(dobParts[1], 10); // Month: 1–12
        const dobDay = parseInt(dobParts[2], 10); // Day: 1–31

        // Get today's date parts
        const today = new Date();
        const todayMonth = today.getMonth() + 1; // getMonth() is 0-based
        const todayDay = today.getDate();

        // Compare day & month only
        const isBirthday = dobMonth === todayMonth && dobDay === todayDay;

        setBirthdayMessage(isBirthday);
      } else {
        // If no DOB, set false
        setBirthdayMessage(false);
      }

      // setBirthdayMessage(isBirthday);

      const attendanceResult = await axiosInstance.get(
        `/api/employee/userattendance/${id}`
      );
      setUserAttendance(attendanceResult.data?.attendance);
      setMessageContent("Data fetched successfully!");
      setuserleave(attendanceResult.data?.userleave);
      setShowMessage(true);
      // console.log(attendanceResult.data?.attendance);
    } catch (error) {
      setError("Failed to load data");
      console.error(error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Your session has expired. Please log in again.",
        confirmButtonText: "OK",
      }).then(() => {
        localStorage.clear();
        navigate("/login");
      });
      setMessageContent("Failed to fetch data.");
      setShowMessage(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id, token]);

  useEffect(() => {
    // console.log("🎉 showBirthdayMessage changed to:", showBirthdayMessage);
  }, [showBirthdayMessage]);

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Only allow image files
    const allowedImageTypes = ["image/jpeg", "image/png", "image/jpg"];
    if (!allowedImageTypes.includes(file.type)) {
      Swal.fire({
        icon: "error",
        title: "Invalid File Type",
        text: "Please upload a valid image file (JPG, PNG, or JPEG).",
      });
      return;
    }

    const MAX_FILE_SIZE_MB = 20;
    const fileSizeMB = file.size / (1024 * 1024);

    if (fileSizeMB > MAX_FILE_SIZE_MB) {
      Swal.fire({
        icon: "warning",
        title: "File Too Large",
        text: "Please upload a file smaller than 20MB.",
      });
      return;
    }

    const formData = new FormData();
    formData.append("image", file);

    try {
      await axios.put(
        `${import.meta.env.REACT_APP_BASE_URL}/admin/upload/${user.id}`,
        formData,
        {
          params: { logid: id, logip },
        }
      );

      const result = await axiosInstance.get(
        `/api/employee/employeedetail/${id}`
      );
      setUser(result.data.user);
      window.location.reload();
    } catch (error) {
      console.error("Error uploading image", error);
      setError("Failed to upload image");
    }
  };

  const handleMarkAttendance = async () => {
    const useragent = window.navigator.userAgent;
    if (buttonloading) return;
    try {
      setbuttonloading(true);
      const response = await axiosInstance.post(
        `/api/employee/markattendance/${id}`,
        {
          logip,
          logid,
          useragent,
          adminid,
          admintoken,
        },
        { withCredentials: true }
      );

      if (!response.data.success) {
        Swal.fire({
          title: "Incomplete Attendance",
          text: response.data.message,
          icon: "warning",
          confirmButtonText: "OK",
        });
        return;
      }

      setUserAttendance(response.data.record);
      fetchData();
      setbuttonloading(false);
      Swal.fire({
        title: `Welcome, User!`,
        text: "Your attendance has been marked successfully.",
        icon: "success",
        timer: 3000,
        timerProgressBar: true,
        willClose: () => {},
      });
    } catch (error) {
      console.error("Failed to mark attendance:", error);

      // ✅ Corrected line: use `.data.authenticate`

      // Inside your error handler
      if (
        error.response?.status === 401 &&
        error.response?.data?.authenticate === false
      ) {
        Swal.fire({
          title:
            error.response?.data?.message ||
            error.response?.data?.error ||
            "Failed to mark attendance. Please try again.",
          text:
            error.response?.data?.message ||
            error.response?.data?.error ||
            "Failed to mark attendance. Please try again.",
          icon: "warning",
          showConfirmButton: false,
          showCancelButton: false,
          html: `
      <button id="otp-btn" class="swal2-confirm swal2-styled" style="margin-right: 10px;">Enter OTP</button>
      <button id="cancel-btn" class="swal2-cancel swal2-styled">Cancel</button>
    `,
          didOpen: () => {
            const popup = Swal.getPopup();

            // ✅ Handle Enter OTP
            popup.querySelector("#otp-btn").addEventListener("click", () => {
              Swal.fire({
                title: "Enter OTP",
                input: "text",
                inputLabel: "Enter the OTP sent by HR",
                inputPlaceholder: "Enter OTP here",
                showCancelButton: true,
                confirmButtonText: "Verify OTP",
                cancelButtonText: "Cancel",
                preConfirm: async (otp) => {
                  if (!otp) {
                    Swal.showValidationMessage("OTP is required");
                    return;
                  }

                  try {
                    const response = await axiosInstance.post(
                      "/api/employee/verifyauthencationotp",
                      { userid: id, otp, resetCookie: true },
                      { withCredentials: true }
                    );

                    const data = response.data;
                    if (!data.success) {
                      throw new Error(
                        data.message || "OTP verification failed"
                      );
                    }

                    return data;
                  } catch (err) {
                    Swal.showValidationMessage(
                      err?.response?.data?.message || err.message
                    );
                  }
                },
              }).then((result) => {
                if (result.isConfirmed) {
                  Swal.fire(
                    "✅ Success",
                    "OTP verified successfully!",
                    "success"
                  );
                }
              });
            });

            // ✅ Handle Cancel button
            popup.querySelector("#cancel-btn").addEventListener("click", () => {
              Swal.close();
            });
          },
        });

        return;
      }

      // Fallback generic error
      Swal.fire({
        title: "Error",
        text:
          error.response?.data?.message ||
          error.response?.data?.error ||
          "Failed to mark attendance. Please try again.",
        icon: "error",
        confirmButtonText: "OK",
      });
    } finally {
      setbuttonloading(false);
    }
  };

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Logout?",
      text: "Do you want to log out panel?",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, logout Panel!",
      cancelButtonText: "No, stay logged in!",
    });

    if (result.isConfirmed) {
      try {
        const response = await axiosInstance.post(`/admin/logout/${logid}`, {
          logid,
          logip,
        });
        if (response.status === 200) {
          // console.log("Logout successful");
        } else {
        }
        Swal.fire({
          title: "Logged out!",
          text: "You have been logged out successfully.",
          icon: "success",
          showConfirmButton: false,
          timer: 2000,
        });
        localStorage.clear();
        navigate("/login");
      } catch (error) {
        console.error("Logout failed:", error);
        Swal.fire({
          title: "Error!",
          text: "Logout failed. Please try again.",
          icon: "error",
          showConfirmButton: false,
          timer: 2000,
        });
      }
    }
  };

  const handleUnmarkAttendance = async () => {
    if (!userAttendance?.in_time) {
      Swal.fire({
        title: "No In Time",
        text: "You need to mark your attendance before you can Time Out.",
        icon: "warning",
        confirmButtonText: "OK",
      });
      return;
    }
    if (!id || !logip || !logid) {
      Swal.fire({
        title: "Error",
        text: "Missing required parameters for Time Out.",
        icon: "error",
        confirmButtonText: "OK",
      });
      return;
    }
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you really want to Time Out your attendance?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, Time Out it!",
      cancelButtonText: "No, cancel!",
    });

    if (result.isConfirmed) {
      const useragent = window.navigator.userAgent;
      try {
        await axiosInstance.put(
          `/api/employee/unmarkattendance/${id}`,
          {
            logip,
            logid,
            useragent,
            adminid,
            admintoken,
          },
          { withCredentials: true }
        );

        const response = await axiosInstance.get(
          `/api/employee/userattendance/${id}`
        );
        setUserAttendance(response.data.attendance);
        fetchData();
        Swal.fire({
          title: "Success!",
          text: "Your attendance has been TimeOut.",
          icon: "success",
          timer: 3000,
          timerProgressBar: true,
        }).then(async () => {
          // await handleLogout();
        });
      } catch (error) {
        console.error("Failed to Time Out attendance", error);

        if (
          error.response?.status === 401 &&
          error.response?.data?.authenticate === false
        ) {
          Swal.fire({
            title:
              error.response?.data?.message ||
              error.response?.data?.error ||
              "Failed to mark attendance. Please try again.",
            text:
              error.response?.data?.message ||
              error.response?.data?.error ||
              "Failed to mark attendance. Please try again.",
            icon: "warning",
            showConfirmButton: false,
            showCancelButton: false,
            html: `
      <button id="otp-btn" class="swal2-confirm swal2-styled" style="margin-right: 10px;">Enter OTP</button>
      <button id="cancel-btn" class="swal2-cancel swal2-styled">Cancel</button>
    `,
            didOpen: () => {
              const popup = Swal.getPopup();

              // ✅ Handle Enter OTP
              popup.querySelector("#otp-btn").addEventListener("click", () => {
                Swal.fire({
                  title: "Enter OTP",
                  input: "text",
                  inputLabel: "Enter the OTP sent by HR",
                  inputPlaceholder: "Enter OTP here",
                  showCancelButton: true,
                  confirmButtonText: "Verify OTP",
                  cancelButtonText: "Cancel",
                  preConfirm: async (otp) => {
                    if (!otp) {
                      Swal.showValidationMessage("OTP is required");
                      return;
                    }

                    try {
                      const response = await axiosInstance.post(
                        "/api/employee/verifyauthencationotp",
                        { userid: id, otp, resetCookie: true },
                        { withCredentials: true }
                      );

                      const data = response.data;
                      if (!data.success) {
                        throw new Error(
                          data.message || "OTP verification failed"
                        );
                      }

                      return data;
                    } catch (err) {
                      Swal.showValidationMessage(
                        err?.response?.data?.message || err.message
                      );
                    }
                  },
                }).then((result) => {
                  if (result.isConfirmed) {
                    Swal.fire(
                      "✅ Success",
                      "OTP verified successfully!",
                      "success"
                    );
                  }
                });
              });

              // ✅ Handle Cancel button
              popup
                .querySelector("#cancel-btn")
                .addEventListener("click", () => {
                  Swal.close();
                });
            },
          });

          return;
        }

        // ✅ Safely extract backend error message if available
        let errorMessage =
          "There was a problem timing out your attendance. Please try again.";
        if (error.response && error.response.data) {
          if (error.response.data.message) {
            errorMessage = error.response.data.message;
          } else if (error.response.data.error) {
            errorMessage = error.response.data.error;
          }
        }

        Swal.fire({
          title: "Error!",
          text: errorMessage,
          icon: "error",
        });
      }
    }
  };

  const handleviewleave = () => {
    const Role = localStorage.getItem("role");
    if (Role == "Employee" || Role == "TeamLeader" || Role == "Manager") {
      navigate("/employeeAttendance?status=leave");
    } else if (Role == "HR") {
      navigate("/hrAttendance?status=leave");
    }
  };

  const handleCameraClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  if (loading) return <Spinner />;
  if (error) return <p className="error-message">{error}</p>;

  const profileImageUrl =
    user && user.image
      ? `${import.meta.env.REACT_APP_BASE_URL}/${user.image.replace(/\\/g, "/")}`
      : user && user.gender === "female"
        ? FemaleImage
        : user && user.gender === "male"
          ? defaultImage
          : defaultImage;

  // console.log("ehllo", showBirthdayMessage);

  // convert minutes to HH:mm

  // safe difference in minutes
  const getMinutesDiff = (start, end) => {
    if (!start || !end) return 0;

    try {
      const startDate = new Date(`1970-01-01T${start}`);
      const endDate = new Date(`1970-01-01T${end}`);
      if (isNaN(startDate) || isNaN(endDate)) return 0;

      const diff = (endDate - startDate) / (1000 * 60); // minutes
      return diff > 0 ? diff : 0;
    } catch {
      return 0;
    }
  };

  // convert minutes to HH:mm
  const formatDuration = (minutes) => {
    if (!minutes || minutes <= 0) return "0h 0m";
    const hrs = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hrs}h ${mins}m`;
  };

  const showAttendanceSlots = (attendance) => {
    let slots = [];
    try {
      slots = JSON.parse(attendance.slot_time);
      if (typeof slots === "string") {
        slots = JSON.parse(slots);
      }
    } catch (e) {
      console.error("Error parsing slots:", e);
    }

    let totalMinutes = 0;

    let slotHtml = slots
      .map((slot, index) => {
        const diff = getMinutesDiff(slot.in_time, slot.out_time);
        totalMinutes += diff;

        return `<div style="margin:6px 0; padding:6px; border:1px solid #ddd; border-radius:6px;">
                <b>Slot ${index + 1}</b><br/>
                ⏰ In: ${slot.in_time || "N/A"} <br/>
                ⏳ Out: ${slot.out_time || "N/A"} <br/>
                ⌛ Worked: ${diff > 0 ? formatDuration(diff) : "0h 0m"}
              </div>`;
      })
      .join("");

    Swal.fire({
      title: "Attendance Slots",
      html: `
      ${slotHtml || "No slots available"}
      <hr/>
      <div style="font-weight:bold; font-size:16px; margin-top:10px;">
        🔥 Total Worked: ${formatDuration(totalMinutes)}
      </div>
    `,
      width: 450,
      confirmButtonText: "Close",
    });
  };

  return (
    <>
      {showBirthdayMessage && (
        <BirthdayVedioShow
          showBirthdayMessage={showBirthdayMessage}
          onClose={() => setBirthdayMessage(false)}
        />
      )}
      <div>
        <div>
          {!localStorage.getItem("islogin") && showMessage && (
            <ShowMessage
              message={messageContent}
              onClose={() => setShowMessage(false)}
            />
          )}
        </div>
        <div className="employee-Main-box">
          <div className="employeeImage">
            <img src={profileImageUrl} alt="Profile" />
            <FaCamera className="camera-icon" onClick={handleCameraClick} />
            <input
              type="file"
              onChange={handleFileChange}
              ref={fileInputRef}
              style={{ display: "none" }}
            />
            {user && (
              <p style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
                EmpID: {user.emp_id}
              </p>
            )}
          </div>

          <div className="employeedetail">
            {user && (
              <>
        <TimeDiffDisplay
  in_time={userAttendance?.in_time}
  out_time={userAttendance?.out_time}
  userslot={user?.userslot}
  slot_time={userAttendance?.slot_time}
/>
                <div className="detail-row">
                  <span className="detail-title">Name:</span>
                  <span className="detail-value">
                    {user.first_name} {user.middle_name} {user.last_name}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-title">Role:</span>
                  <span className="detail-value">
                    {user.roleDetails ? user.roleDetails.role : "N/A"}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-title">Status:</span>
                  <span className="detail-value">
                    {user?.status === "1" ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-title">Date:</span>
                  <span className="detail-value">
                    {userAttendance && userAttendance.date
                      ? new Date(userAttendance.date).toLocaleDateString()
                      : new Date(today).toLocaleDateString()}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-title">In Time:</span>
                  <span className="detail-value">
                    {convertTo12HourFormat(userAttendance?.in_time) || "N/A"}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-title">Out Time:</span>
                  <span className="detail-value">
                    {convertTo12HourFormat(userAttendance?.out_time) || "N/A"}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-title">Status</span>
                  <span className="detail-value">
                    {userAttendance?.status === "Present" ? (
                      <span className="badge badge-success">Present</span>
                    ) : userAttendance?.status === "Absent" ? (
                      <span className="badge badge-danger">Absent</span>
                    ) : userAttendance?.status === "Halfday" ? (
                      <span className="badge badge-warning">Halfday</span>
                    ) : userAttendance?.status === "ShortLeave" ? (
                      <span className="badge badge-warning">ShortLeave</span>
                    ) : userAttendance?.status === "Leave" ? (
                      <span className="badge badge-warning">Leave</span>
                    ) : (
                      <span className="badge badge-secondary">Pending</span>
                    )}
                  </span>
                </div>
                {user.userslot && (
                  <div className="detail-row">
                    <span className="detail-title">See Slot</span>
                    <span
                      className="detail-value"
                      onClick={() => showAttendanceSlots(userAttendance)}
                      style={{
                        cursor: "pointer",
                        color: "#007bff",
                        textDecoration: "underline",
                      }}
                    >
                      click
                    </span>
                  </div>
                )}
              </>
            )}

            <div className="text-center mt-2">
              {/* Case 1: If slot_time enabled → always show Mark In / Mark Out */}
              {user?.userslot ? (
                <>
                  {!userAttendance?.last_action ||
                  userAttendance?.last_action === "out" ? (
                    <button
                      disabled={buttonloading}
                      onClick={handleMarkAttendance}
                    >
                      {buttonloading ? "Please wait..." : "Mark In"}
                    </button>
                  ) : buttonloading ? (
                    <button
                      disabled
                      style={{
                        paddingLeft: "30px",
                        paddingRight: "30px",
                        opacity: 0.7,
                        cursor: "not-allowed",
                      }}
                    >
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                      />
                      Processing...
                    </button>
                  ) : (
                    <button
                      onClick={handleUnmarkAttendance}
                      style={{ paddingLeft: "30px", paddingRight: "30px" }}
                    >
                      Mark Out
                    </button>
                  )}
                </>
              ) : (
                // Case 2: Normal single attendance flow
                <>
                  {!userAttendance?.in_time ? (
                    <button
                      disabled={buttonloading}
                      onClick={handleMarkAttendance}
                    >
                      {buttonloading ? "Please wait..." : "In Time"}
                    </button>
                  ) : userAttendance?.in_time && !userAttendance?.out_time ? (
                    buttonloading ? (
                      <button
                        disabled
                        style={{
                          paddingLeft: "30px",
                          paddingRight: "30px",
                          opacity: 0.7,
                          cursor: "not-allowed",
                        }}
                      >
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                        />
                        Processing...
                      </button>
                    ) : (
                      <button
                        onClick={handleUnmarkAttendance}
                        style={{ paddingLeft: "30px", paddingRight: "30px" }}
                      >
                        Time Out
                      </button>
                    )
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="leave-summary-container">
        <div className="leave-summary-fullwidth-card">
          <div className="leave-summary-item">
            <span className="leave-label">Allowed Leave:</span>
            <span className="leave-value">6</span>
          </div>
          <div className="leave-summary-item">
            <span className="leave-label">Planned Leave:</span>
            <span className="leave-value">
              {countleavePolicy?.planned_leave ?? 0}/3
            </span>
          </div>
          <div className="leave-summary-item">
            <span className="leave-label">Casual Leave:</span>
            <span className="leave-value">
              {countleavePolicy?.casual_leave ?? 0}/3
            </span>
          </div>
          <div className="leave-summary-item">
            <span className="leave-label">Medical Leave:</span>
            <span className="leave-value">
              {countleavePolicy?.medical_leave ?? 0}/2
            </span>
          </div>
        </div>

        {/* Centered Button */}
      </div>
      <div className="leave-summary-button-wrapper">
        <button className="leave-summary-button" onClick={handleviewleave}>
          View Leave
        </button>
      </div>
    </>
  );
};

export default Detailemployee;
