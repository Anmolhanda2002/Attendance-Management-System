import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import axiosInstance from "../components/utils/AxiosIntance";

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notificationCount, setNotificationCount] = useState(0);
  const [role, setRole] = useState(null);
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const storedRole = localStorage.getItem("role");
    const storedId = localStorage.getItem("id");
    setRole(storedRole);
    setUserId(storedId);
  }, []);

  const fetchLeaveNotificationCount = useCallback(async () => {
    try {
      if (!role || !userId) return;

      if (role === "Admin") {
        const response = await axiosInstance.get(
          `/admin/approveleavecountnotification`
        );
        setNotificationCount(response.data.count || 0);
      } else if (role === "HR") {
        const response = await axiosInstance.get(
          `/admin/hrapproveleavecountnotification`,
          { params: { userid: userId } }
        );
        setNotificationCount(response.data.count || 0);
      } else if (role === "Employee" || role === "TeamLeader" || role === "Manager") {
        const response = await axiosInstance.get(
          `/api/employee/getcountemployeenotification`,
          { params: { userid: userId } }
        );
        setNotificationCount(response.data.count || 0);
      }
    } catch (error) {
      console.error("Error fetching notification count:", error);
    }
  }, [role, userId]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token || !role || !userId) return;

    fetchLeaveNotificationCount();
    const interval = setInterval(fetchLeaveNotificationCount, 10000);
    return () => clearInterval(interval);
  }, [fetchLeaveNotificationCount, role, userId]);

  return (
    <NotificationContext.Provider
      value={{
        notificationCount,
        refreshNotificationCount: fetchLeaveNotificationCount,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => useContext(NotificationContext);
