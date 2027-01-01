import { badRequest } from "../utils/errors.js";

export function validate(schemas) {
  return (req, _res, next) => {
    try {
      if (schemas.params) {
        const res = schemas.params.safeParse(req.params);
        if (!res.success) {
          return next(
            badRequest("Invalid URL parameter.", "VALIDATION_ERROR", res.error.flatten()),
          );
        }
        req.validatedParams = res.data;
      }
      if (schemas.query) {
        const res = schemas.query.safeParse(req.query);
        if (!res.success) {
          return next(
            badRequest("Invalid query parameter.", "VALIDATION_ERROR", res.error.flatten()),
          );
        }
        req.validatedQuery = res.data;
      }
      if (schemas.body) {
        const res = schemas.body.safeParse(req.body);
        if (!res.success) {
          return next(
            badRequest("Please check the highlighted fields.", "VALIDATION_ERROR", res.error.flatten()),
          );
        }
        req.validatedBody = res.data;
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
