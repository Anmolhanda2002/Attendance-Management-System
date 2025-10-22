import React, { useState, useEffect, useCallback } from "react";
import Select from "react-select";
import axios from "axios";
import getSwalTheme from "../../utils/Swaltheme";
import axiosInstance from "../../components/utils/AxiosIntance";
import Spinner from "../../utils/Spinner";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useSelector } from "react-redux";
import { useDropzone } from "react-dropzone";
const EditMessage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const Swal = getSwalTheme();
  const theme = useSelector((state) => state.theme);
  const [loading, setloading] = useState(true);
  const logid = localStorage.getItem("id");
  const [logip, setIpAddress] = useState("");
  const [previewUrl, setPreviewUrl] = useState(null);
  const [bgpreviewUrl, setbgPreviewUrl] = useState(null);
  const Role = localStorage.getItem("role");
  useEffect(() => {
    const fetchIpAddress = async () => {
      try {
        const response = await axios.get("https://api.ipify.org?format=json");
        setIpAddress(response.data.ip);
      } catch (error) {
        console.error("Error fetching IP address:", error);
      }
    };
    fetchIpAddress();
  }, []);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(null);
  const [bgImage, setBgImage] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [options, setOptions] = useState([]);
  const [status, setStatus] = useState("1");
  const [layout, setLayout] = useState("default");
  const [user, setuser] = useState([]);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const response = await axiosInstance.get("/api/message/viewoption2");
        const fetchedOptions = response.data.map((option) => ({
          value: option.value,
          label: option.label,
        }));
        setOptions(fetchedOptions);
      } catch (error) {
        console.error("Error fetching options:", error);
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "Failed to fetch options. Please try again later.",
        });
      } finally {
        setloading(false);
      }
    };

    fetchOptions();
  }, []);
