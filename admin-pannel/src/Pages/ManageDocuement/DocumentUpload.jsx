import { useState, useEffect, useCallback } from "react";
import Select from "react-select";
import axios from "axios";
import getSwalTheme from "../../utils/Swaltheme";
import axiosInstance from "../../components/utils/AxiosIntance";
import Spinner from "../../utils/Spinner";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useSelector } from "react-redux";
import "../../scss/css/SingleForm.css";
import { useDropzone } from "react-dropzone";
import "../../scss/css/button.css";
const AddMessage = () => {
  const theme = useSelector((state) => state.theme);
  const navigate = useNavigate();
  const Swal = getSwalTheme();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [options, setOptions] = useState([]);
  const [status, setStatus] = useState("1");
  const [allUserIds, setAllUserIds] = useState([]);
  const [layout, setLayout] = useState("default");
  const [bgImage, setBgImage] = useState(null);
  const [loading, setloading] = useState(true);
  const Role = localStorage.getItem("role");
  const [file, setFile] = useState(null);

  const logid = localStorage.getItem("id");
  const [logip, setIpAddress] = useState("");
  useEffect(() => {
    const fetchIpAddress = async () => {
      try {
        const response = await axios.get("https://api.ipify.org?format=json");
        setIpAddress(response.data.ip);
      } catch (error) {
        console.error("Error fetching IP address:", error);
      } finally {
        setloading(false);
      }
    };
    fetchIpAddress();
  }, []);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const response = await axiosInstance.get("/api/message/viewoption2");
        const fetchedOptions = response.data.map((option) => ({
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

  const MAX_FILE_SIZE_MB = 20;

  const onDrop = useCallback(
    (acceptedFiles) => {
      const file = acceptedFiles[0];

      if (!file) return;

      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > MAX_FILE_SIZE_MB) {
        Swal.fire({
          icon: "warning",
          title: "File Too Large",
          text: "Please upload a file smaller than 20MB.",
        });
        return;
      }

      setFile(file);
    },
    [setFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      // Accept common document types
      "application/pdf": [],
      "application/msword": [], // .doc
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        [], // .docx
      "application/vnd.ms-excel": [], // .xls
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [], // .xlsx
      "text/plain": [],
    },
    // change to true if you want multiple file uploads
  });

  const handleCancel = () => {};
  const handleSelectChange = (selected) => {
    if (selected.some((option) => option.value === "all")) {
      setSelectedOptions([{ value: "all", label: "All" }]);
    } else {
      setSelectedOptions(selected);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    let selectedUserIds = [];

    if (selectedOptions.some((option) => option.value === "all")) {
      selectedUserIds = "all";
    } else {
      selectedUserIds = selectedOptions.map((option) => String(option.value));
    }

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("user_ids", JSON.stringify(selectedUserIds));
      formData.append("file", file);
      formData.append("logip", logip);
      formData.append("logid", logid);

      const response = await axios.post(
        `${import.meta.env.REACT_APP_BASE_URL}/document/UploadDocument`,
        formData,

        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      Swal.fire({
        icon: "success",
        title: "Success!",
        text: "Document uploaded successfully.",
      });

      if (Role === "Admin") {
        navigate("/managedocument");
      } else if (Role === "HR") {
        navigate("/hrmanageDocument");
      }
    } catch (error) {
      console.error("Error submitting data:", error);
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text:
          error.response?.data.message ||
          "Something went wrong. Please try again.",
      });
    }
  };

  if (loading) {
    return <Spinner />;
  }

  return (
    <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="SingleForm">
          <div className="form-container">
            <h2 className="text-center">Upload Document</h2>

            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-6 form-group">
                  <label htmlFor="options">Select Employee:</label>
                  <Select
                    id="SelectOption"
                    options={[{ value: "all", label: "All" }, ...options]}
                    onChange={handleSelectChange}
                    isMulti
                    value={selectedOptions}
                    styles={{
                      control: (provided) => ({
                        ...provided,
                        padding: "3px",
                        backgroundColor: theme === "dark" ? "#2C353D" : "#fff",
                        color: theme === "dark" ? "#fff" : "#000",
                        border:
                          theme === "dark"
                            ? "1px solid #666"
                            : "1px solid #ccc",
                      }),
                      option: (provided, state) => ({
                        ...provided,
                        backgroundColor: state.isSelected
                          ? theme === "dark"
                            ? "#666"
                            : "#ddd"
                          : theme === "dark"
                            ? "#2C353D"
                            : "#fff",
                        color: theme === "dark" ? "#fff" : "#000",
                        "&:hover": {
                          backgroundColor:
                            theme === "dark" ? "black" : "#f0f0f0",
                        },
                      }),
                    }}
                  />
                </div>

                <div style={{ flex: "1", minWidth: "200px" }}>
                  <label
                    htmlFor="title"
                    style={{
                      marginBottom: "0.5rem",
                      fontWeight: "500",
                      display: "block",
                    }}
                  >
                    Add Title:
                  </label>
                  <input
                    type="text"
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Add Title"
                    required
                    style={{
                      backgroundColor: "var(--input-background)",
                      color: "var(--text-color)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "6px",
                      padding: "10px",
                      fontSize: "1rem",
                      transition: "all 0.3s ease",
                      width: "100%",
                    }}
                  />
                </div>
              </div>

              <>
                <div className="row">
                  <div className="col-md-12 form-group">
                    <label htmlFor="file">Upload Files:</label>
                    <div
                      {...getRootProps()}
                      style={{
                        border: `2px dashed ${
                          isDragActive
                            ? "#0d6efd"
                            : theme === "dark"
                              ? "#555"
                              : "#ccc"
                        }`,
                        borderRadius: "8px",
                        padding: "20px",
                        textAlign: "center",
                        cursor: "pointer",
                        transition: "all 0.3s ease",
                        backgroundColor: isDragActive
                          ? theme === "dark"
                            ? "rgba(13, 110, 253, 0.1)"
                            : "rgba(13, 110, 253, 0.05)"
                          : "transparent",
                      }}
                    >
                      <input {...getInputProps()} />

                      {file ? (
                        <div>
                          <i
                            className="bi bi-file-earmark fs-3"
                            style={{ marginBottom: "8px" }}
                          ></i>
                          <p style={{ margin: 0, fontWeight: "bold" }}>
                            {file.name}
                          </p>
                          <p style={{ margin: 0 }}>
                            {isDragActive
                              ? "Drop to replace"
                              : "Click to change or drag new file"}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <i
                            className={`bi bi-cloud-arrow-up fs-3 ${
                              isDragActive ? "text-primary" : ""
                            }`}
                            style={{ display: "block", marginBottom: "8px" }}
                          ></i>
                          <p style={{ margin: 0 }}>
                            {isDragActive
                              ? "Drop your file here"
                              : "Drag & drop file here, or click to select"}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>

              <div className="button-group">
                <button type="submit" id="Commonbutton">
                  Upload Document
                </button>
                <button
                  type="button"
                  id="CancelButton"
                  onClick={() => navigate(-1)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default AddMessage;
