const API_BASE = '/api';

export async function fetchSavedTrips() {
  try {
    const res = await fetch(`${API_BASE}/trips`);
    if (!res.ok) throw new Error('Failed to fetch saved trips');
    return await res.json();
  } catch {
    return [];
  }
}

export async function deleteSavedTrip(tripId) {
  try {
    const res = await fetch(`${API_BASE}/trips/${tripId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete trip');
    return await res.json();
  } catch (err) {
    console.warn('Delete trip error:', err);
    return null;
  }
}

export async function createBooking(payload) {
  const res = await fetch(`${API_BASE}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to create booking');
  return await res.json();
}

export async function fetchReviews() {
  const res = await fetch(`${API_BASE}/reviews`);
  if (!res.ok) throw new Error('Failed to fetch reviews');
  return await res.json();
}

export async function createReview(payload) {
  const res = await fetch(`${API_BASE}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to submit review');
  return await res.json();
}

export async function sendAIChat(message, history = [], selectedCountryId = null) {
  const res = await fetch(`${API_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      history,
      selected_country_id: selectedCountryId
    })
  });
  if (!res.ok) throw new Error('Failed to connect to AI Travel Assistant');
  return await res.json();
}

export async function fetchDatabaseInspector(table = 'all') {
  const res = await fetch(`${API_BASE}/admin/database-inspector?table=${table}&limit=50`);
  if (!res.ok) throw new Error('Failed to fetch database inspector');
  return await res.json();
}
