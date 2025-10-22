import React, { useEffect, useState } from "react";
import { MdDelete, MdEdit, MdOutlineDone, MdCancel } from "react-icons/md";
import { IoIosAdd } from "react-icons/io";
import moment from "moment";
import { FaEye } from "react-icons/fa";
import {
  FcAlphabeticalSortingAz,
  FcAlphabeticalSortingZa,
} from "react-icons/fc";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
const currentMonthIndex = new Date().getMonth() + 1;
const currentYearIndex = new Date().getFullYear();
import { ClipLoader } from "react-spinners";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from "chart.js";

import getSwalTheme from "../../../utils/Swaltheme";
import useIsMobile from "../../../scss/vendors/MobileSetting";
import "../../../scss/css/table.css";
import "../../../scss/css/HeaderDiv.css";
import axiosInstance from "../../../components/utils/AxiosIntance";
import Spinner from "../../../utils/Spinner";
import Graph from "./Graph/Graph";
import { useLocation } from "react-router-dom";

// For time Change
const convertTo12HourFormat = (time) => {
  if (!time) {
    return "N/A";
  }
  if (time == "00:00:00") {
    return "N/A";
  }

  const [hours, minutes, seconds] = time.split(":");

  if (hours === undefined || minutes === undefined || seconds === undefined) {
    return "N/A";
  }

  const parsedHours = parseInt(hours, 10);
  const modifier = parsedHours >= 12 ? "PM" : "AM";
  const normalizedHours = parsedHours % 12 || 12;

  const formattedTime = `${normalizedHours}:${minutes}:${seconds} ${modifier}`;

  if (formattedTime.includes("AM") || formattedTime.includes("PM")) {
    return formattedTime;
  } else {
    return time;
  }
};
// for Graph  component
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

