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
  const [previewUrl, setPreviewUrl] = useState(null);

  const [bgpreviewUrl, setbgPreviewUrl] = useState(null);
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
      const imageFile = acceptedFiles[0];
      if (!imageFile || !imageFile.type.startsWith("image/")) return;

      const fileSizeInMB = imageFile.size / (1024 * 1024);
      if (fileSizeInMB > MAX_FILE_SIZE_MB) {
        Swal.fire({
          icon: "warning",
          title: "File Too Large",
          text: "Please upload a file smaller than 20MB.",
        });
        return;
      }

      if (layout === "default") {
        setImage(imageFile);
      } else {
        setBgImage(imageFile);
        setbgPreviewUrl(URL.createObjectURL(imageFile));
      }
    },
    [setImage, setBgImage, setbgPreviewUrl, layout]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    multiple: false,
  });

  const handleSelectChange = (selected) => {
    if (selected.some((option) => option.value === "all")) {
      setSelectedOptions([{ value: "all", label: "All" }]);
    } else {
      setSelectedOptions(selected);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    // Date validation
    if (new Date(startDate) > new Date(endDate)) {
      Swal.fire({
        icon: "error",
        title: "Invalid Date Range",
        text: "The start date cannot be later than the end date.",
      });
      return;
    }

    // Image validation
    if (layout === "default" && !image) {
      Swal.fire({
        icon: "error",
        title: "No Image Selected",
        text: "Please upload an image before submitting.",
      });
      return;
    } else if (layout === "custom" && !bgImage) {
      Swal.fire({
        icon: "error",
        title: "No Background Image Selected",
        text: "Please upload a background image before submitting.",
      });
      return;
    }

    // Determine selected user IDs
    let selectedUserIds = [];
    if (selectedOptions.some((option) => option.value === "all")) {
      selectedUserIds = ["all"];
    } else {
      selectedUserIds = selectedOptions.map((option) => String(option.value)); // Ensure IDs are strings
    }

    const dataToSend = {
      title,
      description,
      startDate,
      endDate,
      selectedOptions: selectedUserIds, // Only IDs
      status,
    };

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("startDate", startDate);
      formData.append("endDate", endDate);
      formData.append("status", status);

      // Append selected options as separate entries
      selectedUserIds.forEach((option) => {
        formData.append("selectedOptions[]", option); // Use [] to indicate array
      });

      // Append image based on layout
      if (layout === "default" && image) {
        formData.append("image", image);
      } else if (layout === "custom" && bgImage) {
        formData.append("bgimage", bgImage);
      }

      // Send request
      const response = await axios.post(
        `${import.meta.env.REACT_APP_BASE_URL}/api/message/submitmessage`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          params: {
            logid,
            logip,
          },
        }
      );

      Swal.fire({
        icon: "success",
        title: "Success!",
        text: "Message submitted successfully.",
      });
      if (Role == "Admin") {
        navigate("/managemessage");
      } else if (Role == "HR") {
        navigate("/hrmessagetable");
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
            <h2 className="text-center">Add Message</h2>

            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-6 form-group">
                  <label>Select Layout:</label>
                  <select
                    value={layout}
                    onChange={(e) => setLayout(e.target.value)}
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                  >
                    <option value="default">Default Layout</option>
                    <option value="custom">Custom Layout</option>
                  </select>
                </div>

                {layout === "default" && (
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
                )}
              </div>

              {layout === "default" && (
                <>
                  <div className="row">
                    <div className="col-md-12 form-group">
                      <label htmlFor="image">Upload Image:</label>
                      <div
                        {...getRootProps()}
                        style={{
                          border: `2px dashed ${isDragActive ? "#0d6efd" : theme === "dark" ? "#555" : "#ccc"}`,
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
                        <input
                          {...getInputProps({
                            id: "image",
                            accept: "image/*",
                            required: true,
                          })}
                        />

                        {image ? (
                          <div>
                            <img
                              src={URL.createObjectURL(image)}
                              alt="Preview"
                              style={{
                                maxHeight: "150px",
                                maxWidth: "100%",
                                marginBottom: "10px",
                                borderRadius: "4px",
                                border:
                                  theme === "dark"
                                    ? "1px solid #555"
                                    : "1px solid #ddd",
                              }}
                            />
                            <p style={{ margin: 0 }}>
                              {isDragActive
                                ? "Drop to replace"
                                : "Click to change or drag new image"}
                            </p>
                          </div>
                        ) : (
                          <div>
                            <i
                              className={`bi bi-cloud-arrow-up fs-3 ${isDragActive ? "text-primary" : ""}`}
                              style={{ display: "block", marginBottom: "8px" }}
                            ></i>
                            <p style={{ margin: 0 }}>
                              {isDragActive
                                ? "Drop your image here"
                                : "Drag & drop image here, or click to select"}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-12 form-group">
                      <label htmlFor="description">Add Description:</label>
                      <textarea
                        id="description"
                        rows="4"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        required
                        className={
                          theme === "dark"
                            ? "input-field dark-theme"
                            : "input-field light-theme"
                        }
                        placeholder="Describe your message"
                        style={{ width: "100%" }}
                      />
                    </div>
                  </div>
                </>
              )}

              {layout === "custom" && (
                <div className="row">
                  <div className="col-md-12 form-group">
                    <label htmlFor="bg-image">Upload Background Image:</label>

                    <div
                      {...getRootProps()}
                      style={{
                        border: `2px dashed ${theme === "dark" ? "#555" : "#ccc"}`,
                        padding: "24px",
                        textAlign: "center",
                        borderRadius: "8px",
                        cursor: "pointer",
                        transition: "background 0.3s, border-color 0.3s",
                        width: "100%",
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      <input {...getInputProps()} />

                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          backgroundColor:
                            theme === "dark"
                              ? "rgba(0,0,0,0.7)"
                              : "rgba(255,255,255,0.7)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          opacity: 0,
                          transition: "opacity 0.3s",
                          pointerEvents: "none",
                        }}
                        className="image-upload-overlay"
                      >
                        <span
                          style={{
                            color: theme === "dark" ? "#fff" : "#333",
                            fontWeight: "bold",
                            fontSize: "16px",
                          }}
                        >
                          Choose image
                        </span>
                      </div>

                      {bgpreviewUrl ? (
                        <img
                          src={bgpreviewUrl}
                          alt="Preview"
                          style={{
                            display: "block",
                            maxHeight: "150px",
                            maxWidth: "100%",
                            objectFit: "contain",
                            margin: "0 auto",
                            borderRadius: "4px",
                          }}
                        />
                      ) : (
                        <p style={{ fontSize: "14px" }}>
                          {isDragActive
                            ? "Drop the image here..."
                            : "Drag & drop an image here, or click to select"}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="row">
                <div className="col-md-6 form-group">
                  <label htmlFor="start-date">Select Start Date:</label>
                  <input
                    type="date"
                    id="start-date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                  />
                </div>

                <div className="col-md-6 form-group">
                  <label htmlFor="end-date">Select End Date:</label>
                  <input
                    type="date"
                    id="end-date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-md-6 form-group">
                  <label htmlFor="options">Select Employees</label>
                  <Select
                    id="SelectOption"
                    options={[{ value: "all", label: "All" }, ...options]}
                    onChange={handleSelectChange}
                    isMulti
                    required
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
                      input: (base) => ({
                        ...base,
                        color: theme === "dark" ? "#fff" : "#000",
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

                <div className="col-md-6 form-group">
                  <label htmlFor="status">Status:</label>
                  <select
                    id="status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    required
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                  >
                    <option value="1">Active</option>
                    <option value="0">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="button-group">
                <button type="submit" id="Commonbutton">
                  Add Message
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
