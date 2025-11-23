"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useCurrentAccount, useSuiClient, useSignPersonalMessage } from "@mysten/dapp-kit";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AccessManagementDialog } from "@/components/access-management-dialog";
import { BatchDataDisplay } from "@/components/batch-data-display";
import { getDeviceMetadata, type DeviceMetadata } from "@/helpers/sui/get-device-metadata";
import { getDeviceBatchesMetadata, getBatchData, getDeviceHistoryState } from "@/helpers/sui/get-device-batches";
import { decryptBatch, type BatchPayload } from "@/helpers/sui/decrypt-batch";
import { verifyDeviceHistory, type VerificationResult } from "@/helpers/merkle/verify-device-history";
import { ArrowLeft, Activity, Database, Lock, LockOpen, Loader2, ShieldCheck, Shield } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

// Get the latest sensor value from the latest batch
function getLatestSensorValue(batches: BatchPayload[], sensorName: string): number | undefined {
  if (batches.length === 0) return undefined;

  // Get the last batch (batches are sorted chronologically)
  const latestBatch = batches[batches.length - 1];

  if (!latestBatch.readings || latestBatch.readings.length === 0) return undefined;

  // Get the last reading from the latest batch
  const latestReading = latestBatch.readings[latestBatch.readings.length - 1];

  const sensorValue = latestReading[sensorName];
  return typeof sensorValue === 'number' ? parseFloat(sensorValue.toFixed(2)) : undefined;
}

