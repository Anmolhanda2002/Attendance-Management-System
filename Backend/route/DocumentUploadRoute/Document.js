const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const {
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
} = require("../../Controller/DocumentUpload/DocuemntUpload");
const { get } = require("http");

const uploadDir = "uploadDocument/";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}


var maxSize = 20 * 1000 * 1000;
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
  onFileUploadStart: function (file, req, res) {
    if (req.files.file.length > maxSize) {
      return false;
    }
  },
});

const uploadDocument = multer({ storage }).single("file");

router.get("/UpploadDocumentuser", AllUserSend);
router.post("/UploadDocument", uploadDocument, AddDocument);
router.get("/employeedocuments/:userId", GetDocumentsByUserId);
router.get("/documenttable", ShowAllDocument);
router.get("/documenttablefileview/:id", ViewdocumentTableById);
router.delete("/documenttablefileview/:id", handleDeleteDocuemnt);
router.get("/download/:id", handleDownloadDocument);
router.get("/editdocument/:id", GetEditData);
router.delete("/deleteuserfromdocument/:documentId/:userId", handleDeleteuser);
router.post("/adduser/:documentId", handleaddUser);
router.put("/editdocument/:id", uploadDocument, editDocument);
module.exports = router;
