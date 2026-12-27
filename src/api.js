async function req(method, url, body) {
  const opts = { method, credentials: 'same-origin', headers: {} }
  if (body instanceof FormData) opts.body = body
  else if (body) {
    opts.headers['Content-Type'] = 'application/json'
    opts.body = JSON.stringify(body)
  }
  const res = await fetch(url, opts)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'Erreur'), { status: res.status })
  return data
}

export const api = {
  me: () => req('GET', '/api/me'),
  login: (password) => req('POST', '/api/login', { password }),
  logout: () => req('POST', '/api/logout'),
  photos: () => req('GET', '/api/photos'),
  upload: (files) => {
    const fd = new FormData()
    for (const f of files) fd.append('photos', f)
    return req('POST', '/api/photos', fd)
  },
  rename: (id, title) => req('PATCH', `/api/photos/${id}`, { title }),
  setText: (id, text) => req('PATCH', `/api/photos/${id}`, { text }),
  setType: (id, type) => req('PATCH', `/api/photos/${id}`, { type }),
  setDate: (id, date) => req('PATCH', `/api/photos/${id}`, { date }),
  remove: (id) => req('DELETE', `/api/photos/${id}`),
  share: (id) => req('POST', `/api/photos/${id}/share`),
  unshare: (id) => req('DELETE', `/api/photos/${id}/share`),
  publicPhotos: () => req('GET', '/api/public'),
  privateShared: (token) => req('GET', `/api/pb/${token}`),
  shared: (token) => req('GET', `/api/s/${token}`),
  // Only ever called once the visitor has accepted; consent is also re-checked server-side.
  trackPhoto: (photoToken) => req('POST', '/api/track', { photoToken, consent: true }),
  trackPhotoWithGeo: (data) => req('POST', '/api/track', data),
  getFingerprintNames: () => req('GET', '/api/fingerprint-names'),
  saveFingerprintNames: (names) => req('PUT', '/api/fingerprint-names', { names }),
  locationPrompts: () => req('GET', '/api/location-prompts'),
  saveLocationPrompts: (prompts) => req('PUT', '/api/location-prompts', { prompts }),
  privateLinks: () => req('GET', '/api/private-links'),
  createPrivateLink: (id) => req('POST', `/api/private-links/${id}`),
  revokePrivateLink: (id) => req('DELETE', `/api/private-links/${id}`),
  visitors: () => req('GET', '/api/visitors'),
  hiddenIps: () => req('GET', '/api/hidden-ips'),
  saveHiddenIps: (ips) => req('PUT', '/api/hidden-ips', { ips }),
  theme: () => req('GET', '/api/theme'),
  saveLogo: (file) => {
    const fd = new FormData()
    fd.append('logo', file)
    return req('PUT', '/api/logo', fd)
  },
  removeLogo: () => req('DELETE', '/api/logo'),
  saveTheme: (theme) => req('PUT', '/api/theme', theme),
}

export const privateUrl = (token) => `${location.origin}/pb/${token}`
export const shareUrl = (token) => `${location.origin}/p/${token}`