// Process decrypted batches into sensor time-series data
function processSensorData(batches: BatchPayload[], sensorName: string) {
  const data: { time: string; value: number; timestamp: number }[] = [];

  // Extract all readings for this sensor from all batches
  batches.forEach((batch) => {
    batch.readings.forEach((reading) => {
      const sensorValue = reading[sensorName];
      if (typeof sensorValue === 'number') {
        data.push({
          time: new Date(reading.timestamp).toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          value: parseFloat(sensorValue.toFixed(2)),
          timestamp: reading.timestamp,
        });
      }
    });
  });

  // Sort by timestamp
  data.sort((a, b) => a.timestamp - b.timestamp);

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
  const { mutateAsync: signPersonalMessage } = useSignPersonalMessage();
  const [metadata, setMetadata] = useState<DeviceMetadata | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDecrypted, setIsDecrypted] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptedBatches, setDecryptedBatches] = useState<BatchPayload[]>([]);
  const [decryptError, setDecryptError] = useState<string | null>(null);
  const [lastUpdateTimestamp, setLastUpdateTimestamp] = useState<number>(0);
  const [isVerified, setIsVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [currentMerkleRoot, setCurrentMerkleRoot] = useState<string>('');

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

  const handleDecryptAllData = async () => {
    if (!currentAccount) {
      setDecryptError("Please connect your wallet to decrypt data");
      return;
    }

    if (!metadata?.deviceHistoryId) {
      setDecryptError("No batch history available");
      return;
    }

    try {
      setIsDecrypting(true);
      setDecryptError(null);

      // Fetch DeviceHistory state to get the real last_update_timestamp and merkle root
      const historyState = await getDeviceHistoryState(suiClient, metadata.deviceHistoryId);
      if (historyState) {
        setLastUpdateTimestamp(historyState.lastUpdateTimestamp);
        setCurrentMerkleRoot(historyState.merkleRoot);
      }

      // Fetch all batch metadata
      const batchesMetadata = await getDeviceBatchesMetadata(suiClient, metadata.deviceHistoryId);

      if (batchesMetadata.length === 0) {
        setDecryptError("No batches found");
        return;
      }

      // Decrypt all batches
      const decryptedData: BatchPayload[] = [];
      for (const batchMeta of batchesMetadata) {
        const batchData = await getBatchData(suiClient, metadata.deviceHistoryId, batchMeta.timestamp);
        if (batchData) {
          const payload = await decryptBatch(
            suiClient,
            batchData.encryptedData,
            batchMeta.timestamp,
            deviceId,
            currentAccount.address,
            signPersonalMessage
          );
          decryptedData.push(payload);
        }
      }

      setDecryptedBatches(decryptedData);
      setIsDecrypted(true);
    } catch (error: any) {
      console.error("Decryption error:", error);
      setDecryptError(error.message || "Failed to decrypt data");
    } finally {
      setIsDecrypting(false);
    }
  };

  const handleVerifyHistory = async () => {
    if (!isDecrypted || decryptedBatches.length === 0) {
      return;
    }

    if (!currentMerkleRoot) {
      setDecryptError("No Merkle root available for verification");
      return;
    }

    try {
      setIsVerifying(true);
      setVerificationResult(null);

      const result = await verifyDeviceHistory(
        decryptedBatches,
        currentMerkleRoot
      );

      setVerificationResult(result);
      setIsVerified(result.isValid);
    } catch (error: any) {
      console.error("Verification error:", error);
      setVerificationResult({
        isValid: false,
        computedRoot: '',
        onChainRoot: currentMerkleRoot,
        batchCount: decryptedBatches.length,
        error: error.message || "Verification failed",
      });
    } finally {
      setIsVerifying(false);
    }
  };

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
            {metadata.deviceHistoryId && (
              <>
                <Button
                  onClick={handleDecryptAllData}
                  disabled={isDecrypting || !currentAccount || isDecrypted}
                  variant={isDecrypted ? "default" : "outline"}
                  size="lg"
                >
                  {isDecrypting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Decrypting...
                    </>
                  ) : isDecrypted ? (
                    <>
                      <LockOpen className="h-4 w-4 mr-2" />
                      Data Unlocked
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4 mr-2" />
                      Decrypt Data
                    </>
                  )}
                </Button>

                {isDecrypted && (
                  <Button
                    onClick={handleVerifyHistory}
                    disabled={isVerifying || isVerified}
                    variant={isVerified ? "default" : "outline"}
                    size="lg"
                    className={isVerified ? "bg-green-600 hover:bg-green-700" : ""}
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Verifying...
                      </>
                    ) : isVerified ? (
                      <>
                        <ShieldCheck className="h-4 w-4 mr-2" />
                        Verified
                      </>
                    ) : (
                      <>
                        <Shield className="h-4 w-4 mr-2" />
                        Verify History
                      </>
                    )}
                  </Button>
                )}
              </>
            )}
            <Badge variant="default">Active</Badge>
            <AccessManagementDialog
              deviceId={deviceId}
              deviceName={metadata.name}
              allowedUsers={metadata.allowedUsers}
            />
          </div>
        </div>

        {/* Decrypt Error */}
        {decryptError && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <p className="text-destructive">{decryptError}</p>
            </CardContent>
          </Card>
        )}

        {/* Verification Results */}
        {verificationResult && (
          <Card className={verificationResult.isValid ? "border-green-600" : "border-destructive"}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {verificationResult.isValid ? (
                  <>
                    <ShieldCheck className="h-5 w-5 text-green-600" />
                    Verification Successful
                  </>
                ) : (
                  <>
                    <Shield className="h-5 w-5 text-destructive" />
                    Verification Failed
                  </>
                )}
              </CardTitle>
              <CardDescription>
                {verificationResult.isValid
                  ? "All data matches the blockchain - history is intact and unmodified"
                  : "Computed Merkle root does not match blockchain - data may be tampered"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Batches Verified</p>
                  <p className="text-sm mt-1">{verificationResult.batchCount} batches</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">On-Chain Root (DeviceHistory)</p>
                  <p className="text-xs font-mono mt-1 break-all">{verificationResult.onChainRoot}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Computed Root (Local)</p>
                  <p className="text-xs font-mono mt-1 break-all">{verificationResult.computedRoot}</p>
                </div>
                {verificationResult.error && (
                  <div className="mt-3 p-3 bg-destructive/10 rounded-md">
                    <p className="text-sm text-destructive">{verificationResult.error}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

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
                <p className="text-sm mt-1">
                  {metadata.batchCount ? metadata.batchCount * 6 : 0} readings
                  {metadata.batchCount ? ` (6 × ${metadata.batchCount} batches)` : ''}
                </p>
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
          <Tabs defaultValue="batch-history" className="w-full">
            <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${metadata.sensors.length + 1}, minmax(0, 1fr))` }}>
              <TabsTrigger value="batch-history">
                <Database className="h-4 w-4 mr-1" />
                Batch History
              </TabsTrigger>
              {metadata.sensors.map((sensor) => {
                const info = getSensorInfo(sensor);
                return (
                  <TabsTrigger
                    key={sensor}
                    value={sensor}
                    disabled={!isDecrypted}
                    className={!isDecrypted ? "opacity-50 cursor-not-allowed" : ""}
                  >
                    {!isDecrypted && <Lock className="h-3 w-3 mr-1" />}
                    {info.label}
                  </TabsTrigger>
                );
              })}
            </TabsList>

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
                      This device hasn&apos;t submitted any data batches yet.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Sensor Tabs */}
            {metadata.sensors.map((sensor) => {
              const info = getSensorInfo(sensor);
              const data = isDecrypted ? processSensorData(decryptedBatches, sensor) : [];
              const latestValue = isDecrypted ? getLatestSensorValue(decryptedBatches, sensor) : undefined;

              return (
                <TabsContent key={sensor} value={sensor} className="space-y-4">
                  {isDecrypted ? (
                    <>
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
                            {latestValue !== undefined ? `${latestValue} ${info.unit}` : 'No data'}
                          </div>
                          <p className="text-sm text-muted-foreground mt-2">
                            Last updated: {lastUpdateTimestamp && lastUpdateTimestamp > 0 ? new Date(lastUpdateTimestamp).toLocaleString() : 'Never'}
                          </p>
                        </CardContent>
                      </Card>

                      {/* Time Series Chart */}
                      <Card>
                        <CardHeader>
                          <CardTitle>{info.label} Over Time</CardTitle>
                          <CardDescription>Historical sensor data from decrypted batches</CardDescription>
                        </CardHeader>
                        <CardContent>
                          {data.length > 0 ? (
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
                          ) : (
                            <div className="flex items-center justify-center h-[400px]">
                              <p className="text-muted-foreground">No data available for this sensor</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </>
                  ) : (
                    <Card>
                      <CardContent className="flex flex-col items-center justify-center py-12">
                        <Lock className="h-16 w-16 text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">Sensor data is encrypted</p>
                        <p className="text-sm text-muted-foreground mt-2">
                          Click &quot;Decrypt Data&quot; to unlock sensor charts
                        </p>
                      </CardContent>
                    </Card>
                  )}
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
