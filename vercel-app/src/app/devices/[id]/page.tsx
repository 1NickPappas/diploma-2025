"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useCurrentAccount, useSuiClient } from "@mysten/dapp-kit";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AccessManagementDialog } from "@/components/access-management-dialog";
import { BatchDataDisplay } from "@/components/batch-data-display";
import { getDeviceMetadata, type DeviceMetadata } from "@/helpers/sui/get-device-metadata";
import { ArrowLeft, Activity, Database } from "lucide-react";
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
  const currentAccount = useCurrentAccount();
  const suiClient = useSuiClient();
  const [metadata, setMetadata] = useState<DeviceMetadata | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchDeviceData() {
      if (!deviceId) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const deviceMetadata = await getDeviceMetadata(suiClient, deviceId);
        setMetadata(deviceMetadata);
      } catch (error) {
        console.error("Error fetching device metadata:", error);
        setMetadata(null);
      } finally {
        setIsLoading(false);
      }
    }

    fetchDeviceData();
  }, [suiClient, deviceId]);

  if (isLoading) {
    return (
      <div className="container py-8 px-6 md:px-8">
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">Loading device data...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!metadata) {
    return (
      <div className="container py-8 px-6 md:px-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground mb-4">Device not found or not registered</p>
            <Link href="/devices">
              <Button variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Devices
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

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
            <h1 className="text-4xl font-bold">{metadata.name}</h1>
            <p className="text-muted-foreground mt-1 text-sm">{deviceId}</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="default">Active</Badge>
            <AccessManagementDialog
              deviceId={deviceId}
              deviceName={metadata.name}
              allowedUsers={metadata.allowedUsers}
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
                <p className="text-sm font-mono mt-1 truncate">{metadata.owner}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Readings</p>
                <p className="text-sm mt-1">{metadata.lastIndex} snapshots</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Allowed Users</p>
                <p className="text-sm mt-1">{metadata.allowedUsers.length} users</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Sensors</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {metadata.sensors.map((sensor) => (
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
        {metadata.sensors.length > 0 ? (
          <Tabs defaultValue={metadata.sensors[0]} className="w-full">
            <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${metadata.sensors.length + 1}, minmax(0, 1fr))` }}>
              {metadata.sensors.map((sensor) => {
                const info = getSensorInfo(sensor);
                return (
                  <TabsTrigger key={sensor} value={sensor}>
                    {info.label}
                  </TabsTrigger>
                );
              })}
              <TabsTrigger value="batch-history">
                <Database className="h-4 w-4 mr-1" />
                Batch History
              </TabsTrigger>
            </TabsList>

            {metadata.sensors.map((sensor) => {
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

            {/* Batch History Tab */}
            <TabsContent value="batch-history">
              {metadata.deviceHistoryId ? (
                <BatchDataDisplay
                  deviceHistoryId={metadata.deviceHistoryId}
                  deviceName={metadata.name}
                  deviceAddress={deviceId}
                />
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Database className="h-16 w-16 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No batch history available</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      This device hasn't submitted any data batches yet.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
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
