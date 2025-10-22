import { useEffect, useState } from "react";
import axiosInstance from "../../components/utils/AxiosIntance";
import getSwalTheme from "../../utils/Swaltheme";
import Spinner from "../../utils/Spinner";
import axios from "axios";
import { Carousel } from "react-responsive-carousel";
import "react-responsive-carousel/lib/styles/carousel.min.css";
import "./InventoryShow.css";
import NoImage from "../../assets/NoImage.png";
import { useNavigate } from "react-router-dom";
const InventoryShow = ({ userid, id }) => {
  const role = localStorage.getItem("role");
  const navigate = useNavigate();
  const [inventoryData, setInventoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const Swal = getSwalTheme();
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

  useEffect(() => {
    if (!userid) return;

    const FetchAssignInventory = async () => {
      try {
        const response = await axiosInstance.get(
          `/api/inventory/getassigninventory/${userid}`
        );

        if (response.data.success) {
          setInventoryData(response.data.data);
          setError(null);
        } else {
          setInventoryData([]);
          setError("No inventory items found.");
        }
        setLoading(false);
      } catch (error) {
        console.error("Error fetching inventory:", error);
        setError("Error fetching inventory data.");
      } finally {
        setLoading(false);
      }
    };

    FetchAssignInventory();
  }, [userid]);

  const handleAddInventory = () => {
    if (role == "Admin") {
      navigate(`/assign_inventory/${id}`);
    } else if (role == "HR") {
      navigate(`/hrassign_inventory_user/${id}`);
    }
  };

  if (inventoryData.length === 0 && !loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
          padding: "20px",
        }}
      >
        <div
          style={{
            backgroundColor: "#FFF3CD",
            border: "1px solid #ddd",
            borderRadius: "12px",
            padding: "30px 40px",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
            maxWidth: "500px",
            width: "100%",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              fontSize: "1.75rem",
              marginBottom: "1rem",
              color: "#333",
            }}
          >
            No Assigned Inventory Found for Employee {userid}
          </h2>
          <p
            style={{
              fontSize: "1.1rem",
              color: "#666",
              marginBottom: "1.5rem",
            }}
          >
            You have not assigned any inventory to this Employee.
          </p>
          <button
            onClick={handleAddInventory}
            style={{
              backgroundColor: "#007bff",
              color: "white",
              padding: "10px 20px",
              fontSize: "1rem",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              transition: "background-color 0.3s ease",
            }}
            onMouseOver={(e) => (e.target.style.backgroundColor = "#007bff")}
            onMouseOut={(e) => (e.target.style.backgroundColor = "#007bff")}
          >
            Add Inventory
          </button>
        </div>
      </div>
    );
  }

  const handleEdit = (userId, itemid) => {
    if (role === "Admin") {
      navigate(`/editinventory/${itemid}`);
    } else {
      navigate(`/hreditinventory/${itemid}`);
    }
  };
  const handleDelete = async (empid, id) => {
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
          `/api/inventory/deleteassigninventory/${empid}/${id}`,
          {
            params: { logid, logip },
          }
        );

        if (response.data.success) {
          setInventoryData((prevData) =>
            prevData.filter((item) => item.id !== id)
          );
          Swal.fire("Deleted!", "The item has been deleted.", "success");
        } else {
          Swal.fire(
            "Error!",
            response.data.message || "Failed to delete the item.",
            "error"
          );
        }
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

  if (loading) return <Spinner />;
  if (error) return <div>{error}</div>;

  return (
    <div className="inventory-container">
      <h2 className="inventory-title">
        Assigned Inventory for User {userid}{" "}
        <button
          onClick={handleAddInventory}
          style={{
            backgroundColor: "#007bff",
            color: "white",
            padding: "10px 20px",
            fontSize: "1rem",
            border: "none",
            borderRadius: "8px",
            marginLeft: "40px",
  
            boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
            cursor: "pointer",
            transition: "background-color 0.3s ease",
          }}
          onMouseOver={(e) => (e.target.style.backgroundColor = "#007bff")}
          onMouseOut={(e) => (e.target.style.backgroundColor = "#007bff")}
        >
          Add Inventory
        </button>
      </h2>
      <div className="inventory-grid">
        {inventoryData.map((item) => (
          <div key={item.id} className="inventory-card">
            {item.productImages && item.productImages.length > 0 && (
              <Carousel
                showThumbs={false}
                showStatus={false}
                infiniteLoop
                autoPlay
                interval={3000}
                className="inventory-carousel"
              >
                {item.productImages.map((img) => (
                  <div key={img.id}>
                    <img
                      src={
                        img.image
                          ? `${import.meta.env.REACT_APP_BASE_URL}/${img.image}`
                          : NoImage
                      }
                      alt="product"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = NoImage;
                      }}
                    />
                  </div>
                ))}
              </Carousel>
            )}
            <div className="inventory-body">
              <h3 className="inventory-name">{item.name}</h3>

              <div className="inventory-brandname">
                <p className="inventory-info">
                  <strong>Category:</strong>{" "}
                  {item.Category?.category_name || "N/A"}
                </p>
                <p className="inventory-info">
                  <strong>Brand:</strong> {item.brand_name || "N/A"}
                </p>
              </div>
              <pre className="inventory-description">{item.description}</pre>
            </div>
            <div className="inventory-actions">
              <button
                onClick={() => handleEdit(userid, item.id)}
                className="edit-btn"
              >
                ✎ Edit
              </button>
              <button
                onClick={() => handleDelete(userid, item.id)}
                className="delete-btn"
              >
                &#x2715;
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InventoryShow;
