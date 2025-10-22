const db = require("../../Connection");
const { Op, Sequelize } = require("sequelize");
const fs = require("fs");
const path = require("path");
const logs = require("../../utils/LogsFunction");
const AllUserSend = async (req, res) => {
  try {
    const user = await db.users.findAll({
      attributes: ["id", "emp_id", "first_name", "middle_name", "last_name"],
    });
    if (!user) {
      return res.status(404).json({ message: "Not user Found" });
    }
    res.json(user);
  } catch (error) {
    res.json(error);
  }
};

const AddDocument = async (req, res) => {
  const { title, user_ids, logip, logid } = req.body; // user_ids: ["1", "2"] or "all"
  const file = req.file;

  try {
    if (!file || !title || !user_ids) {
      return res.status(400).json({ message: "Missing required data" });
    }

    let users = [];
    let rawUserIds = user_ids;

    if (typeof user_ids === "string") {
      try {
        rawUserIds = JSON.parse(user_ids);
      } catch {
        rawUserIds = user_ids.trim();
      }
    }

    if (rawUserIds === "all") {
      users = await db.users.findAll({ attributes: ["id"] });
    } else {
      const userIdArray = Array.isArray(rawUserIds)
        ? rawUserIds
        : rawUserIds.split(",").map((id) => id.trim());

      users = await db.users.findAll({
        where: { id: userIdArray },
        attributes: ["id"],
      });
    }

    // Step 2: Validate at least one user found
    if (!users || users.length === 0) {
      return res.status(400).json({
        message: "No valid users found to assign the document",
      });
    }

    // Step 3: Save the document
    const newDoc = await db.DocumentUpload.create({
      title,
      filePath: `uploadDocument/${file.filename}`,
    });

    // Step 4: Link users in userDocument
    const userDocumentLinks = users.map((user) => ({
      userId: user.id,
      documentId: newDoc.id,
    }));

    await db.userDocument.bulkCreate(userDocumentLinks);
    logs(logid, logip, "/Upload Document", "Success", newDoc);
    return res.status(201).json({
      message: "Document uploaded and assigned successfully",
      data: newDoc,
    });
  } catch (err) {
    console.error("Upload Error:", err);
    logs(logid, logip, "/Upload Document", "Failed", newDoc);
    res.status(500).json({
      message: "Internal server error",
      error: err.message,
    });
  }
};

const GetDocumentsByUserId = async (req, res) => {
  const { userId } = req.params;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const offset = (page - 1) * limit;
  const search = req.query.search || "";
  const sortColumn = req.query.sort?.column || "id";
  const sortOrder = req.query.sort?.order || "desc";

  const validSortColumns = ["id", "title", "createdAt"];
  if (!validSortColumns.includes(sortColumn)) {
    return res.status(400).json({ message: "Invalid sort column" });
  }

  try {
    // Check user exists
    const user = await db.users.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Get documents linked to this user with filters
    const result = await db.DocumentUpload.findAndCountAll({
      include: [
        {
          model: db.users,
          as: "users",
          where: { id: userId },
          through: { attributes: [] },
          required: true,
          attributes: [], // don't include user fields in response
        },
      ],
      where: {
        ...(search && {
          title: {
            [Op.like]: `%${search}%`,
          },
        }),
      },
      attributes: ["id", "title", "filePath", "createdAt"],
      order: [[sortColumn, sortOrder]],
      offset,
      limit,
      distinct: true,
    });

    const totalPages = Math.ceil(result.count / limit);

    res.status(200).json({
      message: "Documents fetched successfully",
      data: result.rows,
      count: result.count,
      totalPages,
      currentPage: page,
    });
  } catch (err) {
    console.error("Fetch Error:", err);
    res.status(500).json({
      message: "Internal server error",
      error: err.message,
    });
  }
};

// ==============================================================

