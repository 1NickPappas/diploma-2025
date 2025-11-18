"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useCurrentAccount, useSuiClient } from "@mysten/dapp-kit";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AddDeviceDialog } from "@/components/add-device-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { timeAgo } from "@/lib/mock-data";
import { getUserDeviceAddresses } from "@/helpers/sui/get-user-devices";
import { getDeviceMetadata } from "@/helpers/sui/get-device-metadata";
import { MoreHorizontal, Eye, Settings, Trash2, Search } from "lucide-react";
import type { Device } from "@/types";

export default function DevicesPage() {
  const currentAccount = useCurrentAccount();
  const suiClient = useSuiClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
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
                lastReading: Date.now() - Math.random() * 3600000,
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
                lastReading: Date.now() - Math.random() * 3600000,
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

  const providerDevices = userDevices;

  // Filter devices
  const filteredDevices = providerDevices.filter((device) => {
    const matchesSearch = device.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.sensors.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "all" || device.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="container py-8 px-6 md:px-8">
      <div className="flex flex-col gap-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">My Devices</h1>
            <p className="text-muted-foreground">
              Manage your IoT devices and access permissions
            </p>
          </div>
          <AddDeviceDialog />
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filter Devices</CardTitle>
            <CardDescription>Search and filter your devices</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search devices or sensors..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={statusFilter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("all")}
                >
                  All
                </Button>
                <Button
                  variant={statusFilter === "active" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("active")}
                >
                  Active
                </Button>
                <Button
                  variant={statusFilter === "inactive" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("inactive")}
                >
                  Inactive
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Devices Table */}
        <Card>
          <CardHeader>
            <CardTitle>
              Devices ({filteredDevices.length})
            </CardTitle>
            <CardDescription>
              {filteredDevices.length === 0
                ? "No devices found"
                : "Click on a device to view details"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <p className="text-muted-foreground">Loading your devices...</p>
              </div>
            ) : filteredDevices.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Device Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Sensors</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Reading</TableHead>
                    <TableHead>Access Count</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDevices.map((device) => (
                    <TableRow key={device.id}>
                      <TableCell className="font-medium">
                        <Link
                          href={`/devices/${device.id}`}
                          className="hover:underline"
                        >
                          {device.name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {device.type.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {device.sensors.slice(0, 3).map((sensor) => (
                            <Badge key={sensor} variant="secondary" className="text-xs">
                              {sensor.replace(/_/g, " ")}
                            </Badge>
                          ))}
                          {device.sensors.length > 3 && (
                            <Badge variant="secondary" className="text-xs">
                              +{device.sensors.length - 3}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={device.status === "active" ? "default" : "secondary"}
                        >
                          {device.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {device.lastReading ? timeAgo(device.lastReading) : "N/A"}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{device.accessCount} users</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <Link href={`/devices/${device.id}`}>
                              <DropdownMenuItem>
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                            </Link>
                            <Link href={`/devices/${device.id}/permissions`}>
                              <DropdownMenuItem>
                                <Settings className="mr-2 h-4 w-4" />
                                Manage Access
                              </DropdownMenuItem>
                            </Link>
                            <DropdownMenuItem className="text-destructive">
                              <Trash2 className="mr-2 h-4 w-4" />
                              Remove Device
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-muted-foreground mb-4">
                  {searchQuery || statusFilter !== "all"
                    ? "No devices match your filters"
                    : "You haven't added any devices yet"}
                </p>
                {!searchQuery && statusFilter === "all" && (
                  <AddDeviceDialog />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
