const Sequelize = require("sequelize");
const db = require("../Connection.js");
const { Op, fn, col } = require("sequelize");
const path = require("path");

const GetInventoryData = async (req, res) => {
  try {
    const {
      search = "",
      category = "",
      start_date,
      end_date,
      order = "desc",
      page = 1,
      limit = 10,
    } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    if (isNaN(pageNum) || isNaN(limitNum)) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    const offset = (pageNum - 1) * limitNum;
    const whereClause = {};

    // Search filters
    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
        { brand_name: { [Op.like]: `%${search}%` } },
      ];
    }

    // Date filters
    if (start_date && end_date) {
      whereClause.purchase_date = {
        [Op.between]: [start_date, end_date],
      };
    }

    // Category filter
    if (category) {
      const categoryExists = await db.Inventory_category.findOne({
        where: { id: category },
        attributes: ["id"],
      });

      if (!categoryExists) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      whereClause["$Category.id$"] = category;
    }

    // Fetch inventory with category
    const { rows: inventory, count: totalCount } =
      await db.Inventory.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: db.Inventory_category,
            as: "Category",
            attributes: ["category_name"],
            required: true,
          },
        ],
        attributes: [
          "id",
          "name",
          "description",
          "quantity",
          "product_image",
          "purchase_date",
          "expiry_date",
          "brand_name",
          "asign_item",
        ],
        limit: limitNum,
        offset,
        order: [["id", order]],
      });

    const allAssignments = await db.AssignInventory.findAll();
    const allUsers = await db.users.findAll({
      attributes: ["id", "emp_id", "first_name", "middle_name", "last_name"],
    });

    // console.log("allAssignments", allAssignments);
    const formattedInventory = await Promise.all(
      inventory.map(async (item) => {
        var assignedTo = [];

        for (const assignment of allAssignments) {
          try {
            // const ids = JSON.parse(assignment.assign_inventory); local
            // const ids = assignment.assign_inventory;
            let ids = assignment.assign_inventory;

            if (typeof ids === "string") {
              try {
                ids = JSON.parse(ids);
              } catch (e) {
                console.error("Failed to parse assign_inventory", e);
                ids = [];
              }
            }
            if (Array.isArray(ids) && ids.includes(item.id)) {
              const matchedUser = allUsers.find(
                (u) => u.emp_id === assignment.emp_id
              );
              if (matchedUser) {
                assignedTo.push({
                  id: matchedUser.id,
                  emp_id: matchedUser.emp_id,
                  full_name: `${matchedUser.first_name} ${
                    matchedUser.middle_name || ""
                  } ${matchedUser.last_name || ""}`.trim(),
                });
              }
              // console.log(matchedUser);
            }
          } catch (err) {
            console.warn("Invalid JSON in assign_inventory:", err.message);
          }
        }

        try {
          await db.Inventory.update(
            { asign_item: assignedTo.length },
            { where: { id: item.id } }
          );
        } catch (updateError) {
          console.warn(
            `Failed to update asign_item for inventory ID ${item.id}:`,
            updateError.message
          );
        }

        return {
          id: item.id,
          name: item.name,
          description: item.description,
          quantity: item.quantity,
          product_image: item.product_image,
          brand_name: item.brand_name,
          purchase_date: item.purchase_date,
          expiry_date: item.expiry_date,
          category: item.Category.category_name,
          asign_item: assignedTo.length,
          assigned_users: assignedTo,
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: formattedInventory,
      current_page: pageNum,
      total_items: totalCount,
      total_pages: Math.ceil(totalCount / limitNum),
    });
  } catch (error) {
    console.error("Error fetching inventory:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching inventory data",
    });
  }
};

