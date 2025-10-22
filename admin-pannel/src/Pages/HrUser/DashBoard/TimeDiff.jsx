import React, { useEffect, useState } from "react";

const TimeDiffDisplay = ({ in_time, out_time }) => {
  const [timeDiff, setTimeDiff] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // No in_time provided
    if (!in_time || !/^\d{2}:\d{2}:\d{2}$/.test(in_time)) {
      setTimeDiff("Mark In Time");
      setLoading(false);
      return;
    }

    setLoading(true); // Start loading while calculating
    const today = new Date().toISOString().split("T")[0];
    const inTimeDate = new Date(`${today}T${in_time}`);

    if (isNaN(inTimeDate.getTime())) {
      setTimeDiff("Invalid In-Time Format");
      setLoading(false);
      return;
    }

    const calculateDiff = (endTime) => {
      const diffMs = endTime - inTimeDate;
      if (diffMs < 0) return "00:00:00 Hrs";

      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

      return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(
        seconds
      ).padStart(2, "0")} Hrs`;
    };

    if (out_time && /^\d{2}:\d{2}:\d{2}$/.test(out_time)) {
      const outTimeDate = new Date(`${today}T${out_time}`);
      if (isNaN(outTimeDate.getTime())) {
        setTimeDiff("Invalid Out-Time Format");
        setLoading(false);
        return;
      }
      setTimeDiff(calculateDiff(outTimeDate));
      setLoading(false);
    } else {
      const interval = setInterval(() => {
        setTimeDiff(calculateDiff(new Date()));
        setLoading(false);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [in_time, out_time]);

  return (
    <div style={styles.container}>
      <div style={styles.header}>Working Time</div>
      <div style={styles.timer}>
        <span
          style={
            timeDiff === "Mark In Time" ||
            timeDiff.includes("Invalid") ||
            loading
              ? styles.loading
              : styles.timerText
          }
        >
          {loading ? "Loading..." : timeDiff}
        </span>
      </div>
    </div>
  );
};

const styles = {
  container: {
    backgroundColor: "#5856d6",
    padding: "15px 25px",
    borderRadius: "12px",
    boxShadow: "0 6px 18px rgba(0, 0, 0, 0.2)",
    textAlign: "center",
    animation: "pulse 1s infinite alternate",
  },
  header: {
    color: "white",
    fontWeight: "bold",
    fontSize: "16px",
    marginBottom: "10px",
  },
  timer: {
    display: "flex",
    justifyContent: "center",
  },
  timerText: {
    color: "#ffffff",
    fontSize: "24px",
    letterSpacing: "2px",
    fontWeight: "600",
  },
  loading: {
    color: "white",
    fontSize: "18px",
    fontWeight: "500",
  },
};

export default TimeDiffDisplay;
