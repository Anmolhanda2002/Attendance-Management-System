import { useEffect, useState } from "react";
import axiosInstance from "../../../components/utils/AxiosIntance";
import getSwalTheme from "../../../utils/Swaltheme";
import Spinner from "../../../utils/Spinner";
import axios from "axios";
import { Carousel } from "react-responsive-carousel";
import "react-responsive-carousel/lib/styles/carousel.min.css";
import "../../ViewUser/InventoryShow.css";
import NoImage from "../../../assets/NoImage.png";
const InventoryShow = () => {
  const [inventoryData, setInventoryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const Swal = getSwalTheme();
  const [logip, setIpAddress] = useState("");
  const logid = localStorage.getItem("id");
  const id = localStorage.getItem("id");
  const [userid, setuserid] = useState(null);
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
    if (!id) return; // Make sure `id` is present (probably from props or route)

    const FetchAssignInventory = async () => {
      try {
        // First API call to get emp_id using user id
        const userRes = await axiosInstance.get(`/admin/fetchEmployeeId/${id}`);
        // console.log("user result", userRes.data);

        const empId = userRes.data.emp_id;
        setuserid(empId); // Optional: if you need it in other components

        // Second API call using emp_id to fetch inventory
        const inventoryRes = await axiosInstance.get(
          `/api/inventory/getassigninventory/${empId}`
        );

        if (inventoryRes.data.success) {
          setInventoryData(inventoryRes.data.data);
          setError(null);
        } else {
          setInventoryData([]);
          setError("No inventory items found.");
        }
      } catch (error) {
        console.error("Error fetching inventory:", error);
        setError("Error fetching inventory data.");
      } finally {
        setLoading(false);
      }
    };

    FetchAssignInventory();
  }, [id]); // ✅ Only run when `id` changes

  if (inventoryData.length === 0 && !loading) {
    return (
      <div className="no-inventory-message">
        <h2 style={{ textAlign: "center" }}>No Assigned Inventory</h2>
        <p style={{ textAlign: "center" }}>
          You have not assigned any inventory.
        </p>
      </div>
    );
  }

  if (loading) return <Spinner />;
  if (error) return <div>{error}</div>;

  // console.log((item) => item.productImages);

  return (
    <div className="inventory-container">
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
          </div>
        ))}
      </div>
    </div>
  );
};

export default InventoryShow;
