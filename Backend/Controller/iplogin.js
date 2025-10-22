const db = require("../Connection.js");

const fetchIpenable = async (req, res) => {
  try {
    let fetchIp = await db.IpLogin.findOne();

    if (!fetchIp) {
      return res.status(200).json({
        success: false,
        data: {
          enableip: "false",
          allowip: [],
        },
        message: "IP login is not enabled.",
      });
    }


    if (fetchIp.enableip === "true") {
      return res.status(200).json({
        success: true,
        data: {
          enableip: fetchIp.enableip,
          allowip: fetchIp.allowip || [],
        },
      });
    } else {
      return res.status(200).json({
        success: false,
        data: {
          enableip: "false",
          allowip: fetchIp.allowip || [],
        },
        message: "IP login is not enabled.",
      });
    }
  } catch (error) {
    console.error("Error fetching IP login:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


const fetchAddIpAddress = async (req, res) => {
  const { enableip, allip } = req.body;

  try {
    // Check if a record already exists
    let existing = await db.IpLogin.findOne();

    if (existing) {
      // Update existing record
      await existing.update({
        enableip,
        allowip: allip,
      });

      return res.status(200).json({
        success: true,
        message: "IP settings updated successfully",
        data: existing,
      });
    } else {
      // Create new record
      const newEntry = await db.IpLogin.create({
        enableip,
        allowip: allip,
      });

      return res.status(201).json({
        success: true,
        message: "IP settings created successfully",
        data: newEntry,
      });
    }
  } catch (error) {
    console.error("Error saving IP settings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save IP settings",
    });
  }
};

const fetchAddOrUpdateIpAddress = async (req, res) => {
  const { enableip } = req.body;
  try {
    // Check if a record already exists
    const existing = await db.IpLogin.findOne();

    let result;

    if (existing) {
      result = await existing.update({
        enableip: "false",
      });
    } else {
      result = await db.IpLogin.create({
        enableip,
      });
    }

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("Error in add/update IP login:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while saving IP login settings",
    });
  }
};
module.exports = {
  fetchIpenable,
  fetchAddIpAddress,
  fetchAddOrUpdateIpAddress,
};
