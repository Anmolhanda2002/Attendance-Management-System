import React, { useEffect, useState } from "react";
import axiosInstance from "../../../components/utils/AxiosIntance";
import Spinner from "../../../utils/Spinner";
import { motion } from "framer-motion";
import "./EmployeeNotication.css";

const statusColors = {
  Approved: "#4caf50",
  Rejected: "#f44336",
  Pending: "#ff9800",
};

const UserNotification = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const role = localStorage.getItem("role");
  const userid = localStorage.getItem("id");

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await axiosInstance.get(
          "/api/employee/getnotificationuser",
          {
            params: { userid },
          }
        );
        setNotifications(res.data.leaveNotifications || []);
      } catch (error) {
        console.error("Error fetching notifications:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, [userid]);

  useEffect(() => {
    const markSeen = async () => {
      try {
        await axiosInstance.put("/api/employee/markSeenEmployee", { userid });
      } catch (err) {
        console.error("Error updating seen status:", err);
      }
    };

    window.addEventListener("beforeunload", markSeen);
    return () => {
      markSeen();
      window.removeEventListener("beforeunload", markSeen);
    };
  }, [userid]);

  return (
    <div className={`notification-page ${role.toLowerCase()}-theme`}>
      {loading ? (
        <Spinner />
      ) : notifications.length === 0 ? (
        <p className="text-center">No new notifications response.</p>
      ) : (
        notifications.map((n, i) => (
          <motion.div
            key={n.id}
            className="notification-card"
            initial={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ duration: 0.3, delay: i * 0.1 }}
          >
            <div className="notification-header">
              <h4>{n.type} Leave</h4>
              <span
                className="status-badge"
                style={{ backgroundColor: statusColors[n.status] || "#999" }}
              >
                {n.status || "Pending"}
              </span>
            </div>
            <p>
              <strong>From:</strong>{" "}
              {new Date(n.start_date).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}{" "}
              to{" "}
              {n.end_date
                ? new Date(n.end_date).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "N/A"}
            </p>
            <p>
              <strong>Reason:</strong> {n.comment}
            </p>
            {n.type === "ShortLeave" && (
              <>
                <p>
                  <strong>In Time:</strong> {n.shortInTime}
                </p>
                <p>
                  <strong>Out Time:</strong> {n.shortOutTime}
                </p>
              </>
            )}
          </motion.div>
        ))
      )}
    </div>
  );
};

export default UserNotification;
