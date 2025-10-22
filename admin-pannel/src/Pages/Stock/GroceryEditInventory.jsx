import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axiosInstance from "../../components/utils/AxiosIntance";
import getSwalTheme from "../../utils/Swaltheme";
import Select from "react-select";
import axios from "axios";
import Spinner from "../../utils/Spinner";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import "../../scss/css/SingleForm.css";
import { FaEye } from "react-icons/fa";
import DragDropFileUpload from "../../components/DropDown";
const GroceryEditInventory = () => {
  const navigate = useNavigate();
  const Swal = getSwalTheme();
  const Getrole = localStorage.getItem("role");
  const theme = useSelector((state) => state.theme);
  const [loading, setloading] = useState(true);
  const logip = useSelector((state) => state.ipAddress);
  const logid = localStorage.getItem("id");

  const { id } = useParams();
  const [formdata, setformdata] = useState({
    name: "",
    quantity: "",
    unitprice: "",
    totalprice: "",
    useditem: "",
    purchasedate: "",
    expirydate: "",
    category: "",
    brand_name: "",
    file: null,
  });

  const [categoryOptions, setCategoryOptions] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    async function getCategoryData() {
      try {
        setloading(true);
        const response = await axiosInstance.get(
          "/api/grocery/getcategorydataforselect"
        );
        const data = response.data.response.map((item) => ({
          value: item.id,
          label: item.category_name,
        }));
        setCategoryOptions(data);
        // console.log(data);
        setloading(false);
      } catch (error) {
        console.error("Error fetching categories:", error);
      } finally {
        setloading(false);
      }
    }
    // Call the function
    getCategoryData();
  }, []);

  const Fetchdatabyid = async (id) => {
    try {
      const response = await axiosInstance.get(
        `/api/grocery/getdatabyid/${id}`
      );
      const data = response.data.response;
      setformdata({
        name: data.name || "",
        quantity: data.quantity || "",
        unitprice: data.unit_price || "",
        totalprice: (data.quantity * data.unit_price).toFixed(2) || "",
        useditem: data.used_item || "",
        purchasedate: data.purchase_date || "",
        expirydate: data.expiry_date || "",
        category: data.category || "",
        brand_name: data.brand_name || "",
        file: data.image || null,
      });
      // console.log(data);
      setSelectedCategory({
        value: data.Category.id,
        label: data.Category.category_name,
      });
      setloading(false);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setloading(false);
    }
  };


    const handleFileSelect = (selectedFile) => {
    setformdata((prev) => ({
      ...prev,
      file: selectedFile,
    }));
  };
  const handleChange = (e) => {
    const { id, value } = e.target;
    setformdata((prevForm) => {
      const updatedForm = { ...prevForm, [id]: value };

      // Automatically calculate total price when quantity or unitprice changes
      if (id === "quantity" || id === "unitprice") {
        const quantity = parseFloat(updatedForm.quantity) || 0;
        const unitprice = parseFloat(updatedForm.unitprice) || 0;
        updatedForm.totalprice = (quantity * unitprice).toFixed(2);
      }

      return updatedForm;
    });
  };
