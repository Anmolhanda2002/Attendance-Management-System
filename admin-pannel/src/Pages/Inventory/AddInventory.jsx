import { useState, useEffect, useCallback } from "react";
import Select from "react-select";
import axios from "axios";
import getSwalTheme from "../../utils/Swaltheme";
import Spinner from "../../utils/Spinner";
import { useDropzone } from "react-dropzone";
import axiosInstance from "../../../src/components/utils/AxiosIntance";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import "../../scss/css/SingleForm.css";
import { useSelector } from "react-redux";
const AddInventory = () => {
  const theme = useSelector((state) => state.theme);
  const Swal = getSwalTheme();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState([]); // Store array of File objects
  const [imageUrls, setImageUrls] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [quantity, setQuantity] = useState(0);
  const [brandName, setBrandName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const role = localStorage.getItem("role");

  const [logip, setIpAddress] = useState("");
  const logid = localStorage.getItem("id");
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

  const MAX_FILE_SIZE_MB = 20;
  const MAX_TOTAL_FILES = 5;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/*": [] },
    multiple: true,
    onDrop: (acceptedFiles) => {
      if (!acceptedFiles || acceptedFiles.length === 0) return;

      const filteredFiles = acceptedFiles.filter((file) => {
        const fileSizeMB = file.size / (1024 * 1024);
        if (fileSizeMB > MAX_FILE_SIZE_MB) {
          Swal.fire({
            icon: "warning",
            title: "File Too Large",
            text: `${file.name} is larger than 20MB. Please upload smaller images.`,
          });
          return false;
        }
        return true;
      });

      const newFiles = filteredFiles.filter(
        (newFile) =>
          !images.some(
            (existingFile) =>
              existingFile.name === newFile.name &&
              existingFile.size === newFile.size
          )
      );

      if (images.length + newFiles.length > MAX_TOTAL_FILES) {
        Swal.fire({
          icon: "warning",
          title: "Too Many Files",
          text: `You can upload a maximum of ${MAX_TOTAL_FILES} images.`,
        });
        return;
      }

      const newUrls = newFiles.map((file) => URL.createObjectURL(file));
      setImages((prev) => [...prev, ...newFiles]);
      setImageUrls((prev) => [...prev, ...newUrls]);
    },
  });

  useEffect(() => {
    return () => {
      imageUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imageUrls]);

  useEffect(() => {
    const fetchCategory = async () => {
      try {
        const response = await axiosInstance.get(
          "/api/inventory/getcategorydataselect"
        );
        const data = response.data.data.map((item) => ({
          value: item.id,
          label: item.category_name,
        }));
        setCategoryOptions(data);
        // console.log(response);
      } catch (error) {
        console.error("Error fetching categories:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCategory();
  }, []);

  const handleRemoveImage = (indexToRemove) => {
    setImages((prev) => prev.filter((_, index) => index !== indexToRemove));
    setImageUrls((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const MAX_INT_VALUE = 99999;
    if (!selectedCategory) {
      Swal.fire("Error", "Please select a category.", "error");
      return;
    }

    if (quantity < 0) {
      Swal.fire("Error", "Quantity cannot be negative.", "error");
      return;
    }

    


    if (
      quantity === "" ||
      isNaN(quantity) ||
      !Number.isInteger(Number(quantity)) ||
      quantity < 0 ||
      quantity > MAX_INT_VALUE
    ) {
      Swal.fire("Invalid Quantity", `Please enter a valid Quantity.`, "error");
      return;
    }
    const formData = new FormData();
    formData.append("name", title);
    formData.append("description", description);
    formData.append("category", selectedCategory.value);
    formData.append("purchase_date", startDate);
    formData.append("expiry_date", endDate);
    formData.append("brand_name", brandName);
    formData.append("quantity", quantity);
    formData.append("logip", logip);
    formData.append("logid", logid);

    // Append multiple images
    images.forEach((image) => {
      formData.append("product_images", image);
    });

    try {
      const response = await axiosInstance.post(
        "/api/inventory/postinventorydata",
        formData
      );
      Swal.fire("Success", "Inventory item added successfully.", "success");

      // Navigate to the appropriate inventory page based on the role
      if (role === "Admin") {
        navigate("/inventory");
      } else {
        navigate("/hrinventory");
      }
    } catch (error) {
      console.error("Error submitting inventory:", error);
      Swal.fire("Error", "Failed to add inventory item.", "error");
    }
  };

  if (loading) {
    return <Spinner />;
  }

  return (
    <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
      <motion.div
        className="employee-leave"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="SingleForm">
          <div className="form-container">
            <h2 className="text-center">Add Inventory</h2>

            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-6 form-group">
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
                        zIndex: 99,
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        color: theme === "dark" ? "#fff" : "#000",
                      }),
                      input: (base) => ({
                        ...base,
                        color: theme === "dark" ? "#fff" : "#000", // Set text input color based on theme
                      }),
                      option: (provided, state) => ({
                        ...provided,
                        backgroundColor: state.isSelected
                          ? theme === "dark"
                            ? "#2C353D"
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
                </div>

                <div className="col-md-6 form-group">
                  <label htmlFor="name-addinventory">Name:</label>
                  <input
                    type="text"
                    id="name-addinventory"
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter Name"
                    required
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-md-6 form-group">
                  <label htmlFor="quantity">Quantity:</label>
                  <input
                    type="number"
                    id="quantity"
                    min="0"
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="Enter Quantity"
                    required
                  />
                </div>

                <div className="col-md-6 form-group">
                  <label htmlFor="brand-name">Brand Name:</label>
                  <input
                    type="text"
                    id="brand-name"
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Enter Brand Name"
                    required
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-md-12 form-group">
                  <label htmlFor="description">Description:</label>
                  <textarea
                    id="description"
                    rows="4"
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter Description"
                    required
                    style={{ width: "100%" }}
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-md-4 form-group">
                  <label htmlFor="images">Upload Images:</label>
                  <div className="col-md-12 form-group">
                    <div
                      {...getRootProps()}
                      className={`dropzone ${theme === "dark" ? "dark-theme" : "light-theme"}`}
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
                          multiple: true, // Allow multiple file selection
                        })}
                      />

                      {images.length > 0 && imageUrls.length > 0 ? (
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "10px",
                            justifyContent: "center",
                          }}
                        >
                          {imageUrls.map((url, index) => (
                            <div key={index} style={{ position: "relative" }}>
                              <img
                                src={url}
                                alt={`Preview ${index + 1}`}
                                style={{
                                  maxHeight: "150px",
                                  maxWidth: "150px",
                                  marginBottom: "10px",
                                  borderRadius: "4px",
                                  border:
                                    theme === "dark"
                                      ? "1px solid #555"
                                      : "1px solid #ddd",
                                  objectFit: "cover",
                                }}
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveImage(index);
                                }}
                                style={{
                                  position: "absolute",
                                  top: "5px",
                                  right: "5px",
                                  background: "rgba(0, 0, 0, 0.5)",
                                  color: "white",
                                  border: "none",
                                  borderRadius: "50%",
                                  width: "24px",
                                  height: "24px",
                                  cursor: "pointer",
                                  lineHeight: "20px",
                                  fontSize: "14px",
                                  padding: 0,
                                }}
                                title="Remove"
                              >
                                &times;
                              </button>
                            </div>
                          ))}

                          <p style={{ margin: "0", width: "100%" }}>
                            {isDragActive
                              ? "Drop to add more images"
                              : "Click to add more or drag new images"}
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
                              ? "Drop your images here"
                              : "Drag & drop images here, or click to select"}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="col-md-4 form-group">
                  <label htmlFor="start-date">Purchase Date:</label>
                  <input
                    type="date"
                    id="start-date"
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="col-md-4 form-group">
                  <label htmlFor="end-date">Expiry Date:</label>
                  <input
                    type="date"
                    id="end-date"
                    className={
                      theme === "dark"
                        ? "input-field dark-theme"
                        : "input-field light-theme"
                    }
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="button-group">
                <button type="submit" id="Commonbutton">
                  Add Inventory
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

export default AddInventory;
