"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const classController_1 = require("../controllers/classController");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
const classController = new classController_1.ClassController();
router.get('/:bookingId/join', auth_1.authMiddleware, (req, res) => classController.joinClass(req, res));
exports.default = router;
