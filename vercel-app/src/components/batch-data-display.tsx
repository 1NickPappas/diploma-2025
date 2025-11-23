"use client";

import { useState, useEffect } from "react";
import { useSuiClient } from "@mysten/dapp-kit";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDeviceBatchesMetadata, BatchMetadata } from "@/helpers/sui/get-device-batches";
import { Clock, Database, Lock } from "lucide-react";

interface BatchDataDisplayProps {
  deviceHistoryId: string;
  deviceName: string;
}

export function BatchDataDisplay({ deviceHistoryId, deviceName }: BatchDataDisplayProps) {
  const client = useSuiClient();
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
            This device hasn't submitted any data batches yet.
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
          />
        ))}
      </div>
    </div>
  );
}

interface BatchCardProps {
  batch: BatchMetadata;
  batchNumber: number;
}

function BatchCard({ batch, batchNumber }: BatchCardProps) {
  const date = new Date(batch.timestamp);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <Badge variant="outline">Batch #{batchNumber}</Badge>
              <Badge variant="secondary">
                <Lock className="h-3 w-3 mr-1" />
                Encrypted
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
            <Button variant="outline" size="sm" disabled>
              <Lock className="h-4 w-4 mr-1" />
              Decrypt
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