const handleSubmit = async (e) => {
  e.preventDefault();

  if (parseFloat(formdata.useditem) > parseFloat(formdata.quantity)) {
    Swal.fire({
      icon: "error",
      title: "Invalid Input",
      text: "Used item cannot be greater than quantity.",
    });
    return;
  }

  if (
    parseFloat(formdata.quantity) < 0 ||
    parseFloat(formdata.unitprice) < 0 ||
    parseFloat(formdata.totalprice) < 0
  ) {
    Swal.fire({
      icon: "error",
      title: "Invalid Input",
      text: "Quantity, Unit Price, and Total Price cannot be negative.",
    });
    return;
  }

  if (formdata.purchasedate && formdata.expirydate) {
    const purchase = new Date(formdata.purchasedate);
    const expiry = new Date(formdata.expirydate);
    if (expiry < purchase) {
      Swal.fire({
        icon: "error",
        title: "Date Error",
        text: "Expiry date cannot be earlier than purchase date.",
      });
      return;
    }
  }

  const result = await Swal.fire({
    title: "Are you sure?",
    text: "Do you want to update the inventory data?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#3085d6",
    cancelButtonColor: "#d33",
    confirmButtonText: "Yes, update it!",
    cancelButtonText: "No, cancel",
  });

  if (result.isConfirmed) {
    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", formdata.name);
      formDataToSend.append("quantity", formdata.quantity);
      formDataToSend.append("unitprice", formdata.unitprice);
      formDataToSend.append("useditem", formdata.useditem || "");
      formDataToSend.append("totalprice", formdata.totalprice);
      formDataToSend.append("purchasedate", formdata.purchasedate || "");
      formDataToSend.append("expirydate", formdata.expirydate || "");
      formDataToSend.append("brand_name", formdata.brand_name || "");
      formDataToSend.append("category", formdata.category);

      if (formdata.file) {
        formDataToSend.append("attachment", formdata.file); // must match your Multer field
      }

      await axiosInstance.put(
        `/api/grocery/editgrocerydata/${id}`,
        formDataToSend,
        {
          params: { logid, logip },
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      Swal.fire({
        icon: "success",
        title: "Updated Successfully!",
        text: "The inventory data has been updated.",
      });

      if (Getrole === "Admin") {
        navigate("/grocery_category");
      } else {
        navigate("/hrgrocery_category");
      }
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Update Failed!",
        text: "An error occurred while updating the inventory.",
      });
    }
  } else {
    Swal.fire({
      icon: "info",
      title: "Cancelled",
      text: "The inventory update was cancelled.",
    });
  }
};

  
  const handleFileView = async() => {
    try {

      const filePath = formdata.file
      const pdfUrl = `${import.meta.env.REACT_APP_BASE_URL}/${filePath}`;
      window.open(pdfUrl, "_blank");
    } catch (error) {
      console.error("Error fetching document:", error);
    }
  };

  useEffect(() => {
    Fetchdatabyid(id);
  }, [id]);

  if (loading) {
    return (
      <div>
        <Spinner />
      </div>
    );
  }

  "category", selectedCategory;

  return (
    <div className="SingleForm">
      <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
        <div className="form-container">
          <h2 className="text-center">Edit Stock Inventory</h2>

          <form onSubmit={handleSubmit}>
            {/* Row 1: Category & Name */}
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Select Category</label>
                <Select
                  classNamePrefix="react-select"
                  value={selectedCategory}
                  onChange={(opt) => {
                    setSelectedCategory(opt);
                    setForm((f) => ({
                      ...f,
                      category: opt ? opt.value : null,
                    }));
                  }}
                  options={categoryOptions}
                  placeholder="Select Category"
                  styles={{
                    control: (provided) => ({
                      ...provided,
                      padding: "4px",
                      backgroundColor: theme === "dark" ? "#2C353D" : "#fff",
                      color: theme === "dark" ? "#fff" : "#000",
                      border:
                        theme === "dark" ? "1px solid #666" : "1px solid #ccc",
                      zIndex: 99,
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
                          ? "#2C353D"
                          : "#ddd"
                        : theme === "dark"
                          ? "#2C353D"
                          : "#fff",
                      color: theme === "dark" ? "#fff" : "#000",
                      "&:hover": {
                        backgroundColor: theme === "dark" ? "#555" : "#f0f0f0",
                      },
                    }),
                  }}
                />
              </div>
              <div className="col-md-6 mb-3">
                <label htmlFor="name" className="form-label">
                  Name
                </label>
                <input
                  id="name"
                  type="text"
                  className="input-field"
                  value={formdata.name}
                  onChange={handleChange}
                  placeholder="Enter Name"
                  required
                />
              </div>
            </div>

            {/* Row 2: Quantity & Unit Price */}
            <div className="row">
              <div className="col-md-4 mb-3">
                <label htmlFor="brand_name" className="form-label">
                  Brand Name
                </label>
                <input
                  id="brand_name"
                  type="text"
                  className="input-field"
                  value={formdata.brand_name}
                  onChange={handleChange}
                  placeholder="Enter Brand Name"
                  required
                />
              </div>

              <div className="col-md-4 mb-3">
                <label htmlFor="quantity" className="form-label">
                  Quantity
                </label>
                <input
                  id="quantity"
                  type="number"
                  min="0"
                  className="input-field"
                  value={formdata.quantity}
                  onChange={handleChange}
                  placeholder="Enter Quantity"
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label htmlFor="unitprice" className="form-label">
                  Unit Price
                </label>
                <input
                  id="unitprice"
                  type="number"
                  min="0"
                  className="input-field"
                  value={formdata.unitprice}
                  onChange={handleChange}
                  placeholder="Enter Unit Price"
                  required
                />
              </div>
            </div>

            {/* Row 3: Total Price & Used Item */}
            <div className="row">
              <div className="col-md-6 mb-3">
                <label htmlFor="totalprice" className="form-label">
                  Total Price
                </label>
                <input
                  id="totalprice"
                  type="number"
                  className="input-field"
                  value={formdata.totalprice}
                  placeholder="Auto-calculated"
                  readOnly
                />
              </div>
              <div className="col-md-6 mb-3">
                <label htmlFor="useditem" className="form-label">
                  Used Item
                </label>
                <input
                  id="useditem"
                  type="number"
                  min="0"
                  className="input-field"
                  value={formdata.useditem}
                  onChange={handleChange}
                  placeholder="Enter Used Item"
                />
              </div>
            </div>

            {/* Row 4: Purchase Date & Expiry Date */}
            <div className="row">
              <div className="col-md-6 mb-3">
                <label htmlFor="purchasedate" className="form-label">
                  Purchase Date
                </label>
                <input
                  id="purchasedate"
                  type="date"
                  className="input-field"
                  value={formdata.purchasedate}
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-6 mb-3">
                <label htmlFor="expirydate" className="form-label">
                  Expiry Date
                </label>
                <input
                  id="expirydate"
                  type="date"
                  className="input-field"
                  value={formdata.expirydate}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div className="row">
              <div className="col-md-12 mb-3">
                <label htmlFor="description" className="form-label">
                  Upload File <FaEye onClick={handleFileView}/>
                </label>
                <DragDropFileUpload
                  onFileSelect={handleFileSelect}
                  file={formdata.file}
                />
              </div>
            </div>
            {/* Buttons */}
            <div className="row">
              <div className="col-12 mt-3 d-flex gap-2">
                <button type="submit" id="Commonbutton">
                  Submit
                </button>
                <button
                  type="button"
                  id="CancelButton"
                  className="btn btn-secondary"
                  onClick={() => navigate(-1)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default GroceryEditInventory;
