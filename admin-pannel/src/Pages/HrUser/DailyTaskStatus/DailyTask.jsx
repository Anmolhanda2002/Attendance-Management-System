import React, { useEffect, useState } from "react";
import getSwalTheme from "../../../utils/Swaltheme";
import { MdDelete, MdEdit, MdHelp } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../components/utils/AxiosIntance";
import Spinner from "../../../utils/Spinner";
import { ClipLoader } from "react-spinners";
import useIsMobile from "../../../scss/vendors/MobileSetting";
import { useSelector } from "react-redux";
import { FaCheck } from "react-icons/fa"; 
import {
  FcAlphabeticalSortingAz,
  FcAlphabeticalSortingZa,
} from "react-icons/fc";
import { capitalizeEachWord } from "../../../components/Common/common";
import { use } from "react";
const DailyTask = () => {
  const navigate = useNavigate();
  const Swal = getSwalTheme();
  const id = localStorage.getItem("id");
  const isMobile = useIsMobile();
  const logid = localStorage.getItem("id");
  const logip = useSelector((state) => state.ipAddress);
  const theme = useSelector((state) => state.theme);
  const Role = localStorage.getItem("role");
  const [monthFilter, setMonthFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [dailyTask, setDailyTask] = useState([]);
  const [leaveNotification, setLeaveNotification] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [limit, setlimit] = useState(10);
  const [tableLoading, settableloading] = useState(false);
  const [sortOrder, setSortOrder] = useState("desc");
  const [totalHours, settotalhours] = useState(null);

  useEffect(() => {
    const today = new Date();
    const currentMonth = today.getMonth(); // optional, unused now
    const currentYear = today.getFullYear(); // optional, unused now

    const formatDate = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    const start = today;
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);

    setStartDate(formatDate(start));
    setEndDate(formatDate(lastDayOfMonth));
  }, []);

  useEffect(() => {
    fetchDailyTask();
  }, [page, sortOrder, limit, startDate, endDate, searchTerm]);

  const fetchDailyTask = async () => {
    try {
      settableloading(true);
      if (!startDate || !endDate) {
        // ✅ Dates not valid yet — skip API call!
        console.log("Waiting for startDate and endDate...");
        return;
      }
      const result = await axiosInstance.get(`/api/task/getalltask/${id}`, {
        params: {
          page,
          limit,
          search: searchTerm,
          sortOrder,
          startDate,
          endDate,
        },
      });

      setDailyTask(result.data.result);
      setTotal(result.data.total);
      settotalhours(result.data.totalTaskTime);
      setLoading(false);
      settableloading(false);
    } catch (error) {
      console.error("Error fetching Daily Task:", error);
    } finally {
      setLoading(false);
      settableloading(false);
    }
  };

  const handleSortToggle = () => {
    setSortOrder((prevOrder) => (prevOrder === "asc" ? "desc" : "asc"));
  };
  //Page Changes Function For Pagination
  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= Math.ceil(total / limit)) {
      setPage(newPage);
    }
  };
  const handledowloaddailytask = async () => {
    try {
      const response = await axiosInstance.get(
        `/api/task/dailytasklistdonwload`,
        {
          params: { logid, logip },
          responseType: "blob",
        }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "DailyTask.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();

      Swal.fire({
        icon: "success",
        title: "Download Successful!",
        text: "Your DailyTask file has been downloaded.",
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

  const deletetask = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "To Delete this Task",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.delete(`/api/task/deletetask/${id}`, {
          params: { logid, logip },
        });
        fetchDailyTask();
        Swal.fire("Deleted!", "Your Task has been deleted.", "success");
      } catch (error) {
        console.error("Error deleting Tsk:", error);
        Swal.fire(
          "Error!",
          error.response?.data?.message ||
            "There was a problem deleting the Tsk.",
          "error"
        );
      }
    }
  };

  const edittask = async (id) => {
    if (Role === "HR") {
      navigate(`/hrowntaskEdit/${id}`);
    } else if (
      Role === "Employee" ||
      Role == "Manager" ||
      Role == "TeamLeader"
    ) {
      navigate(`/editdailytask/${id}`);
    }
  };
  const handleAddTask = () => {
    if (Role == "HR") {
      navigate("/hraddTask");
    } else if (
      Role == "Employee" ||
      Role == "TeamLeader" ||
      Role == "Manager"
    ) {
      navigate("/adddailytask");
    }
  };
  const handleStartDateChange = (e) => {
    setStartDate(e.target.value);
    console.log(startDate);

    setPage(1);
  };

  const handleEndDateChange = (e) => {
    setEndDate(e.target.value);
    setPage(1);
  };

  const handleLimitChange = (idx) => {
    setlimit(idx);
  };


const completeTask = async (id) => {
  const result = await Swal.fire({
    title: "Are you sure?",
    text: "To Mark this Task as Completed",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, complete it!",
    cancelButtonText: "Cancel",
  });

  if (result.isConfirmed) {
    try {
      await axiosInstance.put(
        `/api/task/completetask/${id}`,
        { logid, logip }
      );
      fetchDailyTask();
      Swal.fire("Completed!", "Your Task has been marked as completed.", "success");
    } catch (error) {
      console.error("Error completing Task:", error);
      Swal.fire(
        "Error!",
        error.response?.data?.message || "There was a problem completing the Task.",
        "error"
      );
    }
  }
}

  const getTimeDifference = (start, end) => {
    // ✅ Return 00:00 if start or end is missing
    if (!start || !end) {
      return "00:00 hrs";
    }

    const [startH, startM] = start.split(":").map(Number);
    const [endH, endM] = end.split(":").map(Number);

    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    let diff = endMinutes - startMinutes;

    // If difference is negative, set to 0
    if (diff < 0) diff = 0;

    const hours = Math.floor(diff / 60)
      .toString()
      .padStart(2, "0");
    const minutes = (diff % 60).toString().padStart(2, "0");

    return `${hours}:${minutes} hrs`;
  };

  return (
    <div>
      {/* Spinner is Loaded  */}
      {loading ? (
        <Spinner />
      ) : (
        <div>
          {/* ------------------------- */}
          <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
            <div className="table-container">
              <div className="upperdiv">
                <div className="row gy-3 align-items-center">
                  <div className="col-12 col-md-4">
                    <input
                      type="text"
                      placeholder="Search Tasks"
                      value={searchTerm}
                      style={{ width: "100%" }}
                      className="form-control"
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-2">
                    {/* <button
                      type="button"
                      id="Commonbutton"
                      onClick={handledowloaddailytask}
                    >
                      Download CSV
                    </button> */}
                  </div>

                  {/* Date Range + Buttons Column */}
                  <div className="col-12 col-md-6">
                    <div className="action-controls">
                      <div className="row g-2 align-items-center">
                        <div className="col-6 col-lg-4">
                          <input
                            type="date"
                            value={startDate}
                            onChange={handleStartDateChange}
                            className="form-control"
                          />
                        </div>
                        <div className="col-6 col-lg-4">
                          <input
                            type="date"
                            className="form-control"
                            value={endDate}
                            onChange={handleEndDateChange}
                          />
                        </div>
                        <div className="col-12 col-lg-4">
                          <button id="Commonbutton" onClick={handleAddTask}>
                            Add Task
                          </button>
                        </div>
                        {/* <div className="col-6 col-lg-3">
                    <button id="Commonbutton" onClick={handleNotificationLeave}>
                      Notification
                    </button>
                  </div> */}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {!isMobile && (
                <table className="modern-table" id="AddEpense">
                  <thead>
                    <tr>
                      <th>
                        Sr No.
                        <span onClick={handleSortToggle}>
                          {sortOrder === "asc" ? (
                            <FcAlphabeticalSortingAz />
                          ) : (
                            <FcAlphabeticalSortingZa />
                          )}
                        </span>
                      </th>
                      <th>Date</th>
                      <th>Task Title</th>
                      <th>
                        Task Type
                        <span onClick={handleSortToggle}>
                          {sortOrder === "asc" ? (
                            <FcAlphabeticalSortingAz />
                          ) : (
                            <FcAlphabeticalSortingZa />
                          )}
                        </span>
                      </th>
                      <th>Start Time</th>
                      <th>End Time</th>
                      <th>Total Hours</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableLoading ? (
                      <tr>
                        <td colSpan="12" className="text-center">
                          <ClipLoader
                            color="#5856d6"
                            size={50}
                            speedMultiplier={1.2}
                          />
                        </td>
                      </tr>
                    ) : dailyTask.length > 0 ? (
                      dailyTask.map((task, index) => (
                        <tr key={task.id}>
                          <td
                            className="viewexpensebyfield"
                            onClick={() => handleviewexpense(task.id)}
                          >
                            #{task.id}
                          </td>
                          <td>{task.date}</td>
                          <td>{capitalizeEachWord(task.task_title)}</td>
                          <td>{capitalizeEachWord(task.task_type)}</td>
                          <td>{task.start_time}</td>
                          <td>{task.time_in}</td>
                          <td>
                            {getTimeDifference(task.start_time, task.time_in)}
                          </td>
                          <td>
                            {task.status === "done" ? (
                              <span className="badge bg-success text-light">
                                done
                              </span>
                            ) : task.status === "blocked" ? (
                              <span className="badge bg-danger text-light">
                                Blocked
                              </span>
                            ) : task.status === "inprogress" ? (
                              <span className="badge bg-warning text-light">
                                In Progress
                              </span>
                            ) : (
                              <span className="badge bg-secondary text-light">
                                Todo
                              </span>
                            )}
                          </td>
                          <td className="actionButton">
                            <MdDelete
                              className="tableDeleteBackground"
                              onClick={() => deletetask(task.id)}
                              style={{
                                cursor: "pointer",
                                color: "red",
                                marginRight: "5px",
                              }}
                            />
                            <MdEdit
                              className="tableEditBackground"
                              onClick={() => edittask(task.id)}
                              style={{ cursor: "pointer", color: "blue" }}
                            />
                            {/* {(() => {
                            const today = new Date()
                              .toISOString()
                              .split("T")[0]; // Format YYYY-MM-DD
                            return task.date === today &&
                              task.status !== "done" ? (
                              <FaCheck
                                onClick={() => completeTask(task.id)}
                                 className="tableEditBackground"
                                style={{
                                  cursor: "pointer",
                                  color: "green",
                                }}
                              />
                            ) : null;
                          })()}  */}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="12"
                          className="text-center"
                          style={{ fontWeight: "bold", fontSize: "large" }}
                        >
                          No Task found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {/* Cards for smaller screens */}
              {isMobile && (
                <div className="card-container">
                  {tableLoading ? (
                    <div className="text-center" style={{ padding: "30px 0" }}>
                      <ClipLoader
                        color="#5856d6"
                        size={50}
                        speedMultiplier={1.2}
                      />
                    </div>
                  ) : dailyTask.length > 0 ? (
                    dailyTask.map((task) => (
                      <div className="card" key={task.id}>
                        <div className="card-header d-flex justify-content-between align-items-center">
                          <div>
                            <span className="ms-2">#{task.id}</span>
                          </div>
                          <div className="card-actions">
                            <MdDelete
                              className="tableDeleteBackground"
                              onClick={() => deletetask(task.id)}
                              style={{
                                cursor: "pointer",
                                color: "red",
                                marginRight: "5px",
                              }}
                            />
                            <MdEdit
                              className="tableEditBackground"
                              onClick={() => edittask(task.id)}
                              style={{ cursor: "pointer", color: "blue" }}
                            />
                          </div>
                        </div>

                        <div className="card-content">
                          <p>
                            <strong>Date:</strong> {task.date}
                          </p>
                          <p>
                            <strong>Task Title:</strong>{" "}
                            {capitalizeEachWord(task.task_title)}
                          </p>
                          <p>
                            <strong>Task Type:</strong>{" "}
                            {capitalizeEachWord(task.task_type)}
                          </p>
                          <p>
                            <strong>Start Time:</strong> {task.start_time}
                          </p>
                          <p>
                            <strong>End Time:</strong> {task.time_in}
                          </p>
                          <p>
                            <strong>Priority:</strong>{" "}
                            {capitalizeEachWord(task.priority)}
                          </p>
                          <p>
                            <strong>Status:</strong>{" "}
                            {capitalizeEachWord(task.status)}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div
                      className="text-center"
                      style={{
                        padding: "30px 0",
                        fontWeight: "bold",
                        fontSize: "large",
                      }}
                    >
                      No Task Found
                    </div>
                  )}
                </div>
              )}

              <div className="table-footer">
                <div className="pagination-grid">
                  <div className="pagination-left">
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
                  </div>

                  <div className="pagination-center">
                    <button
                      className="paginationButton"
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page === 1}
                    >
                      &lt;
                    </button>

                    <span className="pagination-info">
                      {total == 0
                        ? `0-0 of 0 `
                        : `${(page - 1) * limit + 1}-${Math.min(page * limit, total)} of ${total}`}
                    </span>
                    <button
                      className="paginationButton"
                      onClick={() => handlePageChange(page + 1)}
                      disabled={total == 0 || page === Math.ceil(total / limit)}
                    >
                      &gt;
                    </button>
                  </div>

                  <div
                    style={{
                      display: "inline-block",

                      padding: "8px 16px",
                      borderRadius: "12px",
                      fontWeight: "600",
                      fontSize: "16px",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                    }}
                  >
                    ⏱ Total Hours: {totalHours || 0} hrs
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* \---------------------------------------------- */}
        </div>
      )}
    </div>
  );
};

export default DailyTask;
