// Calls the backend and returns its JSON, or throws an Error worth showing.
export async function api(path, body) {
  let response
  let data

  try {
    response = await fetch(`/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
    data = await response.json()
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }

  if (!response.ok) {
    throw new Error(data.error ?? 'Something went wrong.')
  }

  return data
}
