const router = require("express").Router();
const controller = require("../controllers/inventoryController");
router.get("/", controller.getAll);
router.patch("/:productId/adjust", controller.adjust);
module.exports = router;
