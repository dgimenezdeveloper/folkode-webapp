import { Router } from "express";
import * as controller from "../controllers/project.controller.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  projectIdParamSchema,
  projectsQuerySchema,
  projectCreateSchema,
  projectUpdateSchema,
} from "../validations/project.validation.js";

const router = Router();
const gestionProyectos = [authMiddleware, requireRole("ADMIN", "EDITOR")];
const soloAdmin = [authMiddleware, requireRole("ADMIN")];
const validarId = validate(projectIdParamSchema, (req) => req.params);

router.get(
  "/",
  gestionProyectos,
  validate(projectsQuerySchema, (req) => req.query),
  controller.list,
);

router.post(
  "/",
  gestionProyectos,
  validate(projectCreateSchema, (req) => req.body),
  controller.create,
);

router.get("/options", soloAdmin, controller.listOptions);

router.get("/:id", gestionProyectos, validarId, controller.getById);

router.put(
  "/:id",
  gestionProyectos,
  validarId,
  validate(projectUpdateSchema, (req) => req.body),
  controller.update,
);

router.delete("/:id", soloAdmin, validarId, controller.remove);

export default router;
