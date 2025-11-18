import type { Device, DeviceSnapshot, UserPermission, MarketplaceDevice, SensorReading } from "@/types";

// Mock wallet addresses
export const MOCK_ADDRESSES = {
  provider1: "0x1234...5678",
  provider2: "0x8765...4321",
  consumer1: "0xabcd...ef01",
  consumer2: "0x9876...5432",
};

// Mock devices for IoT Provider
export const MOCK_DEVICES: Device[] = [
  {
    id: "device-001",
    name: "Patient Monitor - Room 205",
    description: "Multi-sensor patient monitoring system",
    type: "medical",
    sensors: ["heart_rate", "temperature", "oxygen_saturation", "blood_pressure"],
    status: "active",
    owner: MOCK_ADDRESSES.provider1,
    lastReading: Date.now() - 30000, // 30 seconds ago
    accessCount: 3,
    merkleRoot: "0xa1b2c3d4e5f6...7890",
    sealPolicyId: "policy-001",
    createdAt: Date.now() - 86400000 * 7, // 7 days ago
  },
  {
    id: "device-002",
    name: "Industrial Sensor - Factory A1",
    description: "Pressure and temperature monitoring for manufacturing",
    type: "industrial",
    sensors: ["pressure", "temperature", "humidity"],
    status: "active",
    owner: MOCK_ADDRESSES.provider1,
    lastReading: Date.now() - 10000, // 10 seconds ago
    accessCount: 1,
    merkleRoot: "0xf1e2d3c4b5a6...9870",
    sealPolicyId: "policy-002",
    createdAt: Date.now() - 86400000 * 14, // 14 days ago
  },
  {
    id: "device-003",
    name: "Smart Home Climate Control",
    description: "Temperature and humidity monitoring",
    type: "smart_home",
    sensors: ["temperature", "humidity", "air_quality"],
    status: "active",
    owner: MOCK_ADDRESSES.provider1,
    lastReading: Date.now() - 60000, // 1 minute ago
    accessCount: 0,
    merkleRoot: "0x9876...5432",
    sealPolicyId: "policy-003",
    createdAt: Date.now() - 86400000 * 3, // 3 days ago
  },
  {
    id: "device-004",
    name: "Patient Monitor - Room 101",
    description: "Cardiac monitoring system",
    type: "medical",
    sensors: ["heart_rate", "ecg", "oxygen_saturation"],
    status: "inactive",
    owner: MOCK_ADDRESSES.provider2,
    lastReading: Date.now() - 3600000, // 1 hour ago
    accessCount: 2,
    createdAt: Date.now() - 86400000 * 30, // 30 days ago
  },
];

// Mock marketplace devices for Data Consumer
export const MOCK_MARKETPLACE_DEVICES: MarketplaceDevice[] = [
  {
    ...MOCK_DEVICES[0],
    price: 0.5,
    hasAccess: true,
  },
  {
    ...MOCK_DEVICES[1],
    price: 1.0,
    hasAccess: false,
  },
  {
    id: "device-005",
    name: "Environmental Sensor - Building B",
    description: "Air quality and climate monitoring",
    type: "industrial",
    sensors: ["temperature", "humidity", "co2", "pm2.5"],
    status: "active",
    owner: MOCK_ADDRESSES.provider2,
    lastReading: Date.now() - 120000, // 2 minutes ago
    accessCount: 5,
    merkleRoot: "0xabcd...ef01",
    sealPolicyId: "policy-005",
    createdAt: Date.now() - 86400000 * 60, // 60 days ago
    price: 0.8,
    hasAccess: false,
  },
];

// Mock sensor readings generator
export function generateMockReadings(sensors: string[]): Record<string, SensorReading> {
  const readings: Record<string, SensorReading> = {};
  const now = Date.now();

  sensors.forEach((sensor) => {
    switch (sensor) {
      case "heart_rate":
        readings[sensor] = { value: 60 + Math.random() * 40, unit: "bpm", timestamp: now };
        break;
      case "temperature":
        readings[sensor] = { value: 35 + Math.random() * 4, unit: "°C", timestamp: now };
        break;
      case "oxygen_saturation":
        readings[sensor] = { value: 95 + Math.random() * 5, unit: "%", timestamp: now };
        break;
      case "blood_pressure":
        readings[sensor] = { value: 110 + Math.random() * 20, unit: "mmHg", timestamp: now };
        break;
      case "pressure":
        readings[sensor] = { value: 100 + Math.random() * 100, unit: "PSI", timestamp: now };
        break;
      case "humidity":
        readings[sensor] = { value: 40 + Math.random() * 30, unit: "%", timestamp: now };
        break;
      case "air_quality":
        readings[sensor] = { value: Math.random() * 500, unit: "AQI", timestamp: now };
        break;
      case "co2":
        readings[sensor] = { value: 400 + Math.random() * 600, unit: "ppm", timestamp: now };
        break;
      case "pm2.5":
        readings[sensor] = { value: Math.random() * 50, unit: "μg/m³", timestamp: now };
        break;
      case "ecg":
        readings[sensor] = { value: Math.random() * 2 - 1, unit: "mV", timestamp: now };
        break;
      default:
        readings[sensor] = { value: Math.random() * 100, unit: "units", timestamp: now };
    }
  });

  return readings;
}

// Generate historical data for charts
export function generateHistoricalData(sensor: string, count: number = 20): SensorReading[] {
  const data: SensorReading[] = [];
  const now = Date.now();
  const interval = 10000; // 10 seconds

  for (let i = count - 1; i >= 0; i--) {
    const timestamp = now - i * interval;
    const readings = generateMockReadings([sensor]);
    data.push({ ...readings[sensor], timestamp });
  }

  return data;
}

// Mock user permissions
export const MOCK_PERMISSIONS: UserPermission[] = [
  {
    userId: MOCK_ADDRESSES.consumer1,
    deviceId: "device-001",
    level: "read",
    grantedAt: Date.now() - 86400000 * 2, // 2 days ago
    expiresAt: Date.now() + 86400000 * 28, // expires in 28 days
  },
  {
    userId: MOCK_ADDRESSES.consumer2,
    deviceId: "device-001",
    level: "read",
    grantedAt: Date.now() - 86400000 * 5, // 5 days ago
  },
  {
    userId: MOCK_ADDRESSES.consumer1,
    deviceId: "device-002",
    level: "read_write",
    grantedAt: Date.now() - 86400000, // 1 day ago
  },
];

// Get devices by owner
export function getDevicesByOwner(ownerAddress: string): Device[] {
  return MOCK_DEVICES.filter((device) => device.owner === ownerAddress);
}

// Get device by ID
export function getDeviceById(id: string): Device | undefined {
  return MOCK_DEVICES.find((device) => device.id === id);
}

// Get permissions for device
export function getDevicePermissions(deviceId: string): UserPermission[] {
  return MOCK_PERMISSIONS.filter((perm) => perm.deviceId === deviceId);
}

// Format address (truncate)
export function formatAddress(address: string): string {
  if (address.length <= 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

// Format time ago
export function timeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}
