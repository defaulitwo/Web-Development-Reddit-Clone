// IMPORTANT NOTE:
// ALWAYS PUT return BEFORE calling sendResponse()
// ex: return sendResponse(res, 200)

export function sendResponse(res, statusCode, data = null, message = null, errors = null)
{
  res.status(statusCode)
  if (message == null)
    // a message was not supplied, so reply with a generic message
    switch (statusCode) {
      case 200:
        message = 'success'
        break
      case 201:
        message = 'resource created'
        break
      case 400:
        message = 'bad request'
        break
      case 401:
        message = 'unauthorized'
        break
      case 403:
        message = 'forbidden'
        break
      case 404:
        message = 'requested resource does not exist'
        break
       case 409:
        message = 'conflict' 
        break
      case 500:
        message = 'internal server error'
        break
      default:
        message = 'undefined'
    }
  return res.status(statusCode).json(
    {
      message: message,
      ...(errors != null && errors),
      ...(data != null && data)
      }
  )
}