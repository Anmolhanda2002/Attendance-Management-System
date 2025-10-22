const bcrypt = require("bcrypt");

exports.seed = async function (knex) {
  console.log("🚀 Starting safe seed...");

  // ✅ 1️⃣ Insert roles
  await knex("roles")
    .insert([
      { id: 1, role: "Admin" },
      { id: 2, role: "HR" },
      { id: 3, role: "Employee" },
      { id: 4, role: "TeamLeader" },
      { id: 5, role: "Manager" },
    ])
    .onConflict("id")
    .ignore();

  console.log("✅ Roles inserted if new.");

  // ✅ 2️⃣ Insert stock categories
  await knex("stock_category")
    .insert([
      {
        id: 1,
        category_name: "Kitchen",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 2,
        category_name: "Washroom",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ])
    .onConflict("id")
    .ignore();

  console.log("✅ Stock categories inserted if new.");

  // ✅ 3️⃣ Insert inventory categories
  await knex("inventory_category")
    .insert([
      { id: 1, category_name: "Laptop" },
      { id: 2, category_name: "PC" },
      { id: 3, category_name: "Keyboard" },
      { id: 4, category_name: "Mouse" },
      { id: 5, category_name: "Mobile" },
      { id: 6, category_name: "Monitor" },
      { id: 7, category_name: "Mac mini" },
      { id: 8, category_name: "CPU" },
      { id: 9, category_name: "Windows Laptop" },
      { id: 10, category_name: "Macbook" },
      { id: 11, category_name: "Apple TV" },
      { id: 12, category_name: "LEDs" },
      { id: 13, category_name: "Extensions" },
      { id: 14, category_name: "Type-C Cables" },
      { id: 15, category_name: "Connectors (VGA to C)" },
      { id: 16, category_name: "Tables (Workstation)" },
      { id: 17, category_name: "Chairs (Workstation)" },
      { id: 18, category_name: "Tables (Management)" },
      { id: 19, category_name: "Dustbins (Steel)" },
      { id: 20, category_name: "Fancy Hanging Lights" },
      { id: 21, category_name: "Cameras" },
      { id: 22, category_name: "Lockers (Desk)" },
      { id: 23, category_name: "Router" },
      { id: 24, category_name: "UPS" },
      { id: 25, category_name: "UPS Batteries" },
      { id: 26, category_name: "Numbering Wire" },
      { id: 27, category_name: "Network Wire" },
      { id: 28, category_name: "LAN Wires" },
      { id: 29, category_name: "Single LAN" },
      { id: 30, category_name: "Double LAN" },
      { id: 31, category_name: "LAN Connector Box" },
      { id: 32, category_name: "CAT C Connection Hardware" },
      { id: 33, category_name: "Printer" },
    ])
    .onConflict("id")
    .ignore();

  console.log("✅ Inventory categories inserted if new.");

  // ✅ 4️⃣ Insert admin user if not exists
  const hashedAdmin = await bcrypt.hash("admin", 10);

  await knex("users")
    .insert([
      {
        id: 1, // Optional: stable ID if you want
        email: "admin@gmail.com",
        emp_id: "admin",
        first_name: "Admin",
        last_name: "Lastname",
        street1: "123 Main St",
        street2: "Apt 4B",
        city: 3237,
        state: 32,
        country: 101,
        role: 1, // Admin
        status: "1",
        user_agent: "Mozilla/5.0",
        ip: "192.168.1.1",
        created_by: "system",
        password: hashedAdmin,
      },
    ])
    .onConflict("email") // ✔️ assumes you have UNIQUE(email)
    .ignore();

  console.log("✅ Admin user inserted if new.");

  console.log("🎉 Seed finished. Existing data is safe!");
};
