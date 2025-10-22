import React, { useState, useEffect } from "react";
import getSwalTheme from "../../../utils/Swaltheme";
import axiosInstance from "../../../components/utils/AxiosIntance";
import Spinner from "../../../utils/Spinner";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { motion } from "framer-motion";
const HrAddLeave = () => {
  const Swal = getSwalTheme();
  const navigate = useNavigate();
  const Role = localStorage.getItem("role");
  //State Management
  const [employeeId, setEmployeeId] = useState("");
  const [reason, setReason] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [leaveType, setLeaveType] = useState("FullDay");
  const [leaveTypepolicy, setLeaveTypepolicy] = useState("plannedleave");
  const [shortOutTime, setShortOutTime] = useState("");
  const [shortInTime, setShortInTime] = useState("");
  const userrole = localStorage.getItem("role");
  const logid = localStorage.getItem("id");
  const [logip, setIpAddress] = useState("");
  const [loading, setLoading] = useState(true);

  const [isDarkMode, setIsDarkMode] = useState(false);

  //Get the Ip Address of the User
  const ip = useSelector((state) => state.ipAddress);
  useEffect(() => {
    if (ip) {
      setIpAddress(ip);
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [ip]);

  //Submit Add Leave Function
  const handleLeaveSubmit = async (e) => {
    e.preventDefault();

    if (!startDate) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Start date is required",
      });
      return;
    }

    if (leaveType !== "HalfDay" && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (start > end) {
        Swal.fire({
          icon: "error",
          title: "Invalid Date Range",
          text: "Start date cannot be greater than end date.",
        });
        return;
      }
    }

    if (leaveType === "ShortLeave" && shortInTime && shortOutTime) {
      const outTime = new Date(`1970-01-01T${shortOutTime}`);
      const inTime = new Date(`1970-01-01T${shortInTime}`);
      if (inTime < outTime) {
        Swal.fire({
          icon: "error",
          title: "Invalid Time Range",
          text: "In Time cannot be earlier than Out Time for Short Leave.",
        });
        return;
      }
    }

    // === CHECK LEAVE LIMIT FIRST ===
    try {
      const checkRes = await axiosInstance.get(
        `/api/hremp/checkavailableleave/${logid}`
      );

      const { isLimitReached, totalLeaves } = checkRes.data;

      if (isLimitReached) {
        const result = await Swal.fire({
          icon: "warning",
          title: `You've already taken ${totalLeaves} leaves!`,
          text: "You’ve reached the limit of 6. Do you still want to apply?",
          showCancelButton: true,
          confirmButtonText: "Apply Anyway",
          cancelButtonText: "Cancel",
        });

        if (!result.isConfirmed) {
          return; // User canceled
        }
      }
    } catch (error) {
      if (error.response) {
        // If the backend returned a response with status and data
        const { status, data } = error.response;

        if (status === 409) {
          Swal.fire({
            icon: "warning",
            title: "Conflict",
            text: data?.message || "A conflict occurred while applying leave.",
          });
        } else {
          Swal.fire({
            icon: "error",
            title: `Error ${status}`,
            text: data?.message || "Something went wrong. Please try again.",
          });
        }
      } else {
        // Network or other errors
        Swal.fire({
          icon: "error",
          title: "Request Failed",
          text: "Could not connect to the server. Please try again.",
        });
      }
      return;
    }

    // === PROCEED TO APPLY ===
    const leaveData = {
      user_id: logid,
      comment: reason,
      start_date: startDate,
      end_date: leaveType === "HalfDay" ? null : endDate || null,
      type: leaveType,
      shortOutTime: leaveType === "ShortLeave" ? shortOutTime : null,
      shortInTime: leaveType === "ShortLeave" ? shortInTime : null,
      userrole: userrole,
      leaveTypepolicy,
    };

    try {
      const response = await axiosInstance.post(
        `/api/hremp/applyleave`,
        leaveData,
        {
          params: { logid, logip },
        }
      );
      Swal.fire({
        icon: "success",
        title: "Apply Leave Successfully",
        text: "The Employee Leave is Applied Successfully. Please wait for approval.",
      });
      setEmployeeId("");
      setReason("");
      setStartDate("");
      setEndDate("");
      setLeaveType("FullDay");
      setShortOutTime("");
      setShortInTime("");

      if (Role === "HR") {
        navigate("/hrapplyleavetable");
      } else if (Role === "Employee" || Role === "TeamLeader" || Role === "Manager") {
        navigate("/employeeleave");
      }
    } catch (error) {
      console.error(error);

      // Safely get the backend message if it exists
      let errorMessage =
        "There was an error submitting your leave request. Please try again later.";

      if (
        error.response &&
        error.response.data &&
        error.response.data.message
      ) {
        errorMessage = error.response.data.message;
      }

      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  //Stucture of JSX Start Here of Apply leave Page
  return (
    <div className="Hr-Apply-Leave">
      {loading ? (
        <Spinner />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-center mb-4">Apply Leave</h1>
          <form onSubmit={handleLeaveSubmit}>
            <div className="row mb-3">
              <div className="col-12">
                <label htmlFor="reason">
                  Write the Employee Reason for Leave:
                </label>
                <textarea
                  id="reason"
                  rows="4"
                  value={reason}
                  placeholder="Describe Your Reason"
                  onChange={(e) => setReason(e.target.value)}
                  required
                  className="form-control"
                />
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-12 col-md-6">
                <label htmlFor="leave-type">Day Duration Type</label>
                <select
                  id="leave-type"
                  value={leaveType}
                  onChange={(e) => {
                    setLeaveType(e.target.value);
                    if (e.target.value === "HalfDay") {
                      setEndDate("");
                    }
                  }}
                  className="form-control"
                >
                  <option value="FullDay">Full Day</option>
                  <option value="HalfDay">Half Day</option>
                  <option value="ShortLeave">Short Leave</option>
                </select>
              </div>

              {/* leave */}
              <div className="col-12 col-md-6">
                <label htmlFor="leave-type-policy">Leave Type</label>
                <select
                  id="leave-type-policy"
                  value={leaveTypepolicy}
                  onChange={(e) => setLeaveTypepolicy(e.target.value)}
                  className="form-control"
                >
                  <option value="plannedleave">Planned Leave</option>
                  <option value="casualleave">Casual Leave</option>
                  <option value="medicalleave">Medical Leave</option>
                </select>
              </div>
            </div>

            <div className="row mb-3">
              <div className="col-12 col-md-6">
                <label htmlFor="start-date">Select Start Date</label>
                <input
                  type="date"
                  id="start-date"
                  value={startDate}
                  min={getTodayDate()}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="form-control"
                />
              </div>

              {leaveType === "FullDay" && (
                <div className="col-12 col-md-6">
                  <label htmlFor="end-date">Select End Date (Optional)</label>
                  <input
                    type="date"
                    id="end-date"
                    value={endDate}
                    min={getTodayDate()}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="form-control"
                  />
                </div>
              )}
            </div>

            {leaveType === "ShortLeave" && (
              <div className="row mb-3">
                <div className="col-12 col-md-6">
                  <label htmlFor="short-out-time">Select Short Out Time</label>
                  <input
                    type="time"
                    id="short-out-time"
                    value={shortOutTime}
                    onChange={(e) => setShortOutTime(e.target.value)}
                    required
                    className="form-control"
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label htmlFor="short-in-time">Select Short In Time</label>
                  <input
                    type="time"
                    id="short-in-time"
                    value={shortInTime}
                    onChange={(e) => setShortInTime(e.target.value)}
                    className="form-control"
                  />
                </div>
              </div>
            )}

            <div className="text-center">
              <button type="submit" className="btn btn-primary mt-5 mb-5 px-5 py-2">
                Submit Leave
              </button>
            </div>
          </form>
        </motion.div>
      )}
    </div>
  );
};

export default HrAddLeave;
