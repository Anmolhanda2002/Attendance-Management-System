import React, { useState, useEffect } from "react";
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
import { MdDelete } from "react-icons/md";
const EditInventory = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useSelector((state) => state.theme);
  const Swal = getSwalTheme();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState([]); // New images to upload
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [quantity, setQuantity] = useState(0);
  const [brandName, setBrandName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logip, setIpAddress] = useState("");
  const [imageUrls, setImageUrls] = useState([]); // URLs for display
  const logid = localStorage.getItem("id");
  const getrole = localStorage.getItem("role");
  const [user, setUsers] = useState([]);
  const [inventoryid, setInventoryid] = useState("");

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

  useEffect(() => {
    const fetchCategory = async () => {
      try {
        const res = await axiosInstance.get(
          "/api/inventory/getcategorydataselect"
        );
        const options = res.data.data.map((item) => ({
          value: item.id,
          label: item.category_name,
        }));
        setCategoryOptions(options);
      } catch (err) {
        console.error("Failed to fetch categories", err);
      }
    };
    fetchCategory();
  }, []);

  const fetchInventory = async () => {
    try {
      const res = await axiosInstance.get(
        `/api/inventory/geteditInventoryData/${id}`
      );
      const data = res.data.data;
      setInventoryid(data.id);
      setTitle(data.name);
      setDescription(data.description);
      setStartDate(data.purchase_date || "");
      setEndDate(data.expiry_date || "");
      setQuantity(data.quantity);
      setBrandName(data.brand_name);
      setUsers(data.assigned_users);
      const base = import.meta.env.REACT_APP_BASE_URL || "";
      const urls = [];

      if (Array.isArray(data.productImage) && data.productImage.length > 0) {
        urls.push(...data.productImage.map((img) => `${base}/${img.image}`));
      }

      // ✅ If you also have productImages (alternate source)
      if (Array.isArray(data.productImages) && data.productImages.length > 0) {
        urls.push(...data.productImages.map((img) => `${base}/${img.image}`));
      }

      setImageUrls(urls);

      setSelectedCategory({
        value: data.Category.id,
        label: data.Category.category_name,
      });
    } catch (err) {
      Swal.fire("Error", "Failed to load inventory data.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [id]);

  const MAX_FILE_SIZE_MB = 20;
  const MAX_IMAGE_COUNT = 5;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/*": [] },
    multiple: true,
    onDrop: (acceptedFiles) => {
      if (!acceptedFiles || acceptedFiles.length === 0) return;

      // 1. Filter files over 20MB
      const validSizeFiles = acceptedFiles.filter((file) => {
        const sizeMB = file.size / (1024 * 1024);
        if (sizeMB > MAX_FILE_SIZE_MB) {
          Swal.fire({
            icon: "warning",
            title: "File Too Large",
            text: `${file.name} exceeds 20MB. Please upload a smaller image.`,
          });
          return false;
        }
        return true;
      });

      // 2. Filter out duplicates from current selection only (optional)
      const uniqueFiles = [];
      const seen = new Set();
      for (const file of validSizeFiles) {
        const key = `${file.name}-${file.size}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueFiles.push(file);
        }
      }

      // 3. Enforce max image count
      if (uniqueFiles.length > MAX_IMAGE_COUNT) {
        Swal.fire({
          icon: "warning",
          title: "Image Limit Exceeded",
          text: `You can only upload up to ${MAX_IMAGE_COUNT} images.`,
        });
        return;
      }

      // 4. Replace existing images
      const newUrls = uniqueFiles.map((file) => URL.createObjectURL(file));
      setImages(uniqueFiles);
      setImageUrls(newUrls);
    },
  });

  // Remove an image by index
  const removeImage = (index) => {
    // Create new arrays excluding the image at the specified index
    const updatedImageUrls = imageUrls.filter((_, i) => i !== index);
    // If the image is a new upload (in images), remove it from images
    const updatedImages = images.filter(
      (_, i) => !imageUrls[index].startsWith("blob:")
    );
    setImageUrls(updatedImageUrls);
    setImages(updatedImages);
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
    formData.append("purchase_date", startDate || "");
    formData.append("expiry_date", endDate || "");
    formData.append("brand_name", brandName);
    formData.append("quantity", parseInt(quantity));

    // Append only new images
    images.forEach((image) => {
      formData.append("product_images", image);
    });

    try {
      const res = await axiosInstance.put(
        `/api/inventory/editInventoryData/${id}`,
        formData,
        {
          params: { logid, logip },
        }
      );

      if (res.status === 200) {
        Swal.fire("Success", "Inventory item updated successfully.", "success");
        navigate(getrole === "Admin" ? "/inventory" : "/hrinventory");
      } else {
        Swal.fire("Error", "Failed to update inventory item.", "error");
      }
    } catch (err) {
      console.error("Submit error:", err);
      Swal.fire("Error", "Failed to update inventory item.", "error");
    }
  };

  const handleCancel = () => {
    navigate(getrole === "Admin" ? "/inventory" : "/hrinventory");
  };

  if (loading) return <Spinner />;

  const handleDeleteUser = async (empid) => {
    try {
      const result = await Swal.fire({
        title: "Are you sure?",
        text: "Do you really want to discharge this item to this Employee?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33",
        cancelButtonColor: "#3085d6",
        confirmButtonText: "Yes, delete it!",
      });

      if (result.isConfirmed) {
        const response = await axiosInstance.delete(
          `/api/inventory/deleteassigninventory/${empid}/${inventoryid}`,
          {
            params: { logid, logip },
          }
        );
        fetchInventory();
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      Swal.fire(
        "Error!",
        "An error occurred while deleting the item.",
        "error"
      );
    }
  };

  return (
    <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="SingleForm">
          <div className="form-container">
            <h2 className="text-center">Edit Inventory</h2>
            <form onSubmit={handleSubmit}>
              {/* Category and Title */}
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
                        zIndex: 999,
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        color: theme === "dark" ? "#fff" : "#000",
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
                            theme === "dark" ? "#555" : "#f0f0f0",
                        },
                      }),
                    }}
                  />
                </div>

                <div className="col-md-6 form-group">
                  <label htmlFor="title">Name:</label>
                  <input
                    type="text"
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter Name"
                    className={`input-field ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                    required
                  />
                </div>
              </div>

              {/* Quantity and Brand */}
              <div className="row">
                <div className="col-md-6 form-group">
                  <label htmlFor="quantity">Quantity:</label>
                  <input
                    type="number"
                    id="quantity"
                    min="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className={`input-field ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                    placeholder="Enter Quantity"
                    required
                  />
                </div>

                <div className="col-md-6 form-group">
                  <label htmlFor="brand-name">Brand Name:</label>
                  <input
                    type="text"
                    id="brand-name"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className={`input-field ${theme === "dark" ? "dark-theme" : "light-theme"}`}
                    placeholder="Enter Brand Name"
                    required
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-md-12 form-group">
                  <label htmlFor="description">Description:</label>
                  <textarea
                    name="description"
                    rows="4"
                    placeholder="Enter description"
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                    }}
                    className="form-control"
                    required
                  ></textarea>
                </div>
              </div>

              <div className="row">
                <div className="col-md-4 form-group">
                  <label htmlFor="images">Images:</label>
                  <div className="dropzone" {...getRootProps()}>
                    <input {...getInputProps()} />
                    {imageUrls.length > 0 ? (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "10px",
                          justifyContent: "center",
                          border: `2px dashed ${isDragActive ? "#0d6efd" : theme === "dark" ? "#555" : "#ccc"}`,
                          borderRadius: "8px",
                          padding: "10px",
                        }}
                      >
                        {imageUrls.map((url, index) => (
                          <div key={index} style={{ position: "relative" }}>
                            <img
                              src={url}
                              alt=""
                              style={{
                                maxHeight: "150px",
                                maxWidth: "150px",
                                borderRadius: "5px",
                                border: "1px solid #ccc",
                              }}
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeImage(index);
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
                      </div>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "10px",
                          justifyContent: "center",
                          border: `2px dashed ${isDragActive ? "#0d6efd" : theme === "dark" ? "#555" : "#ccc"}`,
                          borderRadius: "8px",
                          padding: "10px",
                        }}
                      >
                        <p>Drag & drop images here or click to select</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="col-md-4 form-group">
                  <label htmlFor="start-date">Purchase Date:</label>
                  <input
                    type="date"
                    name="start-date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                    }}
                    className="form-control"
                  />
                </div>

                <div className="col-md-4 form-group">
                  <label htmlFor="end-date">End Date:</label>
                  <input
                    type="date"
                    name="end-date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                    }}
                    className="form-control"
                  />
                </div>
              </div>

              <div className="button-group">
                <button type="submit" id="Commonbutton">
                  Update Inventory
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

            <div className="row mt-3">
              <div className="col-md-6 form-group">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <label htmlFor="quantity" className="mb-0">
                    Users
                  </label>
                </div>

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
                        {userItem.full_name}
                        {` ( ${userItem.emp_id} )`}
                      </span>
                      <MdDelete
                        onClick={() => handleDeleteUser(userItem.emp_id)}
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
                  <p className="text-muted">No Assigned any user.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default EditInventory;
