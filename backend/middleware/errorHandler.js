import { sendResponse } from "../utils/apiResponse.js"

// express will call this if any middleware calls next(Error)

export function errorHandler(err, req, res, next) {

  // malformed JSON
  if (err.type === 'entity.parse.failed') {
    return sendResponse(res, 400, null, 'invalid json in request body')
  }
  if (err.name === "ValidationError") {
    const firstMessage = Object.values(err.errors)[0].message;
    return sendResponse(res, 400, null, firstMessage);
  }
  if (err.name === "CastError") {
    return sendResponse(res, 400, null, "invalid id");
  }
  // log unexpected errors on the server
  console.error(err)

  return sendResponse(res, 500)
}