const ShowAllDocument = async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const offset = (page - 1) * limit;
  const search = req.query.search || "";
  const sortColumn = req.query.sort?.column || "id";
  const sortOrder = req.query.sort?.order || "desc";

  const validSortColumns = [
    "id",
    "title",
    "createdAt",
    "first_name",
    "last_name",
    "middle_name",
    "emp_id",
  ];

  if (!validSortColumns.includes(sortColumn)) {
    return res.status(400).json({ message: "Invalid sort column" });
  }

  try {
    const whereClause = {};

    if (search) {
      whereClause[Op.or] = [
        {
          title: {
            [Op.like]: `%${search}%`,
          },
        },
        Sequelize.literal(`EXISTS (
          SELECT 1 FROM userdocument ud
          JOIN users u ON u.id = ud.userId
          WHERE ud.documentId = document.id AND (
            CONCAT(u.first_name, ' ', u.middle_name, ' ', u.last_name) LIKE '%${search}%'
            OR u.emp_id LIKE '%${search}%'
            OR u.email LIKE '%${search}%'
          )
        )`),
      ];
    }

    const result = await db.DocumentUpload.findAndCountAll({
      offset,
      limit,
      distinct: true,
      order: [[sortColumn === "id" ? "id" : "title", sortOrder]],
      where: whereClause,
      attributes: ["id", "title", "filePath", "createdAt"],
      include: [
        {
          model: db.users,
          as: "users",
          through: { attributes: [] },
          required: false,
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "emp_id",
            "email",
          ],
        },
      ],
    });

    const totalPages = Math.ceil(result.count / limit);

    res.json({
      data: result.rows || [],
      count: result.count,
      totalPages,
      currentPage: page,
    });
  } catch (error) {
    console.error("Error fetching documents:", error);
    res.status(500).json({ message: "Error fetching documents", error });
  }
};

const ViewdocumentTableById = async (req, res) => {
  const { id } = req.params;

  try {
    const document = await db.DocumentUpload.findOne({
      where: { id },
      attributes: ["filePath", "title"],
    });

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    res.json({ data: document });
  } catch (error) {
    console.error("Error fetching document:", error);
    res.status(500).json({ message: "Error fetching document", error });
  }
};

const handleDeleteDocuemnt = async (req, res) => {
  const { id } = req.params;
  const { logid, logip } = req.query;

  try {
    const document = await db.DocumentUpload.findOne({ where: { id } });

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }
    const filePath = document.filePath;
    const fs = require("fs");
    fs.unlinkSync(filePath);

    await db.DocumentUpload.destroy({ where: { id } });
    logs(logid, logip, "/Delete Document", "Success", document);
    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    console.error("Error deleting document:", error);
    logs(logid, logip, "/Delete Document", "Failed", document);
    res.status(500).json({ message: "Error deleting document", error });
  }
};

const handleDownloadDocument = async (req, res) => {
  const { id } = req.params;
  const { logid, logip } = req.query;
  try {
    const document = await db.DocumentUpload.findOne({
      where: { id },
      attributes: ["filePath", "title"],
    });

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    const filePath = document.filePath;
    logs(logid, logip, "/Download Document", "Success", document);
    res.download(filePath, document.title);
  } catch (error) {
    console.error("Error downloading document:", error);
    logs(logid, logip, "/Download Document", "Failed", document);
    res.status(500).json({ message: "Error downloading document", error });
  }
};

const GetEditData = async (req, res) => {
  const { id } = req.params;

  try {
    const document = await db.DocumentUpload.findOne({
      where: { id },
      attributes: ["id", "title", "filePath"],
      include: [
        {
          model: db.users,
          as: "users",
          through: { attributes: [] },
          required: false,
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "emp_id",
            "email",
          ],
        },
      ],
    });

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    res.json({ data: document });
  } catch (error) {
    console.error("Error fetching document:", error);
    res.status(500).json({ message: "Error fetching document", error });
  }
};

