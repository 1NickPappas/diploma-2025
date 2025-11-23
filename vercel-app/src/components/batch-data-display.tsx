"use client";

import { useState, useEffect } from "react";
import { useSuiClient, useCurrentAccount, useSignPersonalMessage } from "@mysten/dapp-kit";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDeviceBatchesMetadata, BatchMetadata, getBatchData } from "@/helpers/sui/get-device-batches";
import { decryptBatch, type BatchPayload } from "@/helpers/sui/decrypt-batch";
import { Clock, Database, Lock, LockOpen, Loader2 } from "lucide-react";

interface BatchDataDisplayProps {
  deviceHistoryId: string;
  deviceName: string;
  deviceAddress: string;
}

export function BatchDataDisplay({ deviceHistoryId, deviceName, deviceAddress }: BatchDataDisplayProps) {
  const client = useSuiClient();
  const currentAccount = useCurrentAccount();
  const { mutateAsync: signPersonalMessage } = useSignPersonalMessage();
  const [batches, setBatches] = useState<BatchMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchBatches() {
      try {
        setLoading(true);
        setError(null);
        const batchesData = await getDeviceBatchesMetadata(client, deviceHistoryId);
        setBatches(batchesData);
      } catch (err) {
        console.error("Error fetching batches:", err);
        setError("Failed to load batch data");
      } finally {
        setLoading(false);
      }
    }

    fetchBatches();
  }, [client, deviceHistoryId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (batches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Database className="h-16 w-16 text-muted-foreground" />
        <div className="text-center">
          <h3 className="text-lg font-semibold">No Data Batches Yet</h3>
          <p className="text-sm text-muted-foreground mt-2">
            This device hasn&apos;t submitted any data batches yet.
          </p>
          <p className="text-sm text-muted-foreground">
            Once the device starts collecting data, batches will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle>Batch History Summary</CardTitle>
          <CardDescription>
            Total batches for {deviceName}: {batches.length}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Batches</span>
              <span className="text-2xl font-bold">{batches.length}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">First Batch</span>
              <span className="text-sm font-medium">
                {new Date(batches[0].timestamp).toLocaleDateString()}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Latest Batch</span>
              <span className="text-sm font-medium">
                {new Date(batches[batches.length - 1].timestamp).toLocaleDateString()}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Batch Timeline */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Batch Timeline</h3>
        {batches.slice().reverse().map((batch, index) => (
          <BatchCard
            key={batch.timestamp}
            batch={batch}
            batchNumber={batches.length - index}
            deviceHistoryId={deviceHistoryId}
            deviceAddress={deviceAddress}
            client={client}
            currentAccount={currentAccount}
            signPersonalMessage={signPersonalMessage}
          />
        ))}
      </div>
    </div>
  );
}

interface BatchCardProps {
  batch: BatchMetadata;
  batchNumber: number;
  deviceHistoryId: string;
  deviceAddress: string;
  client: any;
  currentAccount: any;
  signPersonalMessage: any;
}

function BatchCard({
  batch,
  batchNumber,
  deviceHistoryId,
  deviceAddress,
  client,
  currentAccount,
  signPersonalMessage
}: BatchCardProps) {
  const date = new Date(batch.timestamp);
  const [isDecrypted, setIsDecrypted] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptedData, setDecryptedData] = useState<BatchPayload | null>(null);
  const [decryptError, setDecryptError] = useState<string | null>(null);

  const handleDecrypt = async () => {
    if (!currentAccount) {
      setDecryptError("Please connect your wallet");
      return;
    }

    try {
      setIsDecrypting(true);
      setDecryptError(null);

      // Fetch encrypted data
      const batchData = await getBatchData(client, deviceHistoryId, batch.timestamp);
      if (!batchData) {
        throw new Error("Failed to fetch batch data");
      }

      // Decrypt with SEAL
      const payload = await decryptBatch(
        client,
        batchData.encryptedData,
        batch.timestamp,
        deviceAddress,
        currentAccount.address,
        signPersonalMessage
      );

      setDecryptedData(payload);
      setIsDecrypted(true);
    } catch (error: any) {
      console.error("Decryption error:", error);
      setDecryptError(error.message || "Failed to decrypt batch");
    } finally {
      setIsDecrypting(false);
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="pt-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2">
                <Badge variant="outline">Batch #{batchNumber}</Badge>
                <Badge variant={isDecrypted ? "default" : "secondary"}>
                  {isDecrypted ? (
                    <>
                      <LockOpen className="h-3 w-3 mr-1" />
                      Decrypted
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3 mr-1" />
                      Encrypted
                    </>
                  )}
                </Badge>
              </div>

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  <span>{date.toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Database className="h-4 w-4" />
                  <span>{(batch.encryptedSize / 1024).toFixed(2)} KB</span>
                </div>
              </div>

              <div className="text-xs text-muted-foreground">
                Timestamp: {batch.timestamp}
              </div>
            </div>

            <div className="ml-4">
              {!isDecrypted ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDecrypt}
                  disabled={isDecrypting || !currentAccount}
                >
                  {isDecrypting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      Decrypting...
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4 mr-1" />
                      Decrypt
                    </>
                  )}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDecrypted(false)}
                >
                  <Lock className="h-4 w-4 mr-1" />
                  Hide
                </Button>
              )}
            </div>
          </div>

          {/* Decrypt Error */}
          {decryptError && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
              {decryptError}
            </div>
          )}

          {/* Decrypted Data */}
          {isDecrypted && decryptedData && (
            <div className="border-t pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold">Sensor Readings ({decryptedData.reading_count})</h4>
                <Badge variant="outline">{decryptedData.readings.length} readings</Badge>
              </div>

              <div className="space-y-2">
                {decryptedData.readings.map((reading, idx) => (
                  <Card key={idx} className="bg-muted/50">
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="secondary">Reading #{reading.reading_index + 1}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(reading.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                        {Object.entries(reading).map(([key, value]) => {
                          if (key === "timestamp" || key === "reading_index") return null;
                          return (
                            <div key={key} className="flex flex-col">
                              <span className="text-muted-foreground text-xs">{key}</span>
                              <span className="font-medium">{typeof value === 'number' ? value.toFixed(2) : value}</span>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