useEffect(() => {
  const fetchMessageData = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.REACT_APP_BASE_URL}/api/message/fetchmessage/${id}`
      );

      const {
        title,
        description,
        startDate,
        endDate,
        status,
        image,
        bgimage,
        user,
      } = response.data;

      setTitle(title || "");
      setDescription(description || "");
      setStartDate(startDate);
      setEndDate(endDate);
      setStatus(status);
      setImage(image);
      setBgImage(bgimage);

      let userArray = [];

      // ✅ Handles BOTH cases:
      if (typeof user === "string") {
        try {
          userArray = JSON.parse(user);
        } catch (err) {
          console.warn("Invalid JSON in `user`:", user);
        }
      } else if (Array.isArray(user)) {
        userArray = user;
      }

      let matchedOptions = [];

      if (userArray.includes("all")) {
        matchedOptions = [{ value: "all", label: "All" }];
      } else if (userArray.length > 0) {
        const userNumbers = userArray.map(Number);
        matchedOptions = options.filter(opt =>
          userNumbers.includes(opt.value)
        );
      }

      setSelectedOptions(matchedOptions);

      if (image == null) {
        setLayout("custom");
      }

    } catch (error) {
      console.error("Error fetching message:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Failed to fetch message data. Please try again later.",
      });
    }
  };

  fetchMessageData();
}, [id, options]); 

  useEffect(() => {
    if (image) {
      const objectUrl =
        typeof image === "string"
          ? `${import.meta.env.REACT_APP_BASE_URL}/${image}`
          : URL.createObjectURL(image);
      setPreviewUrl(objectUrl);

      if (typeof image !== "string") {
        return () => URL.revokeObjectURL(objectUrl);
      }
    }
  }, [image]);

  useEffect(() => {
    if (bgImage) {
      const objectUrl =
        typeof bgImage === "string"
          ? `${import.meta.env.REACT_APP_BASE_URL}/${bgImage}`
          : URL.createObjectURL(bgImage);
      setbgPreviewUrl(objectUrl);

      if (typeof image !== "string") {
        return () => URL.revokeObjectURL(objectUrl);
      }
    }
  }, [bgImage]);

  const onDrop = useCallback(
    (acceptedFiles) => {
      const imageFile = acceptedFiles[0];
      if (imageFile && imageFile.type.startsWith("image/")) {
        const MAX_FILE_SIZE_MB = 20;
        const fileSizeInMB = imageFile.size / (1024 * 1024); // Convert bytes to MB

        if (fileSizeInMB > MAX_FILE_SIZE_MB) {
          Swal.fire({
            icon: "warning",
            title: "File Too Large",
            text: "Please upload an image smaller than 20MB.",
          });
          return;
        }

        if (layout === "default") {
          setImage(imageFile);
        } else {
          setBgImage(imageFile);
        }
      }
    },
    [setImage, setBgImage, layout]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [],
    },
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

    if (new Date(startDate) > new Date(endDate)) {
      Swal.fire({
        icon: "error",
        title: "Invalid Date Range",
        text: "The start date cannot be later than the end date.",
      });
      return;
    }

    if (!selectedOptions || selectedOptions.length === 0) {
      Swal.fire({
        icon: "error",
        title: "Required Field",
        text: "Please select at least one user",
      });
      return;
    }

    let selectedUserIds = selectedOptions.some(
      (option) => option.value === "all"
    )
      ? ["all"]
      : selectedOptions.map((option) => String(option.value));

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("startDate", startDate);
    formData.append("endDate", endDate);
    formData.append("status", status);

    selectedUserIds.forEach((option) => {
      formData.append("selectedOptions[]", option);
    });

    if (layout === "default" && image) {
      formData.append("image", image);
    } else if (layout === "custom" && bgImage) {
      formData.append("bgimage", bgImage);
    }

    for (let [key, value] of formData.entries()) {
      // console.log(`${key}: ${value}`);
    }

    try {
      const response = await axios.put(
        `${import.meta.env.REACT_APP_BASE_URL}/api/message/geteditmessage/${id}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          params: { logip, logid },
        }
      );
      // console.log(response.data);
      Swal.fire({
        icon: "success",
        title: "Success!",
        text: "Message updated successfully.",
      });
      if (Role == "Admin") {
        navigate("/managemessage");
      } else if (Role == "HR") {
        navigate("/hrmessagetable");
      }
    } catch (error) {
      console.error("Error updating data:", error);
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

  "image", bgImage;
  // console.log(user);
  const handleCancel = () => {};
  return (
    <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="SingleForm">
          <div className="form-container">
            <h2 className="text-center">Edit Message</h2>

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
                  <>
                    <div className="col-md-6 form-group">
                      <label htmlFor="title">Edit Title:</label>
                      <input
                        type="text"
                        id="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Edit Title"
                        required
                        className={
                          theme === "dark"
                            ? "input-field dark-theme"
                            : "input-field light-theme"
                        }
                      />
                    </div>
                    <div className="col-md-12 form-group">
                      {/* ---------------------- */}

                      <label htmlFor="image" style={{ marginTop: "5px" }}>
                        Upload Image:
                      </label>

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

                        {/* Hover Overlay */}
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

                        {previewUrl ? (
                          <img
                            src={previewUrl}
                            alt="Preview"
                            style={{
                              display: "block",
                              maxHeight: "200px",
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
                  </>
                )}
              </div>

              {layout === "custom" && (
                <div className="row">
                  <div className="col-md-12 form-group">
                    <label htmlFor="bg-image">
                      Upload New Background Image:
                    </label>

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

                      {/* Hover Overlay */}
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
                    {/* <input
                      type="file"
                      id="bg-image"
                      accept="image/*"
                      onChange={(e) => setBgImage(e.target.files[0])}
                      className={
                        theme === "dark"
                          ? "input-field dark-theme"
                          : "input-field light-theme"
                      }
                    /> */}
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
                  <label htmlFor="options">Select Employees:</label>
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
                            ? "#444"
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
                  Update Message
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

export default EditMessage;
