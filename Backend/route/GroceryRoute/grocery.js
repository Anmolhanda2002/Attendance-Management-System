const express = require("express");
const {
  GetGroceryInventoryData,
  InsertData,
  DeleteData,
  DownloadGrocerydata,
  GetDataById,
  EditDataByid,
  GetCategoryData,
  InsertCategoryData,
  DeleteCategorydata,
  EditCategoryData,
  Categorydata,
} = require("../../Controller/GroceryController/groceryController");
const router = express.Router();
const { authentication } = require("../../middleware/auth");
const multer = require("multer");
const path = require("path");
const fs = require("fs");



const uploadDir = path.resolve(__dirname, "../../stockinventoryimages");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/jpg",
    "image/webp",
    "application/pdf"
  ];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only images and PDFs are allowed."));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter,
}).single("attachment"); 

router.get("/getgroceryinventory", authentication, GetGroceryInventoryData);
router.post(
  "/insertgrocerydata",
  authentication,
  upload,
  InsertData
);
router.delete("/deletedata/:id", authentication, DeleteData);
router.get("/downloadgrocery", authentication, DownloadGrocerydata);
router.get("/getdatabyid/:id", authentication, GetDataById);
router.put("/editgrocerydata/:id", authentication, upload,EditDataByid);

router.get("/getstockcategorydata", authentication, GetCategoryData);
router.post("/insertstockcategorydata", authentication, InsertCategoryData);
router.delete("/deletecategorydata/:id", authentication, DeleteCategorydata);
router.put("/editcategorydata/:id", authentication, EditCategoryData);
router.get("/getcategorydataforselect", authentication, Categorydata);

module.exports = router;
