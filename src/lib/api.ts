import { io, Socket } from 'socket.io-client';
import { Location, SafetyScore, PanicResponse } from '../types';

const API_BASE = 'http://localhost:5000/api';
let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io('http://localhost:5000');
  }
  return socket;
}

export async function getSafetyScore(
  location: Location,
  time: string = 'day'
): Promise<SafetyScore> {
  const response = await fetch(`${API_BASE}/safety-score?lat=${location.lat}&lng=${location.lng}&time=${time}`);
  if (!response.ok) throw new Error('Failed to fetch safety score');
  return response.json();
}

export async function activatePanic(
  location: Location,
  userId: string = 'demo_user'
): Promise<PanicResponse> {
  const response = await fetch(`${API_BASE}/panic`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...location, userId }),
  });

  if (!response.ok) throw new Error('Failed to activate panic mode');
  return response.json();
}

export async function getHeatmapData(location: Location): Promise<any[]> {
  const response = await fetch(`${API_BASE}/heatmap?lat=${location.lat}&lng=${location.lng}`);
  if (!response.ok) throw new Error('Failed to fetch heatmap');
  return response.json();
}

export async function submitReport(report: any): Promise<void> {
  await fetch(`${API_BASE}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report),
  });
}

export async function getRoute(
  start: [number, number],
  end: [number, number]
): Promise<{ routes: any[] }> {
  const response = await fetch(`${API_BASE}/route`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ start, end }),
  });
  if (!response.ok) throw new Error('Failed to fetch route');
  return response.json();
}

export async function getSafeHavens(
  lat: number,
  lng: number,
  radius: number = 2000
): Promise<{ safeHavens: any[]; count: number }> {
  const response = await fetch(`${API_BASE}/safe-havens?lat=${lat}&lng=${lng}&radius=${radius}`);
  if (!response.ok) throw new Error('Failed to fetch safe havens');
  return response.json();
}

export async function geocodeAddress(address: string): Promise<Location | null> {
  const encodedAddress = encodeURIComponent(address);
  const url = `https://nominatim.openstreetmap.org/search?q=${encodedAddress}&format=json&limit=1`;

  const response = await fetch(url, {
    headers: { 'User-Agent': 'SafraAI-Prototype/1.0' },
  });

  if (!response.ok) throw new Error('Geocoding failed');
  const data = await response.json();

  if (data && data.length > 0) {
    const { lat, lon } = data[0];
    return { lat: parseFloat(lat), lng: parseFloat(lon) };
  }

  return null;
}

