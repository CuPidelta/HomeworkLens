export const maxFileSize = 20 * 1024 * 1024

async function request(path, options) {
  let response
  let data

  try {
    response = await fetch(`/api${path}`, options)
    data = await response.json()
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }

  if (!response.ok) {
    const error = new Error(data.error ?? 'Something went wrong.')
    error.status = response.status
    throw error
  }

  return data
}

// Calls the backend and returns its JSON, or throws an Error worth showing.
export function api(path, body, method = 'POST') {
  if (!body) {
    return request(path)
  }

  return request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function remove(path) {
  return request(path, { method: 'DELETE' })
}

export function uploadFile(file, path = '/uploads') {
  return request(`${path}?name=${encodeURIComponent(file.name)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: file,
  })
}
