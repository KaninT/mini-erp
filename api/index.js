import { handleAppRequest } from '../server/index.js'

export default async function handler(request, response) {
  await handleAppRequest(request, response)
}
