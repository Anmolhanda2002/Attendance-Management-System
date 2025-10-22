import { useEffect, useState } from "react";
import getSwalTheme from "../../../utils/Swaltheme";
import { MdHelp } from "react-icons/md";
import Spinner from "../../../utils/Spinner";
import axiosInstance from "../../../components/utils/AxiosIntance";
import { ClipLoader } from "react-spinners";
import "../../../scss/css/table.css";
import useIsMobile from "../../../scss/vendors/MobileSetting";
import moment from "moment";
import { useLocation } from "react-router-dom";
const convertTo12HourFormat = (time) => {
  if (!time) return "N/A";

  const [hours, minutes, seconds] = time.split(":");
  if (hours === undefined || minutes === undefined || seconds === undefined)
    return "N/A";

  const parsedHours = parseInt(hours, 10);
  const modifier = parsedHours >= 12 ? "PM" : "AM";
  const normalizedHours = parsedHours % 12 || 12;

  return `${normalizedHours}:${minutes}:${seconds} ${modifier}`;
};
import { useSelector } from "react-redux";
const HrAttendanceTable = () => {
  const Swal = getSwalTheme();
  const id = localStorage.getItem("id");
  const isMobile = useIsMobile();
  const theme = useSelector((state) => state.theme);
  const [monthFilter, setMonthFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [userattendance, setUserAttendance] = useState([]);
  const [countattendance, setCountAttendance] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setlimit] = useState(10);
  const [loading, setloading] = useState(true);
  const [tableloading, settableloading] = useState(false);
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const employeeType = queryParams.get("status");
  const [userdata,setUser]=useState({})

  useEffect(() => {
    if (employeeType === "leave") {
      setStatusFilter("Leave");
    } else {
      setStatusFilter("");
    }
  }, [employeeType]);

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

    const start = new Date(currentYear, currentMonth, 1);
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);

    setStartDate(formatDate(start));
    setEndDate(formatDate(lastDayOfMonth));
  }, []);

  useEffect(() => {
    const fetchAttendance = async () => {
      if (!startDate || !endDate) {
        // ✅ Dates not valid yet — skip API call!
        console.log("Waiting for startDate and endDate...");
        return;
      }

      try {
        setUserAttendance([]);
        setTotal(0);
        setCountAttendance(0);
        settableloading(true);

        const result = await axiosInstance.get(
          `/api/employee/getattendance/${id}`,
          {
            params: {
              page,
              limit,
              startDate,
              endDate,
              status: statusFilter || undefined,
            },
          }
        );

        setUserAttendance(result.data.data);
        setTotal(result.data.totalCount);
        setCountAttendance(result.data.count);
        setUser(result.data.user)
      } catch (error) {
        console.log(error);
      } finally {
        setloading(false);
        settableloading(false);
      }
    };

    fetchAttendance();
  }, [id, startDate, endDate, statusFilter, page, limit]);

  const years = Array.from(
    new Set(userattendance.map((record) => new Date(record.date).getFullYear()))
  );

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

  const statusOptions = ["Present", "Absent", "Halfday", "ShortLeave", "Leave"];

  const handleMonthChange = (e) => setMonthFilter(e.target.value);
  const handleYearChange = (e) => setYearFilter(e.target.value);

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= Math.ceil(total / limit)) {
      setPage(newPage);
    }
  };

  const handleHelpClick = (comment) => {
    Swal.fire({
      title: "Comment",
      text: comment,
      icon: "info",
      confirmButtonText: "Close",
    });
  };

  const handleLimitChange = (idx) => {
    setlimit(idx);
  };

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



  // Helper: safely parse slot_time
const parseSlotTime = (slotTime) => {
  if (!slotTime) return [];

  // Case 1: already array
  if (Array.isArray(slotTime)) {
    return slotTime;
  }

  // Case 2: stringified JSON
  if (typeof slotTime === "string") {
    try {
      const parsed = JSON.parse(slotTime);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error("Error parsing slotTime:", err);
      return [];
    }
  }

  return [];
};


