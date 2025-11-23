"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCurrentAccount, useSuiClient } from "@mysten/dapp-kit";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { AddDeviceDialog } from "@/components/add-device-dialog";
import { MOCK_MARKETPLACE_DEVICES, timeAgo, generateMockReadings } from "@/lib/mock-data";
import { getUserDeviceAddresses } from "@/helpers/sui/get-user-devices";
import { getDeviceMetadata } from "@/helpers/sui/get-device-metadata";
import { Activity, Eye, Settings } from "lucide-react";
import type { Device } from "@/types";

export default function DashboardPage() {
  const currentAccount = useCurrentAccount();
  const suiClient = useSuiClient();
  const [userDevices, setUserDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch user's devices from the blockchain
  useEffect(() => {
    async function fetchUserDevices() {
      if (!currentAccount) {
        setUserDevices([]);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const deviceAddresses = await getUserDeviceAddresses(
          suiClient,
          currentAccount.address
        );

        // Fetch metadata for each device
        const devicesWithMetadata = await Promise.all(
          deviceAddresses.map(async (address) => {
            try {
              const metadata = await getDeviceMetadata(suiClient, address);

              return {
                id: address,
                name: metadata?.name || `Device ${address.slice(0, 6)}...${address.slice(-4)}`,
                description: "IoT Device",
                type: "medical" as const,
                sensors: metadata?.sensors || [],
                status: "active" as const,
                owner: metadata?.owner || currentAccount.address,
                lastReading: metadata?.lastBatchTimestamp || 0,
                accessCount: 0,
                merkleRoot: `0x${Math.random().toString(16).slice(2, 18)}...`,
                createdAt: Date.now() - Math.random() * 86400000 * 7,
              };
            } catch (error) {
              console.error(`Error fetching metadata for device ${address}:`, error);
              // Return device with minimal data if metadata fetch fails
              return {
                id: address,
                name: `Device ${address.slice(0, 6)}...${address.slice(-4)}`,
                description: "IoT Device",
                type: "medical" as const,
                sensors: [],
                status: "active" as const,
                owner: currentAccount.address,
                lastReading: 0,
                accessCount: 0,
                merkleRoot: `0x${Math.random().toString(16).slice(2, 18)}...`,
                createdAt: Date.now() - Math.random() * 86400000 * 7,
              };
            }
          })
        );

        setUserDevices(devicesWithMetadata);
      } catch (error) {
        console.error("Error fetching user devices:", error);
        setUserDevices([]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchUserDevices();
  }, [currentAccount, suiClient]);

  const myDevices = userDevices.slice(0, 3);

  // Mock: Get consumer's accessible devices
  const accessibleDevices = MOCK_MARKETPLACE_DEVICES.filter(d => d.hasAccess);

  return (
    <div className="container py-8 px-6 md:px-8">
      <div className="flex flex-col gap-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your IoT devices or browse the marketplace
          </p>
        </div>

        {/* Role-based Tabs */}
        <Tabs defaultValue="provider" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="provider">IoT Provider</TabsTrigger>
            <TabsTrigger value="consumer">Data Consumer</TabsTrigger>
          </TabsList>

          {/* IoT Provider View */}
          <TabsContent value="provider" className="space-y-6 mt-6">
            {/* Quick Actions */}
            <div className="flex gap-4">
              <AddDeviceDialog />
              <Link href="/devices">
                <Button variant="outline">View All Devices</Button>
              </Link>
            </div>

            {/* My Devices Grid */}
            <div>
              <h2 className="text-2xl font-semibold mb-4">My Devices</h2>
              {isLoading ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <p className="text-muted-foreground">Loading your devices...</p>
                  </CardContent>
                </Card>
              ) : myDevices.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {myDevices.map((device) => {
                    const readings = generateMockReadings(device.sensors);
                    return (
                      <Card key={device.id} className="hover:shadow-lg transition-shadow">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <CardTitle className="text-lg">{device.name}</CardTitle>
                              <CardDescription className="mt-1 text-xs truncate">
                                {device.id}
                              </CardDescription>
                              <CardDescription className="mt-1">
                                {device.sensors.length} sensors
                              </CardDescription>
                            </div>
                            <Badge variant={device.status === "active" ? "default" : "secondary"}>
                              {device.status}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {/* Sensors */}
                            {device.sensors.length > 0 && (
                              <div className="space-y-2">
                                <p className="text-sm font-medium">Sensors</p>
                                <div className="flex flex-wrap gap-2">
                                  {device.sensors.map((sensor) => (
                                    <Badge key={sensor} variant="outline" className="text-xs">
                                      {sensor}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Stats */}
                            <div className="flex items-center justify-between text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Activity className="h-4 w-4" />
                                <span>{device.lastReading && device.lastReading > 0 ? timeAgo(device.lastReading) : "Never"}</span>
                              </div>
                              <span>{device.accessCount} users</span>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2">
                              <Link href={`/devices/${device.id}`} className="flex-1">
                                <Button variant="outline" size="sm" className="w-full">
                                  <Eye className="mr-2 h-4 w-4" />
                                  View
                                </Button>
                              </Link>
                              <Link href={`/devices/${device.id}/permissions`}>
                                <Button variant="outline" size="sm">
                                  <Settings className="h-4 w-4" />
                                </Button>
                              </Link>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <p className="text-muted-foreground mb-4">No devices yet</p>
                    <AddDeviceDialog />
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Accessible Devices (granted access, not owned) */}
            <div>
              <h2 className="text-2xl font-semibold mb-4">Accessible Devices</h2>
              <p className="text-muted-foreground mb-4 text-sm">
                Devices you have been granted access to decrypt data from
              </p>
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground mb-2">
                    No accessible devices yet
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Device owners can grant you access to their IoT data
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div>
              <h2 className="text-2xl font-semibold mb-4">Recent Activity</h2>
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {myDevices.slice(0, 5).map((device) => (
                      <div
                        key={device.id}
                        className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                      >
                        <div>
                          <p className="font-medium">{device.name}</p>
                          <p className="text-sm text-muted-foreground">
                            Last reading: {device.lastReading && device.lastReading > 0 ? timeAgo(device.lastReading) : "Never"}
                          </p>
                        </div>
                        <Badge variant="outline">{device.sensors.length} sensors</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Data Consumer View */}
          <TabsContent value="consumer" className="space-y-6 mt-6">
            {/* Quick Actions */}
            <div className="flex gap-4">
              <Link href="/marketplace">
                <Button>Browse Marketplace</Button>
              </Link>
            </div>

            {/* My Subscriptions */}
            <div>
              <h2 className="text-2xl font-semibold mb-4">My Subscriptions</h2>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {accessibleDevices.map((device) => {
                  const readings = generateMockReadings(device.sensors);
                  return (
                    <Card key={device.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-lg">{device.name}</CardTitle>
                            <CardDescription className="mt-1">
                              {device.sensors.length} sensors
                            </CardDescription>
                          </div>
                          <Badge variant="default">Active</Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {/* Latest Preview */}
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Latest Data</p>
                            <div className="grid grid-cols-2 gap-2">
                              {device.sensors.slice(0, 2).map((sensor) => (
                                <div
                                  key={sensor}
                                  className="rounded-md bg-muted p-2 text-xs"
                                >
                                  <div className="font-medium capitalize">
                                    {sensor.replace(/_/g, " ")}
                                  </div>
                                  <div className="text-muted-foreground">
                                    {readings[sensor]?.value.toFixed(1)} {readings[sensor]?.unit}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Price Info */}
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Price</span>
                            <span className="font-medium">{device.price} SUI/day</span>
                          </div>

                          {/* Actions */}
                          <Link href={`/marketplace/${device.id}`} className="block">
                            <Button variant="outline" size="sm" className="w-full">
                              <Eye className="mr-2 h-4 w-4" />
                              View Data
                            </Button>
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {accessibleDevices.length === 0 && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <p className="text-muted-foreground mb-4">No active subscriptions</p>
                    <Link href="/marketplace">
                      <Button>Browse Marketplace</Button>
                    </Link>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Available Devices Preview */}
            <div>
              <h2 className="text-2xl font-semibold mb-4">Available in Marketplace</h2>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {MOCK_MARKETPLACE_DEVICES.filter(d => !d.hasAccess).slice(0, 3).map((device) => (
                  <Card key={device.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <CardTitle className="text-lg">{device.name}</CardTitle>
                      <CardDescription>{device.sensors.length} sensors available</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex flex-wrap gap-1">
                          {device.sensors.map((sensor) => (
                            <Badge key={sensor} variant="outline" className="text-xs">
                              {sensor.replace(/_/g, " ")}
                            </Badge>
                          ))}
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{device.price} SUI/day</span>
                          <Link href={`/marketplace/${device.id}`}>
                            <Button size="sm">View Details</Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