const GetInventoryCategoryData = async (req, res) => {
  try {
    const { search, page = 1, limit = 10, setOrder = "desc" } = req.query;

    let whereClause = {};
    const offset = (page - 1) * limit;

    if (search) {
      whereClause[Op.or] = [
        { id: { [Op.like]: `%${search}%` } },
        { category_name: { [Op.like]: `%${search}%` } },
      ];
    }

    const categories = await db.Inventory_category.findAll({
      where: whereClause,
      attributes: [
        "id",
        "category_name",
        [fn("COUNT", col("Inventories.id")), "inventory_count"],
      ],
      include: [
        {
          model: db.Inventory,
          as: "Inventories",
          attributes: [],
        },
      ],
      group: ["Inventory_category.id"],
      order: [["id", setOrder]],
      limit: parseInt(limit),
      offset,
      subQuery: false,
    });

    const totalCount = await db.Inventory_category.count({
      where: whereClause,
    });

    const categoryArray = categories.map((item) => ({
      id: item.id,
      category_name: item.category_name,
      inventory_count: parseInt(item.getDataValue("inventory_count")),
    }));

    return res.status(200).json({
      data: categoryArray,
      pagination: {
        totalItems: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        currentPage: parseInt(page),
        pageSize: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching inventory categories:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching inventory category data",
    });
  }
};

const InsertDataInventory = async (req, res) => {
  const {
    category,
    name,
    description,
    quantity,
    purchase_date,
    expiry_date,
    brand_name,
  } = req.body;

  const logid = req.body.logid;
  const logip = req.body.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // Process images
    const product_images = req.files.map((file) => {
      const relativePath = path
        .relative(path.join(__dirname, "../"), file.path)
        .replace(/\\/g, "/");
      return { image: relativePath };
    });

    const imageRecords = await db.Inventory_image.bulkCreate(product_images);
    const imageIds = imageRecords.map((record) => record.id);

    // Ensure purchase_date and expiry_date are handled correctly
    const normalizedPurchaseDate =
      purchase_date && purchase_date.trim() !== "" ? purchase_date : null;
    const normalizedExpiryDate =
      expiry_date && expiry_date.trim() !== "" ? expiry_date : null;

    // Prepare inventory data
    const inventoryData = {
      category,
      name,
      description,
      quantity,
      purchase_date: normalizedPurchaseDate,
      expiry_date: normalizedExpiryDate,
      product_image: JSON.stringify(imageIds),
      brand_name,
    };

    // Create the inventory item
    const inventoryItem = await db.Inventory.create(inventoryData);

    // Log success (if logid and logip are provided)
    if (logid && logip) {
      await db.logs.create({
        user_id: logid,
        api: "Add Inventory",
        message: "Success",
        data: JSON.stringify(inventoryItem),
        ip: logip,
        date: dateString,
        time: timeString,
      });
    }

    res.status(201).json({
      message: "Inventory created successfully",
      data: inventoryItem,
    });
  } catch (error) {
    console.error("Error creating inventory:", error.message);

    // Log failure if logid and logip are provided
    if (logid && logip) {
      await db.logs.create({
        user_id: logid,
        api: "Add Inventory",
        message: "Failed",
        data: JSON.stringify({ error: error.message }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
    }

    res.status(500).json({
      error: "Failed to create inventory",
      details: error.message,
    });
  }
};

//Get Category Data
const GetCategoryDataSelect = async (req, res) => {
  try {
    const categories = await db.Inventory_category.findAll({
      attributes: ["id", "category_name"],
    });

    const categoryArray = categories.map((item) => ({
      id: item.id,
      category_name: item.category_name,
    }));

    return res.status(200).json({
      success: true,
      data: categoryArray,
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching categories.",
    });
  }
};

//Add Category Data
const InsertCategory = async (req, res) => {
  const { category_name, logid, logip } = req.body;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    if (!category_name) {
      // Log missing category name
      await db.logs.create({
        user_id: logid,
        api: "Insert Category",
        message: "Failed",
        data: JSON.stringify({ error: "Category name is required" }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    const existingCategory = await db.Inventory_category.findOne({
      where: { category_name: category_name },
    });

    if (existingCategory) {
      // Log duplicate category attempt
      await db.logs.create({
        user_id: logid,
        api: "Insert Category",
        message: "Failed",
        data: JSON.stringify({ error: "Category already exists" }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.status(400).json({
        success: false,
        message: "Category already exists",
      });
    }

    const newCategory = await db.Inventory_category.create({
      category_name: category_name,
    });

    // Log successful category creation
    await db.logs.create({
      user_id: logid,
      api: "Insert Category",
      message: "Success",
      data: JSON.stringify({
        id: newCategory.id,
        category_name: newCategory.category_name,
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: {
        id: newCategory.id,
        category_name: newCategory.category_name,
      },
    });
  } catch (error) {
    console.error("Error inserting category:", error);

    // Log error
    await db.logs.create({
      user_id: logid,
      api: "Insert Category",
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(500).json({
      success: false,
      message: "An error occurred while inserting the category",
    });
  }
};

//Get User Data For Inventory Api
const GetUserDataForInventory = async (req, res) => {
  try {
    const users = await db.users.findAll({
      attributes: ["first_name", "middle_name", "last_name", "emp_id", "id"],
      raw: true, // gets plain objects instead of Sequelize instances
    });

    // Remove middle_name if it's null
    const response = users.map((user) => {
      const { middle_name, ...rest } = user;
      return middle_name === null ? rest : { ...rest, middle_name };
    });

    res.status(200).json({
      data: response,
    });
  } catch (error) {
    console.error("Error fetching user data:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch user data.",
      error: error.message,
    });
  }
};

//Get User Data By Id For Inventory Api
const GetUserDataById = async (req, res) => {
  const { id } = req.params;

  try {
    if (!id) {
      return res.status(400).send({
        message: "User not found. Please provide a valid ID.",
      });
    }

    const response = await db.users.findByPk(id, {
      attributes: ["first_name", "last_name", "image", "emp_id", "id","gender"],
    });

    if (!response) {
      return res.status(404).send({
        message: "User not found with the given ID.",
      });
    }

    return res.status(200).send(response);
  } catch (error) {
    console.error("Error fetching user data by ID:", error);
    return res.status(500).send({
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

// Get the Inventory Data by the category id
const GetCategoryDatabyId = async (req, res) => {
  const { categoryid } = req.params;

  try {
    const inventories = await db.Inventory.findAll({
      where: { category: categoryid },
      include: [
        {
          model: db.Inventory_category,
          as: "Category",
          attributes: ["category_name"],
        },
      ],
      attributes: [
        "id",
        "name",
        "description",
        "product_image",
        "quantity",
        "asign_item",
      ],
    });

    if (!inventories || inventories.length === 0) {
      return res.send([]);
    }

    const validInventories = inventories.filter(
      (inventory) => inventory.quantity > inventory.asign_item
    );

    if (validInventories.length === 0) {
      return res.send([]);
    }

    const processedInventories = await Promise.all(
      validInventories.map(async (inventory) => {
        let imageIds = [];

        try {
          if (Array.isArray(inventory.product_image)) {
            imageIds = inventory.product_image;
          } else {
            let parsed = inventory.product_image;
            let parseCount = 0;
            while (typeof parsed === "string" && parseCount < 3) {
              parsed = JSON.parse(parsed);
              parseCount++;
            }

            if (Array.isArray(parsed)) {
              imageIds = parsed
                .map((id) => parseInt(id))
                .filter((id) => !isNaN(id));
            } else if (!isNaN(parsed)) {
              imageIds = [parseInt(parsed)];
            }
          }
        } catch (e) {
          console.warn(
            `Invalid product_image for inventory ID ${inventory.id}:`,
            e.message
          );
        }

        const images = imageIds.length
          ? await db.Inventory_image.findAll({
              where: { id: imageIds },
              attributes: ["id", "image"],
            })
          : [];

        const productImages = images.map((img) => ({
          id: img.id,
          image: img.image.replace(/\\/g, "/"),
        }));

        return {
          id: inventory.id,
          name: inventory.name,
          description: inventory.description,
          category: inventory.Category.category_name,
          productImages, // ✅ Same format as EditInventory
        };
      })
    );

    res.send(processedInventories);
  } catch (error) {
    console.error("Error fetching category data:", error);
    res.status(500).send({
      message: "Internal server error while fetching category data.",
    });
  }
};

//Insert Assign item to the User
// const InsertAssignInventory = async (req, res) => {
//   const { empid, dataid } = req.body;
//   console.log(empid, dataid);

//   try {
//     // Check if the employee already has an assigned inventory record
//     const isExist = await db.AssignInventory.findOne({
//       where: { emp_id: empid }
//     });

//     if (isExist) {
//       // Ensure assign_inventory is an array (flatten if it's a nested array)
//       let inventoryItems = isExist.assign_inventory;

//       // If it's not an array, try to parse it (for case where it's stored as a JSON string)
//       if (!Array.isArray(inventoryItems)) {
//         inventoryItems = JSON.parse(inventoryItems || '[]');
//       }

//       // Flatten the nested arrays if necessary
//       inventoryItems = inventoryItems.flat();

//       // Check if the dataid is already in the inventory array
//       if (inventoryItems.includes(dataid)) {
//         // If the dataid is already assigned to the employee, send a warning message
//         return res.status(400).json({
//           message: `Inventory item ${dataid} is already assigned to this employee.`
//         });
//       }

//       // If the dataid is not assigned, push the new dataid into the array
//       inventoryItems.push(dataid);

//       // Update the AssignInventory table with the new dataid added to the array
//       await isExist.update({
//         assign_inventory: inventoryItems // Store as an array
//       });

//       return res.status(200).json({
//         message: `Inventory item ${dataid} successfully assigned to employee.`
//       });
//     } else {
//       // If no record exists for this employee, create a new record
//       const response = await db.AssignInventory.create({
//         emp_id: empid,
//         assign_inventory:dataid // Initialize with the first item
//       });

//       return res.status(201).json({
//         message: `Inventory item ${dataid} successfully assigned to employee.`,
//         data: response
//       });
//     }
//   } catch (error) {
//     // Handle errors
//     console.error(error);
//     return res.status(500).json({
//       message: 'Something went wrong.',
//       error: error.message
//     });
//   }
// };

const InsertAssignInventory = async (req, res) => {
  const { empid, dataid } = req.body;
  const { logid, logip } = req.body;

  if (!empid) {
    return res.status(400).json({
      message: ` Please Select Employee `,
    });
  }

  if (!dataid.length > 0) {
    return res.status(400).json({
      message: ` Please Select category item`,
    });
  }

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];
  try {
    const isExist = await db.AssignInventory.findOne({
      where: { emp_id: empid },
    });

    if (isExist) {
      let inventoryItems = isExist.assign_inventory;

      if (!Array.isArray(inventoryItems)) {
        inventoryItems = JSON.parse(inventoryItems || "[]");
      }

      inventoryItems = inventoryItems.flat();

      const existingDataIds = dataid.filter((item) =>
        inventoryItems.includes(item)
      );

      if (existingDataIds.length > 0) {
        return res.status(400).json({
          message: `The following inventory items are already assigned to this employee`,
        });
      }

      for (const id of dataid) {
        const inventoryItem = await db.Inventory.findOne({ where: { id } });

        if (!inventoryItem) {
          return res.status(404).json({
            message: `Inventory item with ID ${id} not found.`,
          });
        }

        await db.Inventory.increment("asign_item", { where: { id } });
      }

      inventoryItems = [...inventoryItems, ...dataid];

      await isExist.update({
        assign_inventory: inventoryItems,
      });
      await db.logs.create({
        user_id: logid,
        api: "Assign Inventory to user ",
        message: `Success  assigned inventory${empid}.`,
        data: JSON.stringify(inventoryItems),
        ip: logip,
        date: dateString,
        time: timeString,
      });
      return res.status(200).json({
        message: `Inventory items successfully assigned to employee.`,
        data: inventoryItems,
      });
    } else {
      for (const id of dataid) {
        const inventoryItem = await db.Inventory.findOne({ where: { id } });

        if (!inventoryItem) {
          return res.status(404).json({
            message: `Inventory item with ID ${id} not found.`,
          });
        }

        await db.Inventory.increment("asign_item", { where: { id } });
      }

      const response = await db.AssignInventory.create({
        emp_id: empid,
        assign_inventory: dataid,
      });

      return res.status(201).json({
        message: `Inventory items successfully assigned to employee.`,
        data: response,
      });
    }
  } catch (error) {
    // Handle errors
    console.error(error);
    return res.status(500).json({
      message: "Something went wrong.",
      error: error.message,
    });
  }
};

const GetAssignInventoryDataUser = async (req, res) => {
  const empid = req.params.userid;

  try {
    const assignInventoryRecord = await db.AssignInventory.findOne({
      where: { emp_id: empid },
      attributes: ["assign_inventory"],
    });

    if (!assignInventoryRecord || !assignInventoryRecord.assign_inventory) {
      return res.status(200).json({
        success: true,
        message: `No assigned inventory found for employee ID: ${empid}`,
        data: [],
      });
    }

    let inventoryIds = [];
    try {
      let parsed = assignInventoryRecord.assign_inventory;
      let count = 0;
      while (typeof parsed === "string" && count < 2) {
        parsed = JSON.parse(parsed);
        count++;
      }

      if (Array.isArray(parsed)) {
        inventoryIds = parsed
          .map((id) => parseInt(id))
          .filter((id) => !isNaN(id));
      }

      if (inventoryIds.length === 0) {
        return res.status(200).json({
          success: true,
          message: `No valid assigned inventory found for employee ID: ${empid}`,
          data: [],
        });
      }
    } catch (err) {
      console.error("Error parsing inventory IDs:", err);
      return res.status(500).json({
        success: false,
        message: "Invalid inventory data format.",
        error: err.message,
      });
    }

    const inventoryData = await db.Inventory.findAll({
      where: { id: { [Op.in]: inventoryIds } },
      include: [
        {
          model: db.Inventory_category,
          as: "Category",
          attributes: ["id", "category_name"],
        },
      ],
    });

    const imageIdSet = new Set();
    inventoryData.forEach((item) => {
      try {
        let parsed = item.product_image;
        let count = 0;
        while (typeof parsed === "string" && count < 2) {
          parsed = JSON.parse(parsed);
          count++;
        }

        if (Array.isArray(parsed)) {
          parsed.forEach((id) => imageIdSet.add(parseInt(id)));
        }
      } catch (err) {
        console.warn(
          `Invalid image ID format for inventory id ${item.id}:`,
          err.message
        );
      }
    });

    // Fetch images
    const imageRecords = await db.Inventory_image.findAll({
      where: {
        id: { [Op.in]: Array.from(imageIdSet).filter((id) => !isNaN(id)) },
      },
      attributes: ["id", "image"],
    });

    const imageMap = {};
    imageRecords.forEach((img) => {
      imageMap[img.id] = img.image;
    });

    // Attach productImages to inventory
    const finalData = inventoryData.map((item) => {
      let imageList = [];
      try {
        let parsed = item.product_image;
        let count = 0;
        while (typeof parsed === "string" && count < 2) {
          parsed = JSON.parse(parsed);
          count++;
        }

        if (Array.isArray(parsed)) {
          imageList = parsed
            .map((id) => parseInt(id))
            .filter((id) => !isNaN(id) && imageMap[id])
            .map((id) => ({ id, image: imageMap[id] }));
        }
      } catch {}

      return {
        ...item.toJSON(),
        productImages: imageList,
      };
    });

    return res.status(200).json({
      success: true,
      message: `Inventory data for employee ID: ${empid}`,
      data: finalData,
    });
  } catch (error) {
    console.error("Error Fetching Inventory Data:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching inventory data.",
      error: error.message,
    });
  }
};

const DeleteAssignInvtory = async (req, res) => {
  const { empid, id } = req.params;
  const logid = req.query.logid;
  const logip = req.query.logip;

  // console.log(empid, id);

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // Find the employee's assigned inventory record
    const assignInventoryRecord = await db.AssignInventory.findOne({
      where: { emp_id: empid },
    });

    if (!assignInventoryRecord) {
      await db.logs.create({
        user_id: logid,
        api: "Delete Assign Inventory",
        message: "Failed - Employee not found.",
        data: JSON.stringify({ empid, id }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    let inventory = assignInventoryRecord.assign_inventory;

    if (typeof inventory === "string") {
      try {
        inventory = JSON.parse(inventory);
      } catch (error) {
        inventory = inventory.split(",").map((item) => item.trim());
      }
    }

    if (!Array.isArray(inventory)) {
      await db.logs.create({
        user_id: logid,
        api: "Delete Assign Inventory",
        message: "Failed - assign_inventory is not an array.",
        data: JSON.stringify({ empid, id }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
      return res.status(400).json({
        success: false,
        message: "The assign_inventory field is not in a valid format.",
      });
    }
    const idToDelete = id.toString();
    const updatedInventory = inventory.filter(
      (itemId) => itemId.toString() !== idToDelete
    );

    if (updatedInventory.length === inventory.length) {
      await db.logs.create({
        user_id: logid,
        api: "Delete Assign Inventory",
        message: `Failed - Item ID ${id} not found in assigned inventory.`,
        data: JSON.stringify({ empid, id }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
      return res.status(404).json({
        success: false,
        message: "Item ID not found in assigned inventory.",
      });
    }

    // Check if the inventory becomes empty
    if (updatedInventory.length === 0) {
      await db.AssignInventory.destroy({ where: { emp_id: empid } });

      await db.logs.create({
        user_id: logid,
        api: "Delete Assign Inventory",
        message: `Success - Employee ${empid} record deleted (empty inventory).`,
        data: JSON.stringify({ empid, id }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      // return res.status(200).json({
      //   success: true,
      //   message: `Employee ${empid} record deleted as inventory became empty.`,
      // });
    }

    // Update the assigned inventory record
    assignInventoryRecord.assign_inventory = updatedInventory;
    await assignInventoryRecord.save();

    // Decrease the assigned item count in the inventory table
    const inventoryItem = await db.Inventory.findOne({
      where: { id: idToDelete },
    });

    if (!inventoryItem) {
      await db.logs.create({
        user_id: logid,
        api: "Delete Assign Inventory",
        message: `Failed - Inventory item with ID ${id} not found.`,
        data: JSON.stringify({ empid, id }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
      // return res.status(404).json({
      //   success: false,
      //   message: "Inventory item not found.",
      // });
    }

    inventoryItem.asign_item = Math.max(0, inventoryItem.asign_item - 1);
    await inventoryItem.save();

    // Log success
    await db.logs.create({
      user_id: logid,
      api: "Delete Assign Inventory",
      message: "Success - Item removed from assigned inventory.",
      data: JSON.stringify({ empid, id }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(200).json({
      success: true,
      message:
        "Item removed successfully from assigned inventory, and inventory count updated.",
    });
  } catch (error) {
    console.error("Error in deleting assigned inventory:", error);

    // Log the error
    await db.logs.create({
      user_id: logid,
      api: "Delete Assign Inventory",
      message: `Error - ${error.message}`,
      data: JSON.stringify({ empid, id }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

const EditCategory = async (req, res) => {
  const { id } = req.params; // Get category ID from URL parameters
  const { category_name } = req.body; // Get updated category name from request body
  const logid = req.body.logid; // Get user ID from request body
  const logip = req.body.logip; // Get IP address from request body

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // Find the category by ID
    const category = await db.Inventory_category.findOne({ where: { id } });

    if (!category) {
      // Log category not found
      await db.logs.create({
        user_id: logid,
        api: "Edit Category",
        message: "Failed - Category not found.",
        data: JSON.stringify({ id, category_name }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    // Check if the new category name already exists (excluding the current category)
    const existingCategory = await db.Inventory_category.findOne({
      where: { category_name, id: { [Op.ne]: id } }, // Exclude current category by ID
    });

    if (existingCategory) {
      // Log duplicate category name
      await db.logs.create({
        user_id: logid,
        api: "Edit Category",
        message: "Failed - Category name already exists.",
        data: JSON.stringify({ id, category_name }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.status(400).json({
        success: false,
        message:
          "Category name already exists. Please choose a different name.",
      });
    }

    // Update the category name
    category.category_name = category_name;

    // Save the updated category
    await category.save();

    // Log success
    await db.logs.create({
      user_id: logid,
      api: "Edit Category",
      message: "Success - Category updated.",
      data: JSON.stringify({ id, category_name }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    // Respond with success
    return res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      data: category, // Return updated category details
    });
  } catch (error) {
    console.error("Error editing category:", error);

    // Log server error
    await db.logs.create({
      user_id: logid,
      api: "Edit Category",
      message: `Error - ${error.message}`,
      data: JSON.stringify({ id, category_name }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    // Respond with server error
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

//Delete Category

const DeleteCategory = async (req, res) => {
  const { id } = req.params; // Get category ID from URL parameters
  const logid = req.query.logid; // Get user ID from request body
  const logip = req.query.logip; // Get IP address from request body

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // Check if the category exists
    const category = await db.Inventory_category.findOne({ where: { id } });

    if (!category) {
      // Log category not found
      await db.logs.create({
        user_id: logid,
        api: "Delete Category",
        message: "Failed - Category not found.",
        data: JSON.stringify({ id }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    // Check if the category is being used by other records
    const isReferenced = await db.Inventory.findOne({
      where: { category: id }, // Assuming `category` is the foreign key in Inventory
    });

    if (isReferenced) {
      // Log category in use
      await db.logs.create({
        user_id: logid,
        api: "Delete Category",
        message: "Failed - Category is referenced by other records.",
        data: JSON.stringify({ id }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.status(400).json({
        success: false,
        message:
          "Category cannot be deleted as it is being referenced by Inventory Items",
      });
    }

    // If not referenced, proceed with deleting the category
    await category.destroy(); // Delete the category from the database

    // Log success
    await db.logs.create({
      user_id: logid,
      api: "Delete Category",
      message: "Success - Category deleted.",
      data: JSON.stringify({ id }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting category:", error);

    // Log server error
    await db.logs.create({
      user_id: logid,
      api: "Delete Category",
      message: `Error - ${error.message}`,
      data: JSON.stringify({ id }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    // Respond with server error
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
// delete

function safeParseAssignInventory(raw) {
  let result = [];

  try {
    let parsed = raw;

    // Keep parsing if it's a JSON string
    let attempts = 0;
    while (typeof parsed === "string" && attempts < 2) {
      parsed = JSON.parse(parsed);
      attempts++;
    }

    if (Array.isArray(parsed)) {
      result = parsed.map(Number).filter((v) => !isNaN(v));
    } else if (!isNaN(parsed)) {
      result = [Number(parsed)];
    }
  } catch (err) {
    console.warn("❌ Failed to parse assign_inventory:", err.message);
  }

  return result;
}

const DeleteInventory = async (req, res) => {
  const { id } = req.params;
  const logid = req.query.logid;
  const logip = req.query.logip;

  const now = new Date();
  const dateString = now.toISOString().split("T")[0];
  const timeString = now.toTimeString().split(" ")[0];

  try {
    const inventoryItem = await db.Inventory.findOne({ where: { id } });

    if (!inventoryItem) {
      await db.logs.create({
        user_id: logid,
        api: "Delete Inventory",
        message: "Failed - Inventory item not found.",
        data: JSON.stringify({ id }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
      return res.status(404).json({
        success: false,
        message: "Inventory item not found.",
      });
    }

    // ✅ Check if assigned to any employee
    if (inventoryItem.asign_item !== 0) {
      const inventoryId = parseInt(id);

      const allAssigned = await db.AssignInventory.findAll();
      const assignedRecords = allAssigned.filter((rec) => {
        try {
          const parsed = safeParseAssignInventory(rec.assign_inventory);
          return Array.isArray(parsed) && parsed.includes(inventoryId);
        } catch {
          return false;
        }
      });

      const empIds = assignedRecords.map((r) => r.emp_id);

      const users = await db.users.findAll({
        where: { emp_id: { [Op.in]: empIds } },
        attributes: ["id", "first_name", "middle_name", "last_name", "emp_id"],
      });

      await db.logs.create({
        user_id: logid,
        api: "Delete Inventory",
        message: "Failed - Item is assigned and cannot be deleted.",
        data: JSON.stringify({ id, assigned_users: users }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.status(409).json({
        success: false,
        message: "Item is assigned and cannot be deleted.",
        assigned_users: users,
      });
    }

    // ✅ Parse image IDs safely
    let imageIdsRaw = inventoryItem.product_image;
    let imageIds = [];

    try {
      let parsed = imageIdsRaw;
      let attempts = 0;

      while (typeof parsed === "string" && attempts < 3) {
        parsed = JSON.parse(parsed);
        attempts++;
      }

      if (Array.isArray(parsed)) {
        imageIds = parsed.map((v) => parseInt(v)).filter((v) => !isNaN(v));
      } else if (!isNaN(parsed)) {
        imageIds = [parseInt(parsed)];
      }
    } catch {
      if (!isNaN(imageIdsRaw)) {
        imageIds = [parseInt(imageIdsRaw)];
      }
    }

    if (!Array.isArray(imageIds)) imageIds = [];

    // ✅ Delete images from file system and DB
    if (imageIds.length > 0) {
      const imageRecords = await db.Inventory_image.findAll({
        where: { id: { [Op.in]: imageIds } },
      });

      for (const image of imageRecords) {
        const fileName = path.basename(image.image);
        const fullPath = path.join(
          __dirname,
          "..",
          "Images",
          "Inventory_Images",
          fileName
        );

        try {
          await fs.unlink(fullPath);
          // console.log(`🗑️ Deleted file: ${fullPath}`);
        } catch (err) {
          console.warn(`❌ Failed to delete: ${fullPath}`, err.message);
        }
      }

      await db.Inventory_image.destroy({
        where: { id: { [Op.in]: imageIds } },
      });
    }

    // ✅ Delete the inventory item
    await db.Inventory.destroy({
      where: { id, asign_item: 0 },
    });

    // ✅ Log and respond success
    await db.logs.create({
      user_id: logid,
      api: "Delete Inventory",
      message: "Success - Inventory item deleted.",
      data: JSON.stringify({ id }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(200).json({
      success: true,
      message: "Inventory item and associated images deleted successfully.",
    });
  } catch (error) {
    console.error("❌ Error in DeleteInventory:", error);

    await db.logs.create({
      user_id: logid,
      api: "Delete Inventory",
      message: `Error - ${error.message}`,
      data: JSON.stringify({ id }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

//1
//Get Inventory data by the id
const GetEditInventorydata = async (req, res) => {
  const { id } = req.params;

  try {
    // Step 1: Fetch the inventory item and category
    const inventoryItem = await db.Inventory.findOne({
      where: { id },
      include: [
        {
          model: db.Inventory_category,
          as: "Category",
          attributes: ["id", "category_name"],
        },
      ],
    });

    if (!inventoryItem) {
      return res.status(404).json({
        success: false,
        message: "Inventory item not found",
      });
    }

    // Step 2: Parse image IDs
    let imageIds = [];
    try {
      let parsed = inventoryItem.product_image;
      let parseCount = 0;
      while (typeof parsed === "string" && parseCount < 3) {
        parsed = JSON.parse(parsed);
        parseCount++;
      }

      if (Array.isArray(parsed)) {
        imageIds = parsed.map((id) => parseInt(id)).filter((id) => !isNaN(id));
      } else if (!isNaN(parsed)) {
        imageIds = [parseInt(parsed)];
      }
    } catch (err) {
      console.warn(`Invalid image data for inventory ID ${id}:`, err.message);
    }

    // Step 3: Fetch product images
    let productImages = [];
    if (imageIds.length > 0) {
      const imageRecords = await db.Inventory_image.findAll({
        where: { id: { [Op.in]: imageIds } },
        attributes: ["id", "image"],
      });

      productImages = imageRecords.map((img) => ({
        id: img.id,
        image: img.image,
      }));
    }

    // Step 4: Find assigned employees
    const assignRecords = await db.AssignInventory.findAll();
    const assignedUsers = [];

    for (const assign of assignRecords) {
      try {
        if (typeof assign.assign_inventory === "string") {
          assignedInventory = JSON.parse(assign.assign_inventory);
        } else {
          assignedInventory = assign.assign_inventory;
        }

        if (
          Array.isArray(assignedInventory) &&
          assignedInventory.includes(parseInt(id))
        ) {
          const user = await db.users.findOne({
            where: { emp_id: assign.emp_id },
            attributes: [
              "id",
              "emp_id",
              "first_name",
              "middle_name",
              "last_name",
            ],
          });

          if (user) {
            assignedUsers.push({
              user_id: user.id,
              emp_id: user.emp_id,
              full_name: `${user.first_name} ${user.middle_name || ""} ${
                user.last_name || ""
              }`.trim(),
            });
          }
        }
      } catch (e) {
        console.warn("Invalid JSON in assign_inventory:", e.message);
      }
    }

    // Step 5: Return full response
    return res.status(200).json({
      success: true,
      data: {
        ...inventoryItem.toJSON(),
        productImages,
        assigned_users: assignedUsers,
      },
    });
  } catch (error) {
    console.error("Error fetching inventory:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch inventory data",
      error: error.message,
    });
  }
};

//Edit Inventory
const EditInventoryData = async (req, res) => {
  const { id } = req.params;
  const {
    name,
    description,
    category,
    purchase_date,
    expiry_date,
    brand_name,
    quantity,
  } = req.body;

  const logid = req.query.logid;
  const logip = req.query.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  const productImages = req.files
    ? req.files.map((file) =>
        file.path.replace(/^.*?Images[\\/]/, "Images/").replace(/\\/g, "/")
      )
    : [];

  try {
    const inventoryItem = await db.Inventory.findOne({ where: { id } });

    if (!inventoryItem) {
      await db.logs.create({
        user_id: logid,
        api: "Edit Inventory Data",
        message: "Failed - Inventory item not found.",
        data: JSON.stringify({ id }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.status(404).send({ message: "Inventory item not found" });
    }

    const isValidDate = (date) => {
      if (!date || date.trim() === "" || date === "0000-00-00") return false;
      return !isNaN(new Date(date).getTime());
    };

    const normalizedPurchaseDate = isValidDate(purchase_date)
      ? new Date(purchase_date).toISOString().split("T")[0]
      : null;

    const normalizedExpiryDate = isValidDate(expiry_date)
      ? new Date(expiry_date).toISOString().split("T")[0]
      : null;

    // Update base inventory fields
    await inventoryItem.update({
      name: name || inventoryItem.name,
      description: description || inventoryItem.description,
      category: category || inventoryItem.category,
      purchase_date: normalizedPurchaseDate,
      expiry_date: normalizedExpiryDate,
      brand_name: brand_name || inventoryItem.brand_name,
      quantity: quantity !== undefined ? quantity : inventoryItem.quantity,
    });

    // Handle image uploads and update Inventory.product_image field
    if (productImages.length > 0) {
      const imageData = productImages.map((path) => ({
        inventory_id: id,
        image: path,
      }));

      // Insert image paths into Inventory_image table and get inserted rows
      const insertedImages = await db.Inventory_image.bulkCreate(imageData, {
        returning: true,
      });

      // Extract the new image IDs
      const newImageIds = insertedImages.map((img) => img.id);

      // Update inventory record to store the image ID array
      await inventoryItem.update({
        product_image: newImageIds,
      });
    }

    // Log success
    await db.logs.create({
      user_id: logid,
      api: "Edit Inventory Data",
      message: "Success - Inventory item updated.",
      data: JSON.stringify({
        id,
        name,
        description,
        category,
        purchase_date: normalizedPurchaseDate,
        expiry_date: normalizedExpiryDate,
        brand_name,
        quantity,
        product_images: productImages,
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(200).send({
      message: "Inventory updated successfully",
      data: inventoryItem,
    });
  } catch (error) {
    console.error("Error updating inventory:", error);

    await db.logs.create({
      user_id: logid,
      api: "Edit Inventory Data",
      message: `Error - ${error.message}`,
      data: JSON.stringify({
        id,
        name,
        description,
        category,
        purchase_date,
        expiry_date,
        brand_name,
        quantity,
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(500).send({ message: "Failed to update inventory" });
  }
};

module.exports = {
  GetInventoryData,
  GetInventoryCategoryData,
  InsertDataInventory,
  GetCategoryDataSelect,
  InsertCategory,
  GetUserDataForInventory,
  GetUserDataById,
  GetCategoryDatabyId,
  InsertAssignInventory,
  GetAssignInventoryDataUser,
  DeleteAssignInvtory,
  EditCategory,
  DeleteCategory,
  DeleteInventory,
  GetEditInventorydata,
  EditInventoryData,
};