const handleShowSlots = (slots) => {
  if (!slots || slots.length === 0) {
    Swal.fire("No Slots", "No attendance slots available.", "info");
    return;
  }

  // Helper: convert HH:MM:SS to minutes
  const getMinutes = (inTime, outTime) => {
    if (!inTime || !outTime) return 0;
    const [h1, m1, s1] = inTime.split(":").map(Number);
    const [h2, m2, s2] = outTime.split(":").map(Number);
    const t1 = h1 * 3600 + m1 * 60 + s1;
    const t2 = h2 * 3600 + m2 * 60 + s2;
    return Math.max(0, Math.floor((t2 - t1) / 60)); // in minutes
  };

  // Build HTML content for slots
  const slotHtml = slots
    .map((slot, i) => {
      const workedMinutes = getMinutes(slot.in_time, slot.out_time);
      const hours = Math.floor(workedMinutes / 60);
      const minutes = workedMinutes % 60;

      return `
        <div style="border:1px solid #ddd; border-radius:10px; padding:10px; margin:10px 0;">
          <h3 style="margin:0; font-size:16px; font-weight:bold;">Slot ${i + 1}</h3>
          <p>⏰ In: ${slot.in_time || "N/A"}</p>
          <p>⏳ Out: ${slot.out_time || "N/A"}</p>
          <p>⌛ Worked: ${hours}h ${minutes}m</p>
        </div>
      `;
    })
    .join("");

  // ✅ Calculate total worked
  const totalMinutes = slots.reduce(
    (total, s) => total + getMinutes(s.in_time, s.out_time),
    0
  );
  const totalHours = Math.floor(totalMinutes / 60);
  const totalMins = totalMinutes % 60;

  Swal.fire({
    title: "Attendance Slots",
    html: `
      ${slotHtml}
      <hr/>
      <p style="font-weight:bold; font-size:16px;">🔥 Total Worked: ${totalHours}h ${totalMins}m</p>
    `,
    confirmButtonText: "Close",
  });
};



  return (
    <div>
      {loading ? (
        <Spinner></Spinner>
      ) : (
        <>
          {/* ---------------------- */}
          <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
            <div className="table-container">
              <div className="upperdiv">
                <div className="row gy-3 align-items-end">
                  {/* Month Filter */}
                  {/* <div className="col-12 col-md-3">
    <div className="form-group">
      <select
        value={monthFilter}
        onChange={handleMonthChange}
        className="form-select"
      >
        <option value="">All Months</option>
        {months.map((item, index) => (
          <option key={index} value={index + 1}>
            {item}
          </option>
        ))}
      </select>
    </div>
  </div> */}

                  {/* Year Filter */}
                  {/* <div className="col-12 col-md-3">
    <div className="form-group">
      <select
        value={yearFilter}
        onChange={handleYearChange}
        className="form-select"
      >
        <option value="">Year</option>
        {years.length > 0 ? (
          years.map((item, index) => (
            <option key={index} value={item}>
              {item}
            </option>
          ))
        ) : (
          <option value="">No years available</option>
        )}
      </select>
    </div>
  </div> */}

                  {/* RIGHT SIDE: Wrap Start/End Date + Status */}
                  <div className="col-12 col-md d-flex flex-wrap justify-content-md-end gap-2">
                    {/* Start Date */}
                    <div className="form-group">
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="form-control"
                      />
                    </div>

                    {/* End Date */}
                    <div className="form-group">
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="form-control"
                      />
                    </div>

                    {/* Status Filter */}
                    <div className="form-group">
                      <select
                        value={statusFilter}
                        onChange={handleStatusChange}
                        className="form-select"
                        style={{ minWidth: "150px" }}
                      >
                        <option value="">Status</option>
                        {statusOptions.map((item, index) => (
                          <option key={index} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
              {!isMobile ? (
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Intime</th>
                      <th>Outtime</th>
                      <th>Working Hours</th>
                      <th>Comment</th>
                      <th>Status</th>
                    
                        {userdata.userslot &&   <th> Slot</th>}
                  
{/* {userattendance?.some(item => {
  const slots = parseSlotTime(item.slot_time);
  return slots.length > 0;
}) && (
  <th>Slot</th>
)} */}
                    </tr>
                  </thead>
                  <tbody>
                    {tableloading ? (
                      <tr>
                        <td colSpan="12" className="text-center">
                          <ClipLoader
                            color="#5856d6"
                            size={50}
                            speedMultiplier={1.2}
                          />
                        </td>
                      </tr>
                    ) : userattendance.length > 0 ? (
                      userattendance.map((user, index) => {
                        const slots = parseSlotTime(user.slot_time);
                        const shortComment =
                          user.comment && user.comment.length > 20
                            ? user.comment.substring(0, 20) + "..."
                            : user.comment;

                        return (
                          <tr key={index}>
                            <td>{new Date(user.date).toLocaleDateString()}</td>
                            <td>{convertTo12HourFormat(user.in_time)}</td>
                            <td>{convertTo12HourFormat(user.out_time)}</td>
                            <td>
                              {(() => {
                                if (user.in_time != null) {
                                  const inTime = moment(
                                    user.in_time,
                                    "HH:mm:ss"
                                  );
                                  const outTime = user.out_time
                                    ? moment(user.out_time, "HH:mm:ss")
                                    : moment();

                                  if (outTime.isBefore(inTime)) {
                                    return "0 hrs 0 mins"; // or return "Invalid time"
                                  }

                                  const duration = moment.duration(
                                    outTime.diff(inTime)
                                  );
                                  const hours = Math.floor(duration.asHours());
                                  const minutes = duration.minutes();

                                  return `${hours} hrs ${minutes} mins`;
                                } else {
                                  return "N/a";
                                }
                              })()}
                            </td>

                            <td>
                              {shortComment}
                              {user.comment && user.comment.length > 20 && (
                                <MdHelp
                                  onClick={() => handleHelpClick(user.comment)}
                                  style={{
                                    cursor: "pointer",
                                    marginLeft: "8px",
                                  }}
                                />
                              )}
                            </td>
                            <td>
                              {user.status === "Present" ? (
                                <span className="badge bg-success text-light">
                                  Present
                                </span>
                              ) : user.status === "Absent" ? (
                                <span className="badge bg-danger text-light">
                                  Absent
                                </span>
                              ) : user.status === "Halfday" ? (
                                <span className="badge bg-warning text-light">
                                  Halfday
                                </span>
                              ) : user.status === "ShortLeave" ? (
                                <span className="badge bg-warning text-light">
                                  ShortLeave
                                </span>
                              ) : user.status === "Leave" ? (
                                <span className="badge bg-warning text-light">
                                  Leave
                                </span>
                              ) : (
                                <span className="badge bg-secondary text-light">
                                  Pending
                                </span>
                              )}
                            </td>
{userdata.userslot && (
  <>
    {console.log("Rendering Slot column for user:", user.slot_time)}
    <td
      onClick={() => handleShowSlots(user.slot_time ? parseSlotTime(user.slot_time) : [])}
      style={{ cursor: "pointer",  }}
    >
      View Slots
    </td>
  </>
)}                        
                          
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="12" className="text-center fw-bold fs-5">
                          No Records Found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                // Mobile Card View
                <div className="card-container">
                  {tableloading ? (
                    <div className="text-center" style={{ padding: "30px 0" }}>
                      <ClipLoader
                        color="#5856d6"
                        size={50}
                        speedMultiplier={1.2}
                      />
                    </div>
                  ) : userattendance.length > 0 ? (
                    userattendance.map((user, index) => (
                      <div className="card" key={index}>
                        <div className="card-content">
                          <p>
                            <strong>Date:</strong>{" "}
                            {new Date(user.date).toLocaleDateString()}
                          </p>
                          <p>
                            <strong>In Time:</strong>{" "}
                            {convertTo12HourFormat(user.in_time)}
                          </p>
                          <p>
                            <strong>Out Time:</strong>{" "}
                            {convertTo12HourFormat(user.out_time)}
                          </p>
                          <p>
                            <strong>Working Hours</strong>
                            {(() => {
                              if (
                                user.in_time != null &&
                                user.out_time != null
                              ) {
                                const inTime = moment(user.in_time, "HH:mm:ss");
                                const outTime = moment(
                                  user.out_time,
                                  "HH:mm:ss"
                                );

                                const duration = moment.duration(
                                  outTime.diff(inTime)
                                );
                                const hours = Math.floor(duration.asHours());
                                const minutes = duration.minutes();

                                return `${hours} hrs ${minutes} mins`;
                              } else {
                                return `N/a`;
                              }
                            })()}
                          </p>
                          <p>
                            <strong>Comment:</strong>{" "}
                            {user.comment?.length > 20
                              ? user.comment.substring(0, 20) + "..."
                              : user.comment}
                            {user.comment && user.comment.length > 20 && (
                              <MdHelp
                                onClick={() => handleHelpClick(user.comment)}
                                style={{ cursor: "pointer", marginLeft: "8px" }}
                              />
                            )}
                          </p>
                        </div>
                        <div className="card-footer">
                          {user.status === "Present" ? (
                            <span>Present</span>
                          ) : user.status === "Absent" ? (
                            <span>Absent</span>
                          ) : user.status === "Halfday" ? (
                            <span>Halfday</span>
                          ) : (
                            <span>Pending</span>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div
                      className="text-center fw-bold fs-5"
                      style={{ padding: "30px 0" }}
                    >
                      No Records Found
                    </div>
                  )}
                </div>
              )}

              {/* Pagination Footer */}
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
                        : `${(page - 1) * limit + 1}-${Math.min(page * limit, total)}
                      of ${total}`}
                    </span>
                    <button
                      className="paginationButton"
                      onClick={() => handlePageChange(page + 1)}
                      disabled={total == 0 || page === Math.ceil(total / limit)}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* --------------------------------------------------------------------------- */}
        </>
      )}
    </div>
  );
};

export default HrAttendanceTable;
