import React, { useEffect, useState } from "react";
import getSwalTheme from "../../../utils/Swaltheme";
import { MdDelete, MdEdit, MdHelp } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../components/utils/AxiosIntance";
import Spinner from "../../../utils/Spinner";
import { ClipLoader } from "react-spinners";
import useIsMobile from "../../../scss/vendors/MobileSetting";
import { useSelector } from "react-redux";
import {
  FcAlphabeticalSortingAz,
  FcAlphabeticalSortingZa,
} from "react-icons/fc";
import { capitalizeEachWord } from "../../../components/Common/common";
import { use } from "react";
import { set } from "lodash";
let debounceTimeout = null;
const ManageDailyTask = () => {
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


  const [departments, setNewDepartment] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [allUserIds, setAllUserIds] = useState([]);
    const [isFocused, setIsFocused] = useState(false);
      const [showDropdown, setShowDropdown] = useState(false);
        const [options, setOptions] = useState([]);
  // function and fetch data start
  useEffect(() => {
    const RoleBased = () => {
      if (Role !== "Admin") {
        navigate("/unauthorized");
      }
    };
    RoleBased();
  });
  //FUNCTION to set today date and last date
  useEffect(() => {
    const today = new Date();
    const currentMonth = today.getMonth(); // 0 = Jan
    const currentYear = today.getFullYear();

    const formatDate = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    // ✅ Start date is today
    const start = today;

    // ✅ End date is last day of current month
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);

    setStartDate(formatDate(start));
    setEndDate(formatDate(lastDayOfMonth));
  }, []);

  useEffect(() => {
    fetchDailyTask();
  }, [
    page,
    sortOrder,
    limit,
    startDate,
    endDate,
    searchTerm,
    selectedDepartment,
  ]);

  const fetchDailyTask = async () => {
    try {
      settableloading(true);
      if (!startDate || !endDate) {
        // ✅ Dates not valid yet — skip API call!
        console.log("Waiting for startDate and endDate...");
        return;
      }
      const result = await axiosInstance.get("/api/task/getalltaskadmin", {
        params: {
          page,
          limit,
          search: searchTerm,
          sortOrder,
          department_id: selectedDepartment,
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

  useEffect(() => {
    const fetchdepartment = async () => {
      try {
        const result = await axiosInstance.get("/admin/getdeparmentdetail");
        setNewDepartment(result.data.departments);
      } catch (error) {
        console.log(error);
      }
    };
    fetchdepartment();
  }, []);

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
        await axiosInstance.delete(`/api/task/deletetaskadmin/${id}`, {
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
    if (Role === "Admin") {
      navigate(`/admineditdailytask/${id}`);
    } else if (Role === "Employee") {
      navigate(`/editdailytask/${id}`);
    }
  };
  const handleAddTask = () => {
    if (Role == "HR") {
      navigate("/hraddTask");
    } else if (Role == "Employee") {
      navigate("/adddailytask");
    }
  };
  const handleStartDateChange = (e) => {
    setStartDate(e.target.value);
    setPage(1);
  };

  const handleEndDateChange = (e) => {
    setEndDate(e.target.value);
    setPage(1);
  };

  const handleLimitChange = (idx) => {
    setlimit(idx);
  };

  //function to fetch data end

  // Show table task manager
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

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const response = await axiosInstance.get("/api/message/viewoption");
        const fetchedOptions = response.data.map((option) => ({
          empid: option.empid,
          value: option.value,
          label: option.label,
        }));
        setOptions(fetchedOptions);
        const userIds = response.data.map((option) => option.value);
        setAllUserIds(userIds);
      } catch (error) {
        console.error("Error fetching options:", error);
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "Failed to fetch options. Please try again later.",
        });
      }
    };

    fetchOptions();
  }, []);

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
    setSearchTerm(option.label);
    setShowDropdown(false);
  };

  const handleInputChange = (e) => {
    const newSearch = e.target.value;
    setSearchTerm(newSearch);
    setShowDropdown(true);

    if (!newSearch.trim()) {
      setSelectedUser(null);
      setOptions([]);
      return;
    }

    fetchOptions(newSearch);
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
              {/* askdflkaskldf */}
              <div className="upperdiv">
                <div className="row gy-3">
                  {/* ROW 1: Search + Department + Start/End Dates */}
                  <div className="col-12">
                    <div className="row gy-2">
                      {/* Search */}
                      <div className="col-12 col-md-3">
                        <div
                          className={`autocomplete-wrapper ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                          style={{ position: "relative" }}
                        >
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={handleInputChange}
                            placeholder="Search with Employee ID or Name"
                            onFocus={() => setIsFocused(true)}
                            onBlur={() => setIsFocused(false)}
                            required
                            className={`input-field ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                            style={{
                              width: "100%",
                              padding: "10px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                                backgroundColor: theme === "dark" ? "#212631" : "#fff",
                            }}
                          />

                          {/* Dropdown list */}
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
                          {/* {showDropdown && options.length === 0 && (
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
                          )} */}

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
                              {/* <strong>Selected:</strong> {selectedUser.label} */}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Department */}
                      <div className="col-12 col-md-3">
                        <select
                          name="department_id"
                          className="form-control"
                          value={selectedDepartment}
                          onChange={(e) =>
                            setSelectedDepartment(e.target.value)
                          }
                        >
                          <option value="">Select Department</option>
                          {departments.map((value) => (
                            <option key={value.id} value={value.id}>
                              {capitalizeEachWord(value.department_name)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Start Date */}
                      <div className="col-6 col-md-3">
                        <input
                          type="date"
                          value={startDate}
                          onChange={handleStartDateChange}
                          className="form-control"
                        />
                      </div>

                      {/* End Date */}
                      <div className="col-6 col-md-3">
                        <input
                          type="date"
                          value={endDate}
                          onChange={handleEndDateChange}
                          className="form-control"
                        />
                      </div>
                    </div>
                  </div>

                  {/* ROW 2: Buttons right aligned */}
                  <div className="col-12">
                    <div className="d-flex justify-content-md-end justify-content-center flex-wrap gap-2">
                      {/* <button
                        type="button"
                        id="Commonbutton"
                        onClick={handledowloaddailytask}
                      >
                        Download CSV
                      </button> */}
                      {/* <button
                        type="button"
                        id="Commonbutton"
                        onClick={handleAddTask}
                      >
                        Add Task
                      </button> */}
                    </div>
                  </div>
                </div>
              </div>

              {/* askdflkaskldf */}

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
                      <th>Employee Name</th>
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
                      <th>
                        Total Hours
                        {/* Priority
                        <span onClick={handleSortToggle}>
                          {sortOrder === "asc" ? (
                            <FcAlphabeticalSortingAz />
                          ) : (
                            <FcAlphabeticalSortingZa />
                          )}
                        </span> */}
                      </th>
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
                          <td>
                            {[
                              task.userDetails?.first_name,
                              task.userDetails?.middle_name,
                              task.userDetails?.last_name,
                            ]
                              .filter(Boolean)
                              .map(capitalizeEachWord)
                              .join(" ")}{" "}
                            ({capitalizeEachWord(task.userDetails?.emp_id)})
                          </td>

                          <td>{task.date}</td>
                          <td>{capitalizeEachWord(task.task_title)}</td>
                          <td>{capitalizeEachWord(task.task_type)}</td>
                          <td>{task.start_time}</td>
                          <td>{task.time_in}</td>
                          <td>
                            {getTimeDifference(task.start_time, task.time_in)}

                            {/* {task.priority === "low" ? (
                              <span className="badge bg-success text-light">
                                Low
                              </span>
                            ) : task.priority === "medium" ? (
                              <span className="badge bg-warning text-light">
                                Medium
                              </span>
                            ) : task.priority === "high" ? (
                              <span className="badge bg-danger text-light">
                                High
                              </span>
                            ) : null} */}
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
                            <strong>Employee Name:</strong>{" "}
                            {[
                              task.userDetails?.first_name,
                              task.userDetails?.middle_name,
                              task.userDetails?.last_name,
                            ]
                              .filter(Boolean)
                              .map(capitalizeEachWord)
                              .join(" ")}{" "}
                            ({capitalizeEachWord(task.userDetails?.emp_id)})
                          </p>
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
                    ⏱ Total Hours: {totalHours} hrs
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

export default ManageDailyTask;