const handleDeleteuser = async (req, res) => {
  const { userId, documentId } = req.params;
  const { logid, logip } = req.query;
  if (!userId || !documentId) {
    return res
      .status(400)
      .json({ message: "User ID and Document ID are required" });
  }
  try {
    // Check if the user-document link exists
    const userDocumentLink = await db.userDocument.findOne({
      where: {
        userId,
        documentId,
      },
    });

    if (!userDocumentLink) {
      return res.status(404).json({ message: "User-Document link not found" });
    }

    // Delete the user-document link
    await db.userDocument.destroy({
      where: {
        userId,
        documentId,
      },
    });
    logs(
      logid,
      logip,
      "/Delete Document assign user",
      "Success",
      userDocumentLink
    );
    res.json({ message: "User removed from document successfully" });
  } catch (error) {
    console.error("Error removing user from document:", error);
    logs(logid, logip, "/Delete Document assign user", "Failed", error);
    res
      .status(500)
      .json({ message: "Error removing user from document", error });
  }
};

const handleaddUser = async (req, res) => {
  const { documentId } = req.params;
  const { userIds } = req.body;
  const { logid, logip } = req.query;

  if (!Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ message: "No user IDs provided" });
  }

  try {
    let finalUserIds = [];

    if (userIds.length === 1 && userIds[0] === "all") {
      const allUsers = await db.users.findAll({ attributes: ["id"] });
      finalUserIds = allUsers.map((user) => user.id);
    } else {
      finalUserIds = userIds;
    }

    // Fetch existing user-document links
    const existingLinks = await db.userDocument.findAll({
      where: {
        userId: finalUserIds,
        documentId,
      },
      attributes: ["userId"],
    });

    const existingUserIds = existingLinks.map((link) => link.userId);

    // Filter out users already linked
    const newUserIds = finalUserIds.filter(
      (userId) => !existingUserIds.includes(userId)
    );

    if (newUserIds.length === 0) {
      return res.status(400).json({
        message: "Selected Employees are already assigned to this document.",
      });
    }

    // Bulk insert the new user-document links
    const linksToCreate = newUserIds.map((userId) => ({
      userId,
      documentId,
    }));

    await db.userDocument.bulkCreate(linksToCreate);
    logs(logid, logip, "/Add Document assign user", "Success", newUserIds);
    res.status(200).json({
      message: `Employee added successfully`,
      assignedUserIds: newUserIds,
      skippedUserIds: existingUserIds,
    });
  } catch (error) {
    console.error("Error adding users to document:", error);
    logs(logid, logip, "/Add Document assign user", "Failed", error);
    res.status(500).json({ message: "Internal server error", error });
  }
};

const editDocument = async (req, res) => {
  const { id } = req.params;
  const { title } = req.body;
  const newFile = req.file;
  const { logid, logip } = req.query;
  try {
    const document = await db.DocumentUpload.findOne({ where: { id } });

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    const oldFilePath = document.filePath;

    if (title) {
      document.title = title;
    }

    if (newFile) {
      document.filePath = path.join("uploadDocument", newFile.filename);
    }

    await document.save();

    if (newFile && oldFilePath) {
      const fullOldPath = path.join(__dirname, "..", oldFilePath);
      if (fs.existsSync(fullOldPath)) {
        fs.unlinkSync(fullOldPath);
      }
    }
    logs(logid, logip, "/EditDocument", "Success", document);
    res.json({ message: "Document updated successfully", data: document });
  } catch (error) {
    console.error("Error updating document:", error);
    logs(logid, logip, "/EditDocument", "failed", error);
    res.status(500).json({ message: "Error updating document", error });
  }
};

module.exports = {
  AllUserSend,
  AddDocument,
  GetDocumentsByUserId,
  ShowAllDocument,
  ViewdocumentTableById,
  handleDeleteDocuemnt,
  handleDownloadDocument,
  GetEditData,
  handleDeleteuser,
  handleaddUser,
  editDocument,
};
