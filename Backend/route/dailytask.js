const express = require("express");
const { authentication } = require("../middleware/auth");
const { addtask, getAllTask, edittask, deletetask, getTaskById, downloaddailytaskcsv, showTableTaskManager, showTableTaskAdmin, showTableTaskHr, edittaskAdmin, getTaskByIdAdmin, deletetaskAdmin, showTableTaskTeamLeader, taskComplete } = require("../Controller/dailyTaskController");
const uploadExpenseAttachment = require("../middleware/dailytaksmiddlware");
const route = express.Router();


route.post("/addtask",authentication,uploadExpenseAttachment,addtask);
route.get("/getalltask/:id",authentication,getAllTask);
route.delete("/deletetask/:id",authentication,deletetask);
route.delete("/deletetaskadmin/:id",authentication,deletetaskAdmin);
route.get("/edittask/:id",authentication,getTaskById);
route.get("/edittaskadmin/:id",authentication,getTaskByIdAdmin);
route.put("/updatetask/:id",authentication,uploadExpenseAttachment,edittask);
route.put("/updatetaskadmin/:id",authentication,uploadExpenseAttachment,edittaskAdmin);
route.get("/dailytasklistdonwload", authentication, downloaddailytaskcsv);
route.get("/getalltaskmanager", authentication,showTableTaskManager);
route.get("/getalltaskadmin", authentication,showTableTaskAdmin);
route.get("/getalltaskhr", authentication,showTableTaskHr);
route.get("/getalltaskteamleader/:id",authentication,showTableTaskTeamLeader)
route.put("/completetask/:id", authentication,taskComplete)


module.exports=route;