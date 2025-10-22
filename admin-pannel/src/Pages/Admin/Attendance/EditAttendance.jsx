import React, { useEffect, useState } from "react";
import getSwalTheme from "../../../utils/Swaltheme";
import { useNavigate, useParams } from "react-router-dom";
import "../../../scss/css/SingleForm.css";
import axiosInstance from "../../../components/utils/AxiosIntance";
import Spinner from "../../../utils/Spinner";
import { useSelector } from "react-redux";
import { motion } from "framer-motion";
const EmployeeForm = () => {
  const theme = useSelector((state) => state.theme);
  const [leaveType, setleavetype] = useState(" ");
  const logid = localStorage.getItem("id");
  const navigate = useNavigate();
  const [employeeData, setEmployeeData] = useState(null);
  const [timeIn, setTimeIn] = useState("");
  const [timeOut, setTimeOut] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("Present");
  const [comments, setComments] = useState("");
  const { id } = useParams();
  const [loading, setloading] = useState(true);
  const Role = localStorage.getItem("role");
  const logip = useSelector((state) => state.ipAddress);

  const Swal = getSwalTheme();
  useEffect(() => {
    const fetchEmployeeData = async () => {
      try {
        const response = await axiosInstance.get(
          `/api/hr/getattendancebyid/${id}`,
          {}
        );
        const data = response.data.attendance;
        if (data) {
          setEmployeeData(data);
          setTimeIn(data.in_time);
          setTimeOut(data.out_time);
          setDate(data.date);
          setStatus(data.status || "Pending");
          setComments(data.comment || " ");
          setleavetype(data.leavetype);
        }
      } catch (error) {
        console.error("Error fetching employee data:", error);
      } finally {
        setloading(false);
      }
    };

    fetchEmployeeData();
  }, [id]);

  const handleTimeInChange = (e) => {
    setTimeIn(e.target.value);
    console.log("Time In:", e.target.value);
  };

  const handleTimeOutChange = (e) => {
    setTimeOut(e.target.value);
  };

  // -----------------------
  const handleSubmit = async (e) => {
    e.preventDefault();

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
    }

    console.log("Time In:", timeIn);
    console.log("Time Out:", timeOut);

    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to save the changes?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, save it!",
      cancelButtonText: "No, cancel!",
    });
    if (result.isConfirmed) {
      const updatedData = {
        in_time: timeIn,
        out_time: timeOut,
        date,
        status,
        ...(status === "Leave" ||
        status === "Halfday" ||
        status === "ShortLeave"
          ? { leaveType: leaveType || "plannedleave" }
          : {}),
        comment: comments,
      };

      if (
        status == "Leave" ||
        status === "Halfday" ||
        status === "ShortLeave"
      ) {
        if (leaveType == " ") {
          Swal.fire({
            title: "Required Field",
            text: "Select the Leave type",
            icon: "error",
            confirmButtonText: "OK",
          });
          return;
        }
      }
      // if(Role == "Admin"){
      try {
        await axiosInstance.put(`/admin/saverecord/${id}`, updatedData, {
          params: { logid, logip },
        });

        Swal.fire({
          title: "Success!",
          text: "Employee data updated successfully!",
          icon: "success",
          confirmButtonText: "OK",
        }).then(() => {
          if (Role == "Admin") {
            navigate("/attendance");
          } else if (Role == "HR") {
            navigate("/hremployeeattendance");
          }
        });
      } catch (error) {
        console.error("Error updating employee data:", error);

        // Get backend message safely
        const errorMessage =
          error.response?.data?.message ||
          "Something went wrong. Please try again.";

        Swal.fire({
          title: "Error!",
          text: errorMessage,
          icon: "error",
          confirmButtonText: "OK",
        });
      }

      // }
      // else if(Role == "HR"){

      // }
    }
  };
  // -------
  // const handleSubmit = async (e) => {
  //   e.preventDefault();

  //   if (status !== "Absent" && status !== "Pending") {
  //     if (!timeIn || !timeOut) {
  //       Swal.fire({
  //         title: "Required Field",
  //         text: "Please fill the In time and Out time for present employees.",
  //         icon: "error",
  //         confirmButtonText: "OK",
  //       });
  //       return;
  //     }
  //   }

  //   const parseTime = (timeStr) => {
  //     // Use Date if it includes AM/PM
  //     console.log(timeStr);
  //     if (
  //       timeStr.toLowerCase().includes("am") ||
  //       timeStr.toLowerCase().includes("pm")
  //     ) {
  //       return new Date(`1970-01-01T${timeStr}`);
  //     } else {
  //       // Force to 24-hour
  //       return new Date(`1970-01-01T${timeStr}:00`);
  //     }
  //   };

  //   console.log("Time In:", timeIn);
  //   console.log("Time Out:", timeOut);
  //   const inDate = parseTime(timeIn);
  //   const outDate = parseTime(timeOut);

  //   if (outDate < inDate) {
  //     Swal.fire({
  //       title: "Invalid Time",
  //       text: "Out time cannot be earlier than In time.",
  //       icon: "error",
  //       confirmButtonText: "OK",
  //     });
  //     return;
  //   }

  //   const result = await Swal.fire({
  //     title: "Are you sure?",
  //     text: "Do you want to save the changes?",
  //     icon: "warning",
  //     showCancelButton: true,
  //     confirmButtonText: "Yes, save it!",
  //     cancelButtonText: "No, cancel!",
  //   });
  //   if (result.isConfirmed) {
  //     const updatedData = {
  //       in_time: timeIn,
  //       out_time: timeOut,
  //       date,
  //       status,
  //       comment: comments,
  //     };
  //     // if(Role == "Admin"){
  //     try {
  //       await axiosInstance.put(`/admin/saverecord/${id}`, updatedData, {
  //         params: { logid, logip },
  //       });

  //       Swal.fire({
  //         title: "Success!",
  //         text: "Employee data updated successfully!",
  //         icon: "success",
  //         confirmButtonText: "OK",
  //       }).then(() => {
  //         if (Role == "Admin") {
  //           navigate("/attendance");
  //         } else if (Role == "HR") {
  //           navigate("/hremployeeattendance");
  //         }
  //       });
  //     } catch (error) {
  //       console.error("Error updating employee data:", error);

  //       // Get backend message safely
  //       const errorMessage =
  //         error.response?.data?.message ||
  //         "Something went wrong. Please try again.";

  //       Swal.fire({
  //         title: "Error!",
  //         text: errorMessage,
  //         icon: "error",
  //         confirmButtonText: "OK",
  //       });
  //     }

  //     // }
  //     // else if(Role == "HR"){

  //     // }
  //   }
  // };
  console.log(leaveType);

  const handleCancel = () => {
    if (Role == "Admin") {
      navigate("/attendance");
    } else if (Role == "HR") {
      navigate("/hremployeeattendance");
    }
  };

  if (!employeeData) {
    return (
      <div>
        <Spinner />
      </div>
    );
  }

  const handleCleartime = () => {
    setTimeIn("");
    setTimeOut("");
  };

  console.log(leaveType);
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
            <h2>Edit Attendance</h2>

            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-6">
                  <div className="form-group">
                    <label>Employee Name:</label>
                    <div className="form-control-static">
                      {employeeData.userDetails?.first_name}{" "}
                      {employeeData.userDetails?.middle_name}{" "}
                      {employeeData.userDetails?.last_name}
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-group">
                    <label>Employee ID:</label>
                    <div className="form-control-static">
                      {employeeData.userDetails.emp_id}
                    </div>
                  </div>
                </div>
              </div>

              <div className="row">
                <div className="col-md-6">
                  <div className="form-group">
                    <label>Time In:</label>
                    <input
                      type="time"
                      className="form-control"
                      value={timeIn}
                      onChange={handleTimeInChange}
                    />
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-group">
                    <label>Time Out:</label>
                    <input
                      type="time"
                      className="form-control"
                      value={timeOut}
                      onChange={handleTimeOutChange}
                    />
                  </div>
                </div>
              </div>

              <div className="row">
                <div className="col-md-4">
                  <div className="form-group">
                    <label>Date:</label>
                    <input
                      type="date"
                      className="form-control"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="form-group">
                    <label>Status:</label>
                    <select
                      className="form-control"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      required
                    >
                      <option value="Pending">Pending</option>
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="Halfday">Halfday</option>
                      <option value="Leave">Leave</option>
                      <option value="ShortLeave">ShortLeave</option>
                    </select>
                  </div>
                </div>

                {(status === "Leave" ||
                  status === "ShortLeave" ||
                  status === "Halfday") && (
                  <div className="col-12 col-md-4">
                    <label htmlFor="leave-type-policy">Leave Type:</label>
                    <select
                      id="leave-type-policy"
                      value={leaveType}
                      onChange={(e) => setleavetype(e.target.value)}
                      className="form-control"
                    >
                      <option value=" " selected>
                        Select Leave Type
                      </option>{" "}
                      {/* ✅ Visible and selectable */}
                      <option value="plannedleave">Planned Leave</option>
                      <option value="casualleave">Casual Leave</option>
                      <option value="medicalleave">Medical Leave</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Comments:</label>
                <textarea
                  rows="4"
                  className="form-control"
                  value={comments || ""}
                  onChange={(e) => setComments(e.target.value)}
                ></textarea>
              </div>
            </form>
            <div className="button-group" style={{ marginTop: "20px" }}>
              <button onClick={handleCleartime}>Clear Time</button>
              <button onClick={handleSubmit} id="Commonbutton">
                Update Attendance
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

export default EmployeeForm;
