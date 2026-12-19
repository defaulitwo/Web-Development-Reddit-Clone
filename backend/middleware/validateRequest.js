// reuseable middleware that validates requests using zod schemas
// schema parameter takes a zod schema

import { sendResponse } from "../utils/apiResponse.js";

export function validateRequest(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});

    if (!result.success) {
      return sendResponse(res, 400, null, null, result.error.issues);
    }

    req[source] = result.data;
    return next();
  };
}