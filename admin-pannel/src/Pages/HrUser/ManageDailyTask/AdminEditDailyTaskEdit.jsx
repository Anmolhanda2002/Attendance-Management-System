import React, { useState, useEffect, useRef } from "react";
import getSwalTheme from "../../../utils/Swaltheme";
import axiosInstance from "../../../components/utils/AxiosIntance";
import Spinner from "../../../utils/Spinner";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { motion } from "framer-motion";
import DragDropFileUpload from "../../../components/DropDown";
import { capitalizeEachWord } from "../../../components/Common/common";
import { FaEye } from "react-icons/fa";
const AddDailyTask = () => {
  const Swal = getSwalTheme();
  const navigate = useNavigate();
  const Role = localStorage.getItem("role");

  const { id } = useParams() || {};

  const logid = localStorage.getItem("id");
  const logip = useSelector((state) => state.ipAddress);

  const userrole = localStorage.getItem("role");
  // const logid = localStorage.getItem("id");

  // const [logip, setIpAddress] = useState("");
  const [loading, setLoading] = useState(true);
  const [departments, setNewDepartment] = useState([]);
  const [handledate, setdate] = useState("");
  const fileInputRef = useRef();
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const RoleBased = () => {
      if (!["Admin", "HR", "Manager", "TeamLeader"].includes(Role)) {
        navigate("/unauthorized");
      }
    };
    RoleBased();
  });

  const [form, setform] = useState({
    logid: logid,
    date: "",
    task_title: "",
    task_type: "",
    start_time: "",
    time_in: "",
    description: "",
    project: "",
    status: "",
    priority: "",
    department_id: "",
    attachments: "",
  });

  const task_type = [
    { value: "development", label: "Development" },
    { value: "design", label: "Design" },
    { value: "meeting", label: "Meeting" },
    { value: "qa", label: "QA" },
  ];
  const status = [
    { value: "todo", label: "Todo" },
    { value: "inprogress", label: "In-Progress" },
    { value: "done", label: "Done" },
    { value: "blocked", label: "Blocked" },
  ];
  const priority = [
    { value: "low", label: "Low" },
    { value: "medium", label: "In-Medium" },
    { value: "high", label: "High" },
  ];

  const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/bmp",
    "application/pdf",
    "application/msword", // .doc
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
    "text/csv",
    "application/vnd.ms-excel", // .csv (Excel format)
  ];
  const handleChange = (e) => {
    const { name, value } = e.target;
    setform((prev) => ({ ...prev, [name]: value }));
  };
  const handleFileSelect = (selectedFile) => {
    if (!selectedFile) return;

    // Allowed MIME types
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/jpg",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    const allowedExtensions = [
      ".jpg",
      ".jpeg",
      ".png",
      ".pdf", // ✅ PDF
      ".doc",
      ".docx",
      ".csv",
      ".xls",
      ".xlsx",
    ];
    const getFileExtension = (filename) =>
      filename.slice(((filename.lastIndexOf(".") - 1) >>> 0) + 2).toLowerCase();

    const fileExt = "." + getFileExtension(selectedFile.name);

    // Check type and extension
    if (
      !allowedTypes.includes(selectedFile.type) ||
      !allowedExtensions.includes(fileExt)
    ) {
      Swal.fire({
        icon: "error",
        title: "Invalid File",
        text: "Only image, Word, CSV, and Excel files are allowed.",
      });
      setform((prev) => ({
        ...prev,
        attachments: "",
      }));
      return;
    }

    // Check file size (max 2MB)
    const maxSizeMB = 2;
    if (selectedFile.size > maxSizeMB * 1024 * 1024) {
      Swal.fire({
        icon: "warning",
        title: "File Too Large",
        text: `File size must be under ${maxSizeMB}MB.`,
      });

      return;
    }

    // ✅ All good — set the file
    setform((prev) => ({
      ...prev,
      attachments: selectedFile,
    }));
  };

  // useEffect(() => {
  //   // Check for dark mode
  //   const darkmode = localStorage.getItem(
  //     "coreui-free-react-admin-template-theme"
  //   );
  //   setIsDarkMode(darkmode === "dark");
  // }, []);

  //Get the Ip Address of the User
  // const ip = useSelector((state) => state.ipAddress);
  useEffect(() => {
    setLoading(false);
    // if (ip) {
    //   setIpAddress(ip);
    // } else {
    //   setLoading(false);
    // }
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

  useEffect(() => {
    const fetchdailytask = async () => {
      if (!id) return;

      try {
        const { data } = await axiosInstance.get(
          `/api/task/edittaskadmin/${id}`,
          {
            params: { Role, leaderDept: logid },
          }
        );
        const dailytask = data.data;
        // console.log(data);

        setform({
          logid: logid,
          date: dailytask.date,
          task_title: dailytask.task_title,
          task_type: dailytask.task_type || "",
          start_time: dailytask.start_time,
          time_in: dailytask.time_in,
          project: dailytask.project,
          status: dailytask.status,
          description: dailytask.description || "",
          priority: dailytask.priority || "",
          department_id: dailytask.department_id || "",
          attachments: dailytask.attachments || "",
        });
      } catch (error) {
        console.error("Error deleting Tsk:", error);
        Swal.fire(
          "Error!",
          error.response?.data?.message ||
            "There was a problem deleting the Tsk.",
          "error"
        );
        // navigate("/dailytaskstatus");
      }
    };

    fetchdailytask();
  }, [id]);

  const handleAddTask = async (e) => {
    e.preventDefault();

    

    try {
      const formData = new FormData();
      formData.append("user_id", logid);
      formData.append("date", form.date);
      formData.append("task_title", form.task_title);
      formData.append("task_type", form.task_type);
      formData.append("start_time", form.start_time);
      formData.append("time_in", form.time_in);
      formData.append("description", form.description);
      formData.append("project", form.project);
      formData.append("status", form.status);
      formData.append("priority", form.priority);
      formData.append("department_id", form.department_id);
      formData.append("module", "dailytasks");

      if (form.attachments) formData.append("attachments", form.attachments);

      console.log(logid, logip);
      if (id) {
        const response = await axiosInstance.put(
          `/api/task/updatetaskadmin/${id}?logid=${logid}&logip=${logip}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );

        Swal.fire({
          icon: "success",
          title: "Task Updated!",
          text: response.data.message || "Task Updated successfully.",
          confirmButtonText: "OK",
        });

        if (Role == "Admin") {
          navigate("/adminmanage_daily_task");
        }

        // navigate("/dailytaskstatus");
      } else {
        const response = await axiosInstance.post(
          "/api/task/addtask",
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
            params: { logid, logip },
          }
        );
        Swal.fire({
          icon: "success",
          title: id ? "Task Updated!" : "Task Added!",
          text: response.data.message || "Task submitted successfully.",
          confirmButtonText: "OK",
        });
        // navigate("/dailytaskstatus");
      }
    } catch (err) {
      Swal.fire(
        "Error",
        err.response?.data?.message || "Submission failed",
        "error"
      );
    }
  };

  const fetchDocument = async (id) => {
    try {
      const pdfUrl = `${import.meta.env.REACT_APP_BASE_URL}/${id}`;
      window.open(pdfUrl, "_blank");
    } catch (error) {
      console.error("Error fetching document:", error);
    }
  };

  //Stucture of JSX Start Here of Add daily task Page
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
          <h1 className="text-center mb-4">{id ? "Edit Task" : "Add Task"}</h1>
          <form onSubmit={handleAddTask}>
            <div className="container">
              <div className="row mb-3">
                <div className="col-12 col-md-4">
                  <label>
                    Task Title
                    <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
                  </label>
                  <input
                    type="text"
                    name="task_title"
                    className="form-control"
                    value={form.task_title}
                    onChange={handleChange}
                    placeholder="Task Title"
                    required
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label>
                    Task Type
                    <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
                  </label>
                  <select
                    name="task_type"
                    className="form-control"
                    value={form.task_type}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Task Type</option>
                    {task_type.map((value) => (
                      <option key={value.value} value={value.value}>
                        {value.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-4">
                  <label>
                    Task Date
                    <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
                  </label>
                  <input
                    type="date"
                    name="date"
                    className="form-control"
                    value={form.date}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-12 col-md-3">
                  <label htmlFor="start-time">
                    Start Time
                    <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
                  </label>
                  <input
                    type="time"
                    id="start-time"
                    name="start_time"
                    value={form.start_time}
                    onChange={handleChange}
                    required
                    className="form-control"
                  />
                </div>
                <div className="col-12 col-md-3">
                  <label htmlFor="time-in">End Time</label>
                  <input
                    type="time"
                    id="time-in"
                    name="time_in"
                    value={form.time_in}
                    onChange={handleChange}
                    className="form-control"
                  />
                </div>
                <div className="col-12 col-md-3">
                  <label>
                    Status
                    <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
                  </label>
                  <select
                    name="status"
                    className="form-control"
                    value={form.status}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Status</option>
                    {status.map((value) => (
                      <option key={value.value} value={value.value}>
                        {value.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-3">
                  <label>
                    Priority
                    <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
                  </label>
                  <select
                    name="priority"
                    className="form-control"
                    value={form.priority}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Priority</option>
                    {priority.map((value) => (
                      <option key={value.value} value={value.value}>
                        {value.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-12 col-md-6">
                  <label htmlFor="file">
                    Upload Files:{" "}
                    <strong>
                      {" "}
                      {"See File Here ->"}{" "}
                      <FaEye
                        onClick={() => fetchDocument(form.attachments)}
                        style={{ cursor: "pointer" }}
                      />{" "}
                    </strong>
                  </label>
                  <DragDropFileUpload
                    ref={fileInputRef}
                    onFileSelect={handleFileSelect}
                    file={form.attachments}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <div className="d-flex flex-column">
                    <div className="col-12 mb-3">
                      <label>
                        Department
                        <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
                      </label>
                      <select
                        name="department_id"
                        className="form-control"
                        value={form.department_id}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Select Department</option>
                        {departments.map((value) => (
                          <option key={value.id} value={value.id}>
                            {capitalizeEachWord(value.department_name)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 mb-3">
                      <label>Project</label>
                      <input
                        type="text"
                        name="project"
                        className="form-control"
                        value={form.project}
                        onChange={handleChange}
                        placeholder="Project"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="row mb-3">
              <div className="col-12 col-md-12">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  rows="4"
                  name="description"
                  value={form.description}
                  placeholder="Describe Your description"
                  onChange={handleChange}
                  className="form-control"
                />
              </div>
            </div>

            <div className="text-center">
              <button
                type="submit"
                className="btn btn-primary px-5 mt-3 mb-5"
                id="Commonbutton"
              >
                {id ? "Update Task" : "Add Task"}
              </button>
            </div>
          </form>
        </motion.div>
      )}
    </div>
  );
};

export default AddDailyTask;
