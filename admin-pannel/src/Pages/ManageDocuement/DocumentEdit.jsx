import React, { useState, useEffect, useCallback } from "react";
import Select from "react-select";
import axios from "axios";
import getSwalTheme from "../../utils/Swaltheme";
import Spinner from "../../utils/Spinner";
import axiosInstance from "../../../src/components/utils/AxiosIntance";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { motion } from "framer-motion";
import "../../scss/css/SingleForm.css";
import { useDropzone } from "react-dropzone";
import { FaEye } from "react-icons/fa";
import { MdDelete, MdEdit, MdHelp } from "react-icons/md";
import { use } from "react";
import AddUserModal from "./AddUserModal";
const EditInventory = () => {
  const { id } = useParams();
  const role = localStorage.getItem("role");
  const navigate = useNavigate();
  const theme = useSelector((state) => state.theme);
  const Swal = getSwalTheme();
  const [title, setTitle] = useState("");
  const [images, setImages] = useState([]); // New images to upload
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logip, setIpAddress] = useState("");
  const [imageUrls, setImageUrls] = useState([]); // URLs for display
  const logid = localStorage.getItem("id");
  const getrole = localStorage.getItem("role");
  const [options, setOptions] = useState([]);
  const [existingFileName, setExistingFileName] = useState("");
  const [allUserIds, setAllUserIds] = useState([]);
  // ===========================
  const [filepath, setFilepath] = useState(null);
  const [file, setFile] = useState(null);
  const [user, setuser] = useState([]);
  const [documentId, setDocumentId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  useEffect(() => {
    const fetchIpAddress = async () => {
      try {
        const res = await axios.get("https://api.ipify.org?format=json");
        setIpAddress(res.data.ip);
      } catch (err) {
        console.error("IP fetch failed", err);
      }
    };
    fetchIpAddress();
  }, []);

  const fetchInventory = async () => {
    try {
      const res = await axiosInstance.get(`/document/editdocument/${id}`);
      const data = res.data.data;
      setTitle(data.title);
      setFilepath(data.filePath);
      setuser(data.users);
      setDocumentId(data.id);
    } catch (err) {
      Swal.fire("Error", "Failed to load inventory data.", "error");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchInventory();
  }, [id]);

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

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles && acceptedFiles.length > 0) {
      const selectedFile = acceptedFiles[0];
      const fileSizeMB = selectedFile.size / (1024 * 1024);

      if (fileSizeMB > MAX_FILE_SIZE_MB) {
        Swal.fire({
          icon: "warning",
          title: "File Too Large",
          text: "Please upload a file smaller than 20MB.",
        });
        return;
      }

      setFile(selectedFile); // ✅ Store selected file
      setFilepath(""); // ❌ Hide existing file view
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [],
      "application/msword": [],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        [],
      "application/vnd.ms-excel": [],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [],
      "text/plain": [],
    },
    multiple: false,
  });

  const fetchDocument = async (id) => {
    try {
      const response = await axios.get(
        `${import.meta.env.REACT_APP_BASE_URL}/document/documenttablefileview/${id}`
      );

      const filePath = response.data.data.filePath;
      const pdfUrl = `${import.meta.env.REACT_APP_BASE_URL}/${filePath}`;
      window.open(pdfUrl, "_blank");
    } catch (error) {
      console.error("Error fetching document:", error);
    }
  };

  const handleDeleteUser = async (userId) => {
    const confirmResult = await Swal.fire({
      title: "Are you sure?",
      text: "This will remove the user from the document.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (confirmResult.isConfirmed) {
      try {
        const response = await axiosInstance.delete(
          `/document/deleteuserfromdocument/${documentId}/${userId}`,
          {
            params: {
              logid,
              logip,
            },
          }
        );

        if (response.status === 200) {
          Swal.fire({
            title: "Deleted",
            text: "User deleted successfully.",
            icon: "success",
          }).then(() => {
            setuser((prevUsers) =>
              prevUsers.filter((user) => user.id !== userId)
            );
          });
        } else {
          Swal.fire({
            title: "Error",
            text: "Failed to delete user.",
            icon: "error",
          });
        }
      } catch (error) {
        console.error("Error deleting user from document:", error);
        Swal.fire({
          title: "Error",
          text: "Something went wrong.",
          icon: "error",
        });
      }
    }
  };

  const handleAdduser = async (selectedOptions) => {
    const userIds = selectedOptions.map((option) => option.value);

    try {
      const response = await axiosInstance.post(
        `/document/adduser/${documentId}`,
        { userIds },
        {
          params: {
            logid,
            logip,
          },
        }
      );

      if (response.status === 200) {
        Swal.fire({
          icon: "success",
          title: "Success",
          text: response.data.message || "User(s) added successfully.",
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Failed",
          text: response.data.message || "Failed to add user(s).",
        });
      }
      fetchInventory(); // Refresh inventory data after adding users
    } catch (error) {
      console.error("Error adding users:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text:
          error.response?.data?.message ||
          "Something went wrong while adding users.",
      });
    } finally {
      setShowModal(false);
    }
  };

  const handleEditDocument = async (e) => {
    e.preventDefault();

    if (!file && !title) {
      Swal.fire({
        title: "Missing Information",
        text: "Please provide either a new title or file to update.",
        icon: "warning",
      });
      return;
    }

    const confirmResult = await Swal.fire({
      title: "Are you sure?",
      text: "Do you want to update this document?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, update it",
      cancelButtonText: "Cancel",
    });

    if (!confirmResult.isConfirmed) return;

    const formData = new FormData();
    formData.append("title", title);
    if (file) {
      formData.append("file", file);
    }

    try {
      const response = await axios.put(
        `${import.meta.env.REACT_APP_BASE_URL}/document/editdocument/${id}`,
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

      if (response.status === 200) {
        Swal.fire({
          title: "Success",
          text: "Document updated successfully.",
          icon: "success",
        });
        setFile(null);
        if (role == "Admin") {
          navigate("/managedocument");
        } else if (role == "HR") {
          navigate("/hrmanageDocument");
        }
      } else {
        Swal.fire({
          title: "Error",
          text: "Failed to update document.",
          icon: "error",
        });
      }
    } catch (error) {
      console.error("Update error:", error);
      Swal.fire({
        title: "Error",
        text: "Something went wrong while updating the document.",
        icon: "error",
      });
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="SingleForm">
          <div className="form-container">
            <h2 className="text-center">Edit Document</h2>
            <form>
              {/* Category and Title */}
              <div className="row">
                {/* <div className="col-md-6 form-group">
                  <label>Select Category:</label>
                  <Select
                    classNamePrefix="react-select"
                    value={selectedCategory}
                    onChange={setSelectedCategory}
                    options={categoryOptions}
                    placeholder="Select Category"
                    styles={{
                      control: (provided) => ({
                        ...provided,
                        padding: "4px",
                        backgroundColor: theme === "dark" ? "#2C353D" : "#fff",
                        color: theme === "dark" ? "#fff" : "#000",
                        border:
                          theme === "dark"
                            ? "1px solid #666"
                            : "1px solid #ccc",
                        zIndex: 999,
                      }),
                      singleValue: (provided) => ({
                        ...provided,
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
                            theme === "dark" ? "#555" : "#f0f0f0",
                        },
                      }),
                    }}
                  />
                </div> */}

                <div className="row">
                  <div className="col-md-12 form-group">
                    <label htmlFor="image">
                      Upload Files:{" "}
                      <strong>
                        {" "}
                        {"See File Here ->"}{" "}
                        <FaEye
                          onClick={() => fetchDocument(id)}
                          style={{ cursor: "pointer" }}
                        />{" "}
                      </strong>
                    </label>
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
                          id: "file",
                          accept: "*", // Accept all file types
                          multiple: false, // Change to `true` if you want to support multiple files
                          required: true,
                        })}
                      />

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
                            className={`bi bi-cloud-arrow-up fs-3 ${isDragActive ? "text-primary" : ""}`}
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

                <div className="col-md-6 form-group">
                  <label htmlFor="title">Title</label>
                  <input
                    type="text"
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter Title"
                    className={`input-field ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                    required
                  />
                </div>
              </div>

              {/* Quantity and Brand */}
            </form>
            <div className="row mt-3">
              <div className="col-md-6 form-group">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <label htmlFor="quantity" className="mb-0">
                    Users
                  </label>
                  <button
                    onClick={() => setShowModal(true)}
                    className="btn btn-sm btn-primary"
                    style={{
                      padding: "2px 10px",
                      fontSize: "14px",
                      borderRadius: "5px",
                    }}
                  >
                    Add User
                  </button>
                </div>

                <AddUserModal
                  show={showModal}
                  onClose={() => setShowModal(false)}
                  onSubmit={handleAdduser}
                  options={options}
                  theme={theme}
                />

                {user.length > 0 ? (
                  user.map((userItem, index) => (
                    <div
                      key={index}
                      className={`d-flex justify-content-between align-items-center p-2 mb-1 rounded ${
                        theme === "dark"
                          ? "bg-dark text-light"
                          : "bg-light text-dark"
                      }`}
                    >
                      <span>
                        {userItem.first_name} {userItem.middle_name}{" "}
                        {userItem.last_name}
                        {` ( ${userItem.emp_id} )`}
                      </span>
                      <MdDelete
                        onClick={() => handleDeleteUser(userItem.id)}
                        style={{
                          cursor: "pointer",
                          color: "red",
                          fontSize: "18px",
                        }}
                        title="Remove User"
                      />
                    </div>
                  ))
                ) : (
                  <p className="text-muted">No users found.</p>
                )}
              </div>
            </div>
            <div className="button-group">
              <button onClick={handleEditDocument} id="Commonbutton">
                Update Document
              </button>
              <button
                type="button"
                id="CancelButton"
                onClick={() => navigate(-1)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default EditInventory;
