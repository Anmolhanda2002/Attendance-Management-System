import React, { useState } from "react";
import getSwalTheme from "../../../utils/Swaltheme";
import "../../../scss/css/SingleForm.css";

import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../components/utils/AxiosIntance";
import Spinner from "../../../utils/Spinner";
let debounceTimeout = null;
import { motion } from "framer-motion";
import { useSelector } from "react-redux";
const AddAttendance = () => {
  const theme = useSelector((state) => state.theme);
  const logid = localStorage.getItem("id");
  const Swal = getSwalTheme();
  const navigate = useNavigate();
  const [timeIn, setTimeIn] = useState("");
  const [timeOut, setTimeOut] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("Pending");

  const [comments, setComments] = useState("");
  const [loading, setloading] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [options, setOptions] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const logip = useSelector((state) => state.ipAddress);
  const [leaveType, setleavetype] = useState("");
  const Role = localStorage.getItem("role");
  const handleSubmit = async (e) => {
    e.preventDefault();

    const newAttendanceData = {
      empId: selectedOptions.empid,
      in_time: timeIn,
      out_time: timeOut,

      date,
      status,
      comment: comments,
      ...(status === "Leave" || status === "Halfday" || status === "ShortLeave"
        ? { leaveType }
        : {}),
    };

    if (!selectedOptions.empid) {
      Swal.fire({
        title: "Required Field",
        text: "Please Select employee",
        icon: "error",
        confirmButtonText: "OK",
      });
      return;
    }
    if (!date) {
      Swal.fire({
        title: "Required Field",
        text: "Please Select Date",
        icon: "error",
        confirmButtonText: "OK",
      });
      return;
    }

    if (
      status !== "Absent" &&
      status !== "Pending" &&
      status !== "Leave" &&
      status !== "Halfday" &&
      status !== "ShortLeave"
    ) {
      if (!timeIn || !timeOut) {
        Swal.fire({
          title: "Required Field",
          text: "Please fill the In time and Out time for present employees.",
          icon: "error",
          confirmButtonText: "OK",
        });
        return;
      }

      const parseTime = (timeStr) => {
        // Use Date if it includes AM/PM
        if (
          timeStr.toLowerCase().includes("am") ||
          timeStr.toLowerCase().includes("pm")
        ) {
          return new Date(`1970-01-01T${timeStr}`);
        } else {
          // Force to 24-hour
          return new Date(`1970-01-01T${timeStr}:00`);
        }
      };

      const inDate = parseTime(timeIn);
      const outDate = parseTime(timeOut);

      if (outDate < inDate) {
        Swal.fire({
          title: "Invalid Time",
          text: "Out time cannot be earlier than In time.",
          icon: "error",
          confirmButtonText: "OK",
        });
        return;
      }
    }

    const parseTime = (timeStr) => {
      // Use Date if it includes AM/PM
      if (
        timeStr.toLowerCase().includes("am") ||
        timeStr.toLowerCase().includes("pm")
      ) {
        return new Date(`1970-01-01T${timeStr}`);
      } else {
        // Force to 24-hour
        return new Date(`1970-01-01T${timeStr}:00`);
      }
    };

    const inDate = parseTime(timeIn);
    const outDate = parseTime(timeOut);

    if (outDate < inDate) {
      Swal.fire({
        title: "Invalid Time",
        text: "Out time cannot be earlier than In time.",
        icon: "error",
        confirmButtonText: "OK",
      });
      return;
    }

    try {
      const response = await axiosInstance.post(
        `/admin/addattendanceadmin`,
        newAttendanceData,
        {
          params: { logid, logip },
        }
      );
      const resData = response.data;
      if (resData.isexist == true) {
        Swal.fire({
          title: "Already Exists!",
          html: `${resData.message}<br/>`,
          icon: "warning",
          confirmButtonText: "OK",
        });
        return; // prevent navigation
      }

      Swal.fire({
        title: "Success!",
        text: "Attendance added successfully!",
        icon: "success",
        confirmButtonText: "OK",
      }).then(() => {
        if (Role === "Admin") {
          navigate("/attendance");
        } else if (Role === "HR") {
          navigate("/hremployeeattendance");
        }
      });
    } catch (error) {
      console.error("Error adding attendance:", error);
      Swal.fire({
        title: "Error!",
        text: "Failed to add attendance. Please check the console for details.",
        icon: "error",
        confirmButtonText: "OK",
      });
    }
  };

  const handleStatusChange = (value) => {
    setStatus(value);
  };

  const fetchOptions = (value) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setOptions([]);
      return;
    }

    if (debounceTimeout) clearTimeout(debounceTimeout);

    debounceTimeout = setTimeout(() => {
      axiosInstance
        .get("/api/message/viewoption", {
          params: { search: trimmed },
        })
        .then((response) => {
          setOptions(response.data);
        })
        .catch((error) => {
          console.error("Error fetching options:", error);
        });
    }, 300);
  };
  const handleSelect = (option) => {
    setSelectedUser(option);
    setSelectedOptions(option);
    setSearch(option.label);
    setShowDropdown(false);
  };

  const handleInputChange = (e) => {
    const newSearch = e.target.value;
    setSearch(newSearch);
    setShowDropdown(true);

    if (!newSearch.trim()) {
      setSelectedUser(null);
      setOptions([]);
      return;
    }

    fetchOptions(newSearch);
  };

  const handleCleartime = () => {
    setTimeIn("");
    setTimeOut("");
  };

  return (
    <div>
      {loading ? (
        <Spinner />
      ) : (
        <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
          <motion.div
            className="SingleForm"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h2>Add Attendance</h2>

            <form>
              <div className="row">
                <div className="col-md-6">
                  <div className="form-group">
                    <label>Select Employee:</label>
                    <div
                      style={{
                        color: theme === "dark" ? "#eee" : "black",
                        position: "relative",
                      }}
                    >
                      <input
                        type="text"
                        value={search}
                        onChange={handleInputChange}
                        
                        placeholder="Search with Employee ID or Name"
                        style={{
                          width: "100%",
                        }}
                      />

                      {showDropdown && options.length > 0 && (
                        <ul
                          className={`dropdown-list ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                          style={{
                            position: "absolute",
                            top: "100%",
                            left: 0,
                            width: "100%",
                            backgroundColor:
                              theme === "dark" ? "#1f1f1f" : "#fff",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                            zIndex: 1000,
                            marginTop: "2px",
                            maxHeight: "200px",
                            overflowY: "auto",
                            listStyleType: "none",
                            padding: 0,
                          }}
                        >
                          {options.map((option) => (
                            <li
                              key={option.value}
                              onClick={() => handleSelect(option)}
                              className={`dropdown-item ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                              style={{
                                padding: "8px 12px",
                                cursor: "pointer",
                                borderBottom: "1px solid #eee",
                                backgroundColor:
                                  theme === "dark" ? "#1f1f1f" : "#fff",
                              }}
                              onMouseOver={(e) =>
                                (e.currentTarget.style.backgroundColor =
                                  theme === "dark" ? "#333" : "#f0f0f0")
                              }
                              onMouseOut={(e) =>
                                (e.currentTarget.style.backgroundColor =
                                  theme === "dark" ? "#1f1f1f" : "#fff")
                              }
                            >
                              {option.label}
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* No user found */}
                      {showDropdown && options.length === 0 && (
                        <div
                          className={`no-user-found ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                          style={{
                            position: "absolute",
                            top: "100%",
                            left: 0,
                            width: "100%",
                            backgroundColor:
                              theme === "dark" ? "#1f1f1f" : "#fff",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                            padding: "8px 12px",
                            zIndex: 1000,
                            marginTop: "2px",
                            color: theme === "dark" ? "#ccc" : "#666",
                          }}
                        >
                          No user found
                        </div>
                      )}

                      {/* Selected User */}
                      {selectedUser && (
                        <div
                          className={`selected-user ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                          style={{
                            marginTop: "8px",
                            fontSize: "0.9rem",
                            color: theme === "dark" ? "#ccc" : "#333",
                          }}
                        >
                          <strong>Selected:</strong> {selectedUser.label}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-group">
                    <label>Date:</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="row">
                <div className="col-md-6">
                  <div className="form-group">
                    <label>Time In:</label>
                    <div className="time-field">
                      <input
                        type="time"
                        value={timeIn}
                        onChange={(e) => setTimeIn(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-group">
                    <label>Time Out:</label>
                    <div className="time-field">
                      <input
                        type="time"
                        value={timeOut}
                        onChange={(e) => setTimeOut(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="row">
                <div className="col-md-6">
                  <div className="form-group">
                    <label>Status:</label>
                    <select
                      value={status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="Leave">Leave</option>
                      <option value="Halfday">Halfday</option>
                      <option value="ShortLeave">ShortLeave</option>
                    </select>
                  </div>
                </div>

                {(status === "Leave" ||
                  status === "ShortLeave" ||
                  status === "Halfday") && (
                  <div className="col-12 col-md-6">
                    <label htmlFor="leave-type-policy">Leave Type:</label>
                    <select
                      id="leave-type-policy"
                      value={leaveType}
                      onChange={(e) => setleavetype(e.target.value)}
                      className="form-control"
                      required
                    >
                      <option value="" disabled>
                        Select Leave Type
                      </option>
                      <option value="plannedleave">Planned Leave</option>
                      <option value="casualleave">Casual Leave</option>
                      <option value="medicalleave">Medical Leave</option>
                    </select>
                  </div>
                )}

                <div className="col-md-6">
                  <div className="form-group">
                    <label>Comments:</label>
                    <textarea
                      rows="4"
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                    ></textarea>
                  </div>
                </div>
              </div>
            </form>
            <div className="button-group" style={{ marginTop: "20px" }}>
              <button onClick={handleCleartime}>Clear Time</button>
              <button onClick={handleSubmit} id="Commonbutton">
                Add Attendance
              </button>
              <button
                type="button"
                id="CancelButton"
                onClick={() => navigate(-1)}
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default AddAttendance;
