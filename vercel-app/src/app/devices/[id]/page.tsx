"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AccessManagementDialog } from "@/components/access-management-dialog";
import { ArrowLeft, Activity } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

// Generate mock time-series data for a sensor
function generateSensorData(sensorName: string, hours: number = 24) {
  const data = [];
  const now = Date.now();
  const interval = (hours * 60 * 60 * 1000) / 50; // 50 data points

  for (let i = 0; i < 50; i++) {
    const timestamp = now - (50 - i) * interval;
    const time = new Date(timestamp).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    let value = 0;
    // Generate realistic values based on sensor type
    switch (sensorName) {
      case "temp":
        value = 20 + Math.random() * 10 + Math.sin(i / 5) * 3; // 20-30°C with variation
        break;
      case "oxyg":
        value = 92 + Math.random() * 6 + Math.sin(i / 8) * 2; // 92-98%
        break;
      case "co2":
        value = 400 + Math.random() * 200 + Math.sin(i / 6) * 50; // 400-600 ppm
        break;
      case "humidity":
        value = 40 + Math.random() * 30 + Math.sin(i / 7) * 10; // 40-70%
        break;
      default:
        value = 50 + Math.random() * 50;
    }

    data.push({
      time,
      value: parseFloat(value.toFixed(2)),
      timestamp,
    });
  }

  return data;
}

// Get sensor unit and label
function getSensorInfo(sensorName: string) {
  const info: Record<string, { label: string; unit: string; color: string }> = {
    temp: { label: "Temperature", unit: "°C", color: "#ef4444" },
    oxyg: { label: "Oxygen Saturation", unit: "%", color: "#3b82f6" },
    co2: { label: "CO2 Level", unit: "ppm", color: "#10b981" },
    humidity: { label: "Humidity", unit: "%", color: "#f59e0b" },
  };

  return info[sensorName] || { label: sensorName, unit: "", color: "#6366f1" };
}

export default function DeviceDetailPage() {
  const params = useParams();
  const deviceId = params.id as string;

  // Mock device metadata - in production this would be fetched from blockchain
  const mockMetadata = {
    name: `Device ${deviceId.slice(0, 6)}...${deviceId.slice(-4)}`,
    sensors: ["temp", "oxyg", "co2", "humidity"],
    owner: deviceId,
    lastIndex: 1250,
    allowedUsers: [
      "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
      "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
    ],
  };

  return (
    <div className="container py-8 px-6 md:px-8">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/devices">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-4xl font-bold">{mockMetadata.name}</h1>
            <p className="text-muted-foreground mt-1 text-sm">{deviceId}</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="default">Active</Badge>
            <AccessManagementDialog
              deviceId={deviceId}
              deviceName={mockMetadata.name}
              allowedUsers={mockMetadata.allowedUsers}
            />
          </div>
        </div>

        {/* Device Info Card */}
        <Card>
          <CardHeader>
            <CardTitle>Device Information</CardTitle>
            <CardDescription>Details about this IoT device</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Owner</p>
                <p className="text-sm font-mono mt-1 truncate">{mockMetadata.owner}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Readings</p>
                <p className="text-sm mt-1">{mockMetadata.lastIndex} snapshots</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Allowed Users</p>
                <p className="text-sm mt-1">{mockMetadata.allowedUsers.length} users</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Sensors</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {mockMetadata.sensors.map((sensor) => (
                    <Badge key={sensor} variant="outline" className="text-xs">
                      {sensor}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sensor Data Tabs */}
        {mockMetadata.sensors.length > 0 ? (
          <Tabs defaultValue={mockMetadata.sensors[0]} className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
              {mockMetadata.sensors.map((sensor) => {
                const info = getSensorInfo(sensor);
                return (
                  <TabsTrigger key={sensor} value={sensor}>
                    {info.label}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {mockMetadata.sensors.map((sensor) => {
              const info = getSensorInfo(sensor);
              const data = generateSensorData(sensor);
              const latestValue = data[data.length - 1]?.value;

              return (
                <TabsContent key={sensor} value={sensor} className="space-y-4">
                  {/* Current Value Card */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Activity className="h-5 w-5" style={{ color: info.color }} />
                        Current {info.label}
                      </CardTitle>
                      <CardDescription>Latest reading from this sensor</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-4xl font-bold" style={{ color: info.color }}>
                        {latestValue} {info.unit}
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">
                        Last updated: {new Date().toLocaleString()}
                      </p>
                    </CardContent>
                  </Card>

                  {/* Time Series Chart */}
                  <Card>
                    <CardHeader>
                      <CardTitle>{info.label} Over Time</CardTitle>
                      <CardDescription>24-hour time series data</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={400}>
                        <LineChart data={data}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            dataKey="time"
                            tick={{ fontSize: 12 }}
                            interval="preserveStartEnd"
                          />
                          <YAxis
                            tick={{ fontSize: 12 }}
                            label={{
                              value: `${info.label} (${info.unit})`,
                              angle: -90,
                              position: "insideLeft",
                            }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "hsl(var(--background))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "6px",
                            }}
                            labelStyle={{ color: "hsl(var(--foreground))" }}
                          />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="value"
                            stroke={info.color}
                            strokeWidth={2}
                            dot={false}
                            name={`${info.label} (${info.unit})`}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </TabsContent>
              );
            })}
          </Tabs>
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <p className="text-muted-foreground">No sensors configured for this device</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
