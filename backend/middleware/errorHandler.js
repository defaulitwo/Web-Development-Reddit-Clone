import { sendResponse } from "../utils/apiResponse.js"

export function errorHandler(err, req, res, next) {

  // malformed JSON
  if (err.type === 'entity.parse.failed') {
    return sendResponse(res, 400, null, 'invalid json in request body')
  }

  // log unexpected errors on the server
  console.error(err)

  return sendResponse(res, 500)
}