const Attendance = () => {
  const Swal = getSwalTheme();
  const Navigate = useNavigate();
  const userids = useParams();
  const empid = userids.id;

  const logid = localStorage.getItem("id");
  const role = localStorage.getItem("role");
  const logip = useSelector((state) => state.ipAddress);
  const theme = useSelector((state) => state.theme);
  const isMobile = useIsMobile();

  const [loading, setloading] = useState(true);

  //graph=============================

  const [mode, setmode] = useState("Table");
  const [tableLoading, settableLoading] = useState(false);
  const [attendanceData, setAttendanceData] = useState([]);
  const [error, setError] = useState("");
  const [editCommentId, setEditCommentId] = useState(null);
  const [editRecordId, setEditRecordId] = useState(null);
  const [comments, setComments] = useState({});
  const [search, setSearch] = useState("");
  const [recordEdits, setRecordEdits] = useState({});
  const [userSort, setUserSort] = useState({ column: "id", order: "desc" });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [monthFilter, setMonthFilter] = useState(currentMonthIndex);
  const [yearFilter, setYearFilter] = useState(currentYearIndex);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [limit, setlimit] = useState(10);
  const [showsearch, setShowSearch] = useState(true);
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const employeeType = queryParams.get("status") || queryParams.get("employee");
  const [userdata, setUserdata] = useState({});
  useEffect(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    console.log("Employee Type:", employeeType);

    const formatDate = (date) => {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    };

    if (employeeType === "leave") {
      // ✅ Leave: Jan–Jun or Jul–Dec session
      let sessionStart, sessionEnd;
      if (month < 6) {
        sessionStart = new Date(year, 0, 1); // Jan 1
        sessionEnd = new Date(year, 5, 30); // Jun 30
      } else {
        sessionStart = new Date(year, 6, 1); // Jul 1
        sessionEnd = new Date(year, 11, 31); // Dec 31
      }

      setStartDate(formatDate(sessionStart));
      setEndDate(formatDate(sessionEnd));
      setShowSearch(false);
      setStatusFilter("AllLeave");
    } else if (employeeType === "attendance") {
      console.log("Employee Type: Attendance");
      // ✅ Only empid: full current month
      const start = new Date(year, month, 1); // 1st of month
      const end = new Date(year, month + 1, 0); // last day of month
      setStartDate(formatDate(start));
      setEndDate(formatDate(end));
      setShowSearch(false);
      setStatusFilter("");
    } else if (employeeType === "todayleave") {
      // ✅ Today Leave: today only
      setStartDate(formatDate(today));
      setEndDate(formatDate(today));
      setStatusFilter("AllLeave");
      setShowSearch(false);
    } else {
      // ✅ Default: today to end of current month
      const lastDayOfMonth = new Date(year, month + 1, 0);
      setStartDate(formatDate(today));
      setEndDate(formatDate(lastDayOfMonth));
      setStatusFilter("");
      setShowSearch(true);
    }
  }, [empid, employeeType]);

  // useEffect(() => {
  //   const today = new Date();
  //   const year = today.getFullYear();
  //   const month = today.getMonth(); // 0 = Jan

  //   const formatDate = (date) => {
  //     const y = date.getFullYear();
  //     const m = String(date.getMonth() + 1).padStart(2, "0");
  //     const d = String(date.getDate()).padStart(2, "0");
  //     return `${y}-${m}-${d}`;
  //   };

  //   if (employeeType === "leave") {
  //     // Leave: session-based date range
  //     let sessionStart, sessionEnd;
  //     if (month < 6) {
  //       sessionStart = new Date(year, 0, 1);   // Jan 1
  //       sessionEnd = new Date(year, 5, 30);    // Jun 30
  //     } else {
  //       sessionStart = new Date(year, 6, 1);   // Jul 1
  //       sessionEnd = new Date(year, 11, 31);   // Dec 31
  //     }

  //     setStartDate(formatDate(sessionStart));
  //     setEndDate(formatDate(sessionEnd));
  //     setStatusFilter("AllLeave");
  //   } else {
  //     // Not leave: today to end of current month
  //     const lastDayOfMonth = new Date(year, month + 1, 0);
  //     setStartDate(formatDate(today));
  //     setEndDate(formatDate(lastDayOfMonth));
  //     setStatusFilter("");
  //   }
  // }, [employeeType]);

  useEffect(() => {
    async function fetchAttendance() {
      setAttendanceData([]);
      try {
        setAttendanceData([]);
        setTotal(0);
        settableLoading(true);

        if (!startDate || !endDate) {
          // ✅ Dates not valid yet — skip API call!
          console.log("Waiting for startDate and endDate...");
          return;
        }

        const response = await axiosInstance.get(`/admin/getattendance`, {
          params: {
            page,
            limit,
            search,
            sort: userSort,
            month: monthFilter,
            year: yearFilter,
            startDate,
            endDate,
            status: statusFilter,
            empid,
            role,
          },
        });
        if (response.data.success) {
          setAttendanceData(response.data.attendance);
          setTotal(response.data.total);
          setUserdata(response.data.userDetails);
          // console.log("userdata:", response.data.attendance.userDetails);
          settableLoading(false);
        } else {
          setError("Failed to fetch data.");
        }
      } catch (error) {
        setError("An error occurred while fetching data.");
        console.error("Error fetching attendance data:", error);
      } finally {
        setloading(false);
        settableLoading(false);
      }
    }

    fetchAttendance();
  }, [
    page,
    userSort,
    search,
    monthFilter,
    yearFilter,
    startDate,
    endDate,
    statusFilter,
    role,
    limit,
  ]);

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= Math.ceil(total / limit)) {
      setPage(newPage);
    }

  };





  const handleSorting = (column) => {
    setUserSort((prevSort) => ({
      column,
      order:
        prevSort.column === column && prevSort.order === "asc" ? "desc" : "asc",
    }));
    setPage(1);
  };

  const handleMonthChange = (e) => {
    setMonthFilter(e.target.value);
    setPage(1);
  };

  const handleStartDateChange = (e) => {
    setStartDate(e.target.value);
    setPage(1);
  };

  const handleEndDateChange = (e) => {
    setEndDate(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const handleYearChange = (e) => {
    setYearFilter(e.target.value);
    setPage(1);
  };

  function formatDate(dateString) {
    const options = { year: "numeric", month: "long", day: "numeric" };
    return new Date(dateString).toLocaleDateString([], options);
  }

  const handleCommentChange = (id, event) => {
    setComments((prevComments) => ({
      ...prevComments,
      [id]: event.target.value,
    }));
  };

  const handleRecordChange = (field, event) => {
    setRecordEdits((prevEdits) => ({
      ...prevEdits,
      [field]: event.target.value,
    }));
  };

  const handleShowComment = (comment) => {
    Swal.fire({
      title: "Comment",
      text: comment,
      icon: "info",
      confirmButtonText: "Close",
    });
  };
  const handleAddComment = (record) => {
    Swal.fire({
      title: "Add Comment",
      input: "textarea",
      inputPlaceholder: "Type your comment...",
      inputValue: "",
      showCancelButton: true,
      confirmButtonText: "Save",
      preConfirm: (comment) => {
        if (!comment) {
          Swal.showValidationMessage("Please enter a comment");
        }
        return comment;
      },
      didOpen: () => {
        const input = Swal.getInput();
        input.addEventListener("input", () => {
          const words = input.value.split(/\s+/).filter(Boolean);
          if (words.length > 20) {
            const tooltip = document.createElement("span");
            tooltip.textContent = "Click for full comment";
            tooltip.style.position = "absolute";
            tooltip.style.top = "0";
            tooltip.style.left = "0";
            tooltip.style.backgroundColor = "#fff";
            tooltip.style.border = "1px solid #ccc";
            tooltip.style.padding = "4px";
            tooltip.style.zIndex = "1000";
            tooltip.style.cursor = "pointer";
            tooltip.style.display = "none";

            input.parentElement.appendChild(tooltip);

            input.addEventListener("mouseover", () => {
              tooltip.textContent = input.value;
              tooltip.style.display = "block";
            });
            input.addEventListener("mouseout", () => {
              tooltip.style.display = "none";
            });
          }
        });
      },
    }).then((result) => {
      if (result.isConfirmed) {
        const newComment = result.value;
        handleSaveComment(record.id, newComment);
      }
    });
  };

  const handleSaveComment = async (id, comment) => {
    try {
      await axiosInstance.put(
        `/admin/savecomment/${id}`,
        { comment },
        {
          params: { logid, logip },
        }
      );
      setAttendanceData((prevData) =>
        prevData.map((record) =>
          record.id === id ? { ...record, comment } : record
        )
      );
      Swal.fire("Success!", "Comment saved successfully!", "success");
    } catch (error) {
      setError("An error occurred while saving the comment.");
      console.error("Error saving comment:", error);
      Swal.fire("Error!", "Failed to save comment.", "error");
    }
  };

  const handleSaveRecord = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to save this record?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, save it!",
      cancelButtonText: "No, cancel!",
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.put(
          `/admin/saverecord/${id}`,
          {
            id,
            ...recordEdits,
          },
          {
            params: { logid, logip },
          }
        );

        setAttendanceData((prevData) =>
          prevData.map((record) =>
            record.id === id ? { ...record, ...recordEdits } : record
          )
        );
        setEditRecordId(null);
        setEditCommentId(null);

        Swal.fire({
          icon: "success",
          title: "Saved!",
          text: "The record has been saved.",
          confirmButtonText: "OK",
        });
      } catch (error) {
        setError("An error occurred while saving the record.");
        console.error("Error saving record:", error);

        Swal.fire({
          icon: "error",
          title: "Error!",
          text: "Failed to save the record. Please try again.",
          confirmButtonText: "OK",
        });
      }
    }
  };

  const handleCancelRecord = () => {
    setEditRecordId(null);
    setEditCommentId(null);
  };

  const handleDeleteButtonClick = async (id) => {
    await deleteAttendance(id);
  };

  const deleteAttendance = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "to delete this attendance",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "No, cancel!",
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.delete(`/admin/deleteattendance/${id}`, {
          params: { logid, logip },
        });

        setAttendanceData((prevData) =>
          prevData.filter((record) => record.id !== id)
        );
        setTotal((prevTotal) => prevTotal - 1);

        Swal.fire({
          icon: "success",
          title: "Deleted!",
          text: "The attendance record has been deleted.",
          confirmButtonText: "OK",
        });
      } catch (error) {
        setError("An error occurred while deleting the record.");
        console.error("Error deleting record:", error);

        Swal.fire({
          icon: "error",
          title: "Error!",
          text: "Failed to delete the record. Please try again.",
          confirmButtonText: "OK",
        });
      }
    }
  };

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const status = ["Present", "Absent", "Halfday", "Leave", "ShortLeave"];

  const years = Array.from(
    new Set(attendanceData.map((record) => new Date(record.date).getFullYear()))
  );

  const handleLimitChange = (newlimit) => {
    setlimit(newlimit);
  };

  const handleviewuser = (id) => {
    Navigate(`/viewuser/${id}`);
  };

  const handledowloadattendance = async () => {
    try {
      const response = await axiosInstance.get(`/admin/allattendancedownload`, {
        params: {
          logid,
          logip,
          search: search || "",
          startDate: startDate || "",
          endDate: endDate || "",
          status: statusFilter || "",
          month: monthFilter || "",
          year: yearFilter || "",
          empid: empid || "",
          role: role || "",
        },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Attendance.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();

      Swal.fire({
        icon: "success",
        title: "Download Successful!",
        text: "Your attendance file has been downloaded.",
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (error) {
      console.error(error);

      Swal.fire({
        icon: "error",
        title: "Download Failed!",
        text: "There was an error downloading the file.",
        confirmButtonText: "Try Again",
      });
    }
  };

  const handleEditRecord = (id) => {
    Navigate(`/editattendace/${id}`);
  };

  const handleAddAttendance = () => {
    Navigate(`/addadminattendance`);
  };

  const modes = ["Table", "Graph"];

  const handlemodeChange = (event) => {
    setmode(event.target.value);
  };

  useEffect(() => {
    function workingHours() {}
  });

  const handleViewUserAgent = (useragent) => {
    Swal.fire({
      title: `User Agent ${useragent}`,
      showClass: {
        popup: `
      animate__animated
      animate__fadeInUp
      animate__faster
    `,
      },
      hideClass: {
        popup: `
      animate__animated
      animate__fadeOutDown
      animate__faster
    `,
      },
    });
  };
  const handleDownloadReport = async () => {
    try {
      const response = await axiosInstance.get(
        `/admin/downlaodattendancereport`,
        {
          params: { start_date: startDate, end_date: endDate },
        }
      );

      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: "text/csv" })
      );
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "attendance_summary.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to download report:", error);
      alert("Could not download the report.");
    }
  };
const parseSlotTime = (slotTime) => {
  console.log("Parsing slotTime:", slotTime);

  if (!slotTime) return [];

  try {
    // Already an object/array
    if (typeof slotTime === "object") {
      return Array.isArray(slotTime) ? slotTime : [];
    }

    // If string, parse it
    const parsed = JSON.parse(slotTime);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Parse error:", err);
    return [];
  }
};


// ✅ Button click handler
// const handleButtonClick = (slotTime) => {
//   let slots = [];

//   try {
//     // If slotTime is a string, parse it
//     slots = typeof slotTime === "string" ? JSON.parse(slotTime) : slotTime;
//   } catch (error) {
//     console.error("Invalid slot_time format:", slotTime, error);
//     Swal.fire("Error", "Invalid slot data format.", "error");
//     return;
//   }

//   handleShowSlots(slots);
// };


// ✅ Button click handler
const handleButtonClick = (slotTime) => {
  let slots = [];

  try {
    if (!slotTime) {
      slots = [];
    } else if (typeof slotTime === "string") {
      // Some DBs return stringified twice, so parse safely
      slots = JSON.parse(slotTime);

      // If it's still a string inside array, parse again
      if (typeof slots === "string") {
        slots = JSON.parse(slots);
      }
    } else {
      slots = slotTime;
    }

    if (!Array.isArray(slots)) {
      slots = [slots];
    }
  } catch (error) {
    console.error("Invalid slot_time format:", slotTime, error);
    Swal.fire("Error", "Invalid slot data format.", "error");
    return;
  }

  handleShowSlots(slots);
};

// ✅ Your swal function with TABLE display
const handleShowSlots = (slots) => {
  if (!slots || slots.length === 0) {
    Swal.fire("No Slots", "No attendance slots available.", "info");
    return;
  }

  const getMinutes = (inTime, outTime) => {
    if (!inTime || !outTime) return 0;
    const [h1, m1, s1] = inTime.split(":").map(Number);
    const [h2, m2, s2] = outTime.split(":").map(Number);
    const t1 = h1 * 3600 + m1 * 60 + s1;
    const t2 = h2 * 3600 + m2 * 60 + s2;
    return Math.max(0, Math.floor((t2 - t1) / 60));
  };

  // Build rows for table
  const rowsHtml = slots
    .map((slot, i) => {
      const workedMinutes = getMinutes(slot.in_time, slot.out_time);
      const hours = Math.floor(workedMinutes / 60);
      const minutes = workedMinutes % 60;

      return `
        <tr>
          <td style="padding:6px; border:1px solid #ddd;">${i + 1}</td>
          <td style="padding:6px; border:1px solid #ddd;">${slot.in_time || "-"}</td>
          <td style="padding:6px; border:1px solid #ddd;">${slot.out_time || "-"}</td>
          <td style="padding:6px; border:1px solid #ddd;">${hours}h ${minutes}m</td>
        </tr>
      `;
    })
    .join("");

  const totalMinutes = slots.reduce(
    (total, s) => total + getMinutes(s.in_time, s.out_time),
    0
  );
  const totalHours = Math.floor(totalMinutes / 60);
  const totalMins = totalMinutes % 60;

  Swal.fire({
    title: "Attendance Slots",
    html: `
      <table style="width:100%; border-collapse:collapse; margin-top:10px;">
        <thead>
          <tr>
            <th style="padding:6px; border:1px solid #ddd;">Slot</th>
            <th style="padding:6px; border:1px solid #ddd;">In</th>
            <th style="padding:6px; border:1px solid #ddd;">Out</th>
            <th style="padding:6px; border:1px solid #ddd;">Worked</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <hr/>
      <p style="font-weight:bold; font-size:16px; text-align:right;">
        🔥 Total Worked: ${totalHours}h ${totalMins}m
      </p>
    `,
    width: 600,
    confirmButtonText: "Close",
  });
};


  return (
    <div>
      {loading ? (
        <Spinner />
      ) : (
        <>
          {/* ----------------------------------------------------------------------------- */}

          <div>
            {mode === "Table" ? (
              <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
                <div className="table-container">
                  <div className="upperdiv">
                    <div className="row gy-3 align-items-center ">
                      <div className="col-12 col-md-4">
                        {showsearch ? (
                          <input
                            type="text"
                            placeholder="Search by Employee ID"
                            value={search}
                            onChange={handleSearch}
                            style={{ width: "100%" }}
                            className="form-control"
                          />
                        ) : (
                          ""
                        )}
                      </div>

                      <div className="col-12 col-md-8">
                        <div className="action-controls">
                          <button
                            id="Commonbutton"
                            onClick={handleDownloadReport}
                          >
                            Download Report
                          </button>
                          <button
                            onClick={handledowloadattendance}
                            id="Commonbutton"
                          >
                            Download
                          </button>

                          <button
                            id="Commonbutton"
                            onClick={handleAddAttendance}
                          >
                            Add Attendance
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="row gy-3 gx-3 align-items-center mt-3">
                      {/* Month Filter */}
                      {/* <div className="col-6 col-md-2">
                        <select
                          value={monthFilter}
                          onChange={handleMonthChange}
                          className="form-select w-100"
                        >
                          <option value="">All Months</option>
                          {months.map((item, index) => (
                            <option key={index} value={index + 1}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div> */}

                      {/* Year Filter */}
                      {/* <div className="col-6 col-md-2">
                        <select
                          value={yearFilter}
                          onChange={handleYearChange}
                          className="form-select w-100"
                        >
                          <option value="">All Years</option>
                          {years.map((year, index) => (
                            <option key={index} value={year}>
                              {year}
                            </option>
                          ))}
                        </select>
                      </div> */}

                      {/* Date Filters - shown only in Table mode */}
                      {mode === "Table" && (
                        <>
                          <div className="col-6 col-md-2">
                            <input
                              type="date"
                              value={startDate}
                              onChange={handleStartDateChange}
                              className="form-control w-100"
                            />
                          </div>
                          <div className="col-6 col-md-2">
                            <input
                              type="date"
                              value={endDate}
                              onChange={handleEndDateChange}
                              className="form-control w-100"
                            />
                          </div>
                        </>
                      )}

                      {/* Status Filter */}
                      <div className="col-6 col-md-2">
                        <select
                          value={statusFilter}
                          onChange={handleStatusChange}
                          className="form-select w-100"
                        >
                          <option value="">Status</option>
                          <option value="AllLeave" hidden>
                            All Leave
                          </option>
                          {status.map((item, index) => (
                            <option key={index} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Mode Switch */}
                      <div className="col-6 col-md-2">
                        <select
                          value={mode}
                          onChange={handlemodeChange}
                          className="form-select w-100"
                        >
                          {modes.map((item, index) => (
                            <option key={index} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {!isMobile && (
                    <>
                      <table className="modern-table">
                        <thead>
                          <tr>
                            <th>
                              #ID{" "}
                              <span onClick={() => handleSorting("id")}>
                                {userSort.column === "id" ? (
                                  userSort.order === "asc" ? (
                                    <FcAlphabeticalSortingAz />
                                  ) : (
                                    <FcAlphabeticalSortingZa />
                                  )
                                ) : (
                                  <FcAlphabeticalSortingAz />
                                )}
                              </span>
                            </th>
                            <th>Employee</th>
                            <th>In Time</th>
                            <th>Out Time</th>
                            <th>
                              Date
                              <span onClick={() => handleSorting("date")}>
                                {userSort.column === "date" ? (
                                  userSort.order === "asc" ? (
                                    <FcAlphabeticalSortingAz />
                                  ) : (
                                    <FcAlphabeticalSortingZa />
                                  )
                                ) : (
                                  <FcAlphabeticalSortingAz />
                                )}
                              </span>
                            </th>
                            <th>Working Hours</th>
                            <th>Status</th>
                            <th>Comment</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tableLoading ? (
                            <tr >
                              <td colSpan="12" className="text-center">
                                <ClipLoader
                                  color="#6360FF"
                                  size={40}
                                  speedMultiplier={1.2}
                                />
                              </td>
                            </tr>
                          ) : attendanceData.length > 0 ? (
                            attendanceData.map((record) => (
                              <tr key={record.id}  >
                                <td
                                  className="viewuserbyfield"
                                  onClick={() => handleviewuser(record.user_id)}
                                >
                                  #{record.id}
                                </td>
                                <td
                                  className="viewuserbyfield"
                                  onClick={() => handleviewuser(record.user_id)}
                                >
                                  {record.fullname}
                                </td>
                                <td style={{cursor:"pointer"}} onClick={() => {
                                console.log("userdata:", record.userDetails.userslot);
    if (record.userDetails.userslot) {
console.log("Slots:", record.slot_time);
      handleButtonClick(record.slot_time);
    }
  }}>
                                  {editRecordId === record.id ? (
                                    <input
                                      type="text"
                                      value={recordEdits.in_time}
                                      onChange={(e) =>
                                        handleRecordChange("in_time", e)
                                      }
                                      className="form-control"
                                    />
                                  ) : (
                                    convertTo12HourFormat(record.in_time)
                                  )}
                                </td>
                                <td style={{cursor:"pointer"}} onClick={() => {
                                console.log("userdata:", record.userDetails.userslot);
    if (record.userDetails.userslot) {
console.log("Slots:", record.slot_time);
      handleButtonClick(record.slot_time);
    }
  }}>
                                  {editRecordId === record.id ? (
                                    <input
                                      type="text"
                                      value={recordEdits.out_time}
                                      onChange={(e) =>
                                        handleRecordChange("out_time", e)
                                      }
                                      className="form-control"
                                    />
                                  ) : (
                                    convertTo12HourFormat(record.out_time)
                                  )}
                                </td>
                                <td style={{cursor:"pointer"}} onClick={() => {
                                console.log("userdata:", record.userDetails.userslot);
    if (record.userDetails.userslot) {
console.log("Slots:", record.slot_time);
      handleButtonClick(record.slot_time);
    }
  }}>
                                  {editRecordId === record.id ? (
                                    <input
                                      type="date"
                                      value={recordEdits.date}
                                      onChange={(e) =>
                                        handleRecordChange("date", e)
                                      }
                                      className="form-control"
                                    />
                                  ) : (
                                    formatDate(record.date)
                                  )}
                                </td>
                                <td style={{cursor:"pointer"}} onClick={() => {
                                console.log("userdata:", record.userDetails.userslot);
    if (record.userDetails.userslot) {
console.log("Slots:", record.slot_time);
      handleButtonClick(record.slot_time);
    }
  }}>
                                  {(() => {
                                    if (record.in_time != null) {
                                      const inTime = moment(
                                        record.in_time,
                                        "HH:mm:ss"
                                      );

                                      let outTime = record.out_time
                                        ? moment(record.out_time, "HH:mm:ss")
                                        : moment(); // use current time

                                      // If outTime is before inTime, return 0
                                      if (outTime.isBefore(inTime)) {
                                        return "0 hrs 0 mins";
                                      }

                                      const duration = moment.duration(
                                        outTime.diff(inTime)
                                      );
                                      const hours = Math.floor(
                                        duration.asHours()
                                      );
                                      const minutes = duration.minutes();

                                      return `${hours} hrs ${minutes} mins`;
                                    } else {
                                      return "N/A";
                                    }
                                  })()}
                                </td>

                                <td style={{cursor:"pointer"}} onClick={() => {
                                console.log("userdata:", record.userDetails.userslot);
    if (record.userDetails.userslot) {
console.log("Slots:", record.slot_time);
      handleButtonClick(record.slot_time);
    }
  }}>
                                  {editRecordId === record.id ? (
                                    <select
                                      value={recordEdits.status}
                                      onChange={(e) =>
                                        handleRecordChange("status", e)
                                      }
                                      className="form-control"
                                    >
                                      {status.map((s, i) => (
                                        <option key={i} value={s}>
                                          {s}
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <span
                                      className={`badge ${
                                        record.status === "Absent"
                                          ? "text-bg-danger"
                                          : record.status === "Halfday"
                                            ? "text-bg-warning"
                                            : record.status === "Present"
                                              ? "text-bg-success"
                                              : record.status === "Leave"
                                                ? "text-bg-info"
                                                : "bg-secondary"
                                      } text-light`}
                                    >
                                      {record.status
                                        ? record.status
                                        : "Pending"}
                                    </span>
                                  )}
                                </td>
                                <td>
                                  {editCommentId === record.id ? (
                                    <div className="d-flex align-items-center gap-2">
                                      <textarea
                                        className="form-control"
                                        value={comments[record.id] || ""}
                                        onChange={(e) =>
                                          handleCommentChange(record.id, e)
                                        }
                                      />
                                      <MdOutlineDone
                                        onClick={() =>
                                          handleSaveComment(record.id)
                                        }
                                      />
                                      <MdCancel
                                        onClick={() => setEditCommentId(null)}
                                      />
                                    </div>
                                  ) : (
                                    <div className="d-flex align-items-center gap-2">
                                      <span
                                        title={record.comment}
                                        onClick={() =>
                                          handleShowComment(record.comment)
                                        }
                                        className="text-truncate"
                                        style={{
                                          maxWidth: "160px",
                                          cursor: "pointer",
                                        }}
                                      >
                                        {record.comment
                                          ? record.comment.slice(0, 20) +
                                            (record.comment.length > 20
                                              ? "..."
                                              : "")
                                          : ""}
                                      </span>

                                      {!record.comment && (
                                        <IoIosAdd
                                          onClick={() =>
                                            handleAddComment(record)
                                          }
                                        />
                                      )}
                                    </div>
                                  )}
                                </td>
                                <td>
                                  {editRecordId === record.id ? (
                                    <>
                                      <MdOutlineDone
                                        className="text-success"
                                        onClick={() =>
                                          handleSaveRecord(record.id)
                                        }
                                      />
                                      <MdCancel
                                        className="text-danger"
                                        onClick={handleCancelRecord}
                                      />
                                    </>
                                  ) : (
                                    <div className="nowrap">
                                      <MdDelete
                                        className="tableDeleteBackground"
                                        onClick={() =>
                                          handleDeleteButtonClick(record.id)
                                        }
                                        style={{
                                          cursor: "pointer",
                                          color: "red",
                                          marginRight: "5px",
                                        }}
                                      />
                                      <MdEdit
                                        className="tableEditBackground"
                                        onClick={() =>
                                          handleEditRecord(record.id)
                                        }
                                        style={{
                                          cursor: "pointer",
                                          color: "blue",
                                        }}
                                      />
                                      <FaEye
                                        onClick={() =>
                                          handleViewUserAgent(record.useragent)
                                        }
                                      />
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td
                                colSpan="12"
                                className="text-center fw-bold fs-5"
                              >
                                No attendance data found
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>

                      <div className="table-footer">
                        <div className="pagination-grid">
                          <div className="pagination-left">
                            <span className="pagination-label">
                              Rows per page:
                            </span>
                            <select
                              value={limit}
                              onChange={(e) =>
                                handleLimitChange(Number(e.target.value))
                              }
                            >
                              <option value={10}>10</option>
                              <option value={15}>15</option>
                              <option value={25}>25</option>
                            </select>
                          </div>
                          <div className="pagination-center">
                            <button
                              className="paginationButton"
                              onClick={() => handlePageChange(page - 1)}
                              disabled={page === 1}
                            >
                              &lt;
                            </button>
                            {total > 0 ? (
                              <span className="pagination-info">
                                {(page - 1) * limit + 1}-
                                {Math.min(page * limit, total)} of {total}
                              </span>
                            ) : (
                              <span className="pagination-info">0-0 of 0</span>
                            )}

                            <button
                              className="paginationButton"
                              onClick={() => handlePageChange(page + 1)}
                              disabled={
                                total == 0 || page === Math.ceil(total / limit)
                              }
                            >
                              &gt;
                            </button>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {isMobile && (
                    <div className="card-container">
                      {tableLoading ? (
                        <div className="text-center py-4">
                          <ClipLoader
                            color="#FE7743"
                            size={40}
                            speedMultiplier={1.2}
                          />
                        </div>
                      ) : attendanceData.length > 0 ? (
                        attendanceData.map((record) => (
                          <div className="card" key={record.id}>
                            <div className="card-header d-flex justify-content-between">
                              <span>#{record.id}</span>
                              <div>
                                <MdDelete
                                  className="tableDeleteBackground"
                                  onClick={() =>
                                    handleDeleteButtonClick(record.id)
                                  }
                                  style={{
                                    cursor: "pointer",
                                    color: "red",
                                    marginRight: "5px",
                                  }}
                                />
                                <MdEdit
                                  className="tableEditBackground"
                                  onClick={() => handleEditRecord(record.id)}
                                  style={{ cursor: "pointer", color: "blue" }}
                                />
                                <FaEye
                                  onClick={() =>
                                    handleViewUserAgent(record.useragent)
                                  }
                                />
                              </div>
                            </div>
                            <div className="card-content">
                              <p>
                                <strong>Employee:</strong> {record.fullname}
                              </p>
                              <p>
                                <strong>In Time:</strong>{" "}
                                {convertTo12HourFormat(record.in_time)}
                              </p>
                              <p>
                                <strong>Out Time:</strong>{" "}
                                {convertTo12HourFormat(record.out_time)}
                              </p>
                              <p>
                                <strong>Date:</strong> {formatDate(record.date)}
                              </p>
                              <p>
                                <strong>Working Hours: </strong>
                                {(() => {
                                  if (
                                    record.in_time != null &&
                                    record.out_time != null
                                  ) {
                                    const inTime = moment(
                                      record.in_time,
                                      "HH:mm:ss"
                                    );
                                    const outTime = moment(
                                      record.out_time,
                                      "HH:mm:ss"
                                    );

                                    const duration = moment.duration(
                                      outTime.diff(inTime)
                                    );
                                    const hours = Math.floor(
                                      duration.asHours()
                                    );
                                    const minutes = duration.minutes();

                                    return `${hours} hrs ${minutes} mins`;
                                  } else {
                                    return `N/a`;
                                  }
                                })()}
                              </p>
                              <p>
                                <strong>Status:</strong> {record.status}
                              </p>
                              {record.comment && (
                                <p>
                                  <strong>Comment:</strong> {record.comment}
                                </p>
                              )}
                            </div>
                            <div className="card-footer">
                              <span
                                className={`badge ${
                                  record.status === "Absent"
                                    ? "bg-danger"
                                    : record.status === "Halfday"
                                      ? "bg-warning"
                                      : record.status === "Present"
                                        ? "bg-success"
                                        : "bg-info"
                                } text-light`}
                              >
                                {record.status}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-4 fw-bold fs-5">
                          No attendance data found
                        </div>
                      )}

                      <div className="pagination-mobile">
                        <span className="pagination-label">Rows per page:</span>
                        <select
                          value={limit}
                          onChange={(e) =>
                            handleLimitChange(Number(e.target.value))
                          }
                        >
                          <option value={10}>10</option>
                          <option value={15}>15</option>
                          <option value={25}>25</option>
                        </select>

                        <span className="pagination-info">
                          {(page - 1) * limit + 1}-
                          {Math.min(page * limit, total)} of {total}
                        </span>

                        <button
                          className="paginationButton"
                          onClick={() => handlePageChange(page - 1)}
                          disabled={page === 1}
                        >
                          &lt;
                        </button>
                        <button
                          className="paginationButton"
                          onClick={() => handlePageChange(page + 1)}
                          disabled={page === Math.ceil(total / limit)}
                        >
                          &gt;
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="upperdiv">
                  <div className="row gx-2 gy-2 align-items-center flex-wrap">
                    {/* Month Filter */}
                    <div className="col-6 col-md-2">
                      <select
                        value={monthFilter}
                        onChange={handleMonthChange}
                        className="form-select w-100"
                      >
                        <option value="">All Months</option>
                        {months.map((item, index) => (
                          <option key={index} value={index + 1}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Year Filter */}
                    <div className="col-6 col-md-2">
                      <select
                        value={yearFilter}
                        onChange={handleYearChange}
                        className="form-select w-100"
                      >
                        <option value="">All Years</option>
                        {years.map((year, index) => (
                          <option key={index} value={year}>
                            {year}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Status Filter */}
                    <div className="col-6 col-md-2">
                      <select
                        value={statusFilter}
                        onChange={handleStatusChange}
                        className="form-select w-100"
                      >
                        <option value="">Status</option>
                        {status.map((item, index) => (
                          <option key={index} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Mode Switch */}
                    <div className="col-6 col-md-2">
                      <select
                        value={mode}
                        onChange={handlemodeChange}
                        className="form-select w-100"
                      >
                        {modes.map((item, index) => (
                          <option key={index} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Start Date (Only if Table Mode) */}
                    {mode === "Table" && (
                      <>
                        <div className="col-6 col-md-2">
                          <input
                            type="date"
                            value={startDate}
                            onChange={handleStartDateChange}
                            className="form-control w-100"
                          />
                        </div>
                        <div className="col-6 col-md-2">
                          <input
                            type="date"
                            value={endDate}
                            onChange={handleEndDateChange}
                            className="form-control w-100"
                          />
                        </div>
                      </>
                    )}

                    {/* Action Buttons */}
                    <div className="col-12 col-md-auto d-flex gap-2 justify-content-end">
                      <button
                        onClick={handledowloadattendance}
                        id="Commonbutton"
                      >
                        Download
                      </button>
                      <button onClick={handleAddAttendance} id="Commonbutton">
                        Add Attendance
                      </button>
                    </div>
                  </div>
                </div>

                <Graph months={monthFilter} year={yearFilter} />
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Attendance;
