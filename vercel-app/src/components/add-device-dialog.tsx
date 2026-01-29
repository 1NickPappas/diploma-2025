"use client";

import { useState } from "react";
import { useSignAndExecuteTransaction, useCurrentAccount } from "@mysten/dapp-kit";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, X } from "lucide-react";
import { createAddDeviceTransaction } from "@/helpers/sui/add-new-device";

// Available sensor types
const AVAILABLE_SENSORS = ["temp", "oxyg", "co2", "humidity"];

interface AddDeviceDialogProps {
  trigger?: React.ReactNode;
}

export function AddDeviceDialog({ trigger }: AddDeviceDialogProps) {
  const [open, setOpen] = useState(false);
  const [deviceAddress, setDeviceAddress] = useState(
    process.env.NEXT_PUBLIC_IOT_DEVICE_ADDRESS || ""
  );
  const [deviceName, setDeviceName] = useState("");
  const [selectedSensors, setSelectedSensors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentAccount = useCurrentAccount();
  const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();

  const toggleSensor = (sensor: string) => {
    setSelectedSensors((prev) =>
      prev.includes(sensor)
        ? prev.filter((s) => s !== sensor)
        : [...prev, sensor]
    );
  };

  const removeSensor = (sensor: string) => {
    setSelectedSensors((prev) => prev.filter((s) => s !== sensor));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentAccount) {
      alert("Please connect your wallet first");
      return;
    }

    setIsSubmitting(true);

    try {
      // Validate that at least one sensor is selected
      if (selectedSensors.length === 0) {
        alert("Please select at least one sensor");
        setIsSubmitting(false);
        return;
      }

      // Create the transaction
      const tx = createAddDeviceTransaction(
        deviceAddress,
        deviceName,
        selectedSensors
      );

      // Sign and execute the transaction
      signAndExecuteTransaction(
        {
          transaction: tx,
        },
        {
          onSuccess: (result) => {
            console.log("Transaction successful:", result);
            alert(`Device added successfully! Transaction: ${result.digest}`);

            // Reset form and close dialog
            setDeviceAddress(process.env.NEXT_PUBLIC_IOT_DEVICE_ADDRESS || "");
            setDeviceName("");
            setSelectedSensors([]);
            setOpen(false);
          },
          onError: (error) => {
            console.error("Transaction failed:", error);
            alert(`Transaction failed: ${error.message}`);
          },
        }
      );
    } catch (error) {
      console.error("Error creating transaction:", error);
      alert(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Device
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Device</DialogTitle>
          <DialogDescription>
            Enter the device address and name to register a new IoT device.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="device-address">Device Address</Label>
              <Input
                id="device-address"
                placeholder="0x..."
                value={deviceAddress}
                onChange={(e) => setDeviceAddress(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="device-name">Device Name</Label>
              <Input
                id="device-name"
                placeholder="e.g., Patient Monitor - Room 205"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label>Sensors</Label>
              <div className="space-y-3">
                {/* Selected Sensors */}
                {selectedSensors.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedSensors.map((sensor) => (
                      <Badge key={sensor} variant="default" className="gap-1">
                        {sensor}
                        <X
                          className="h-3 w-3 cursor-pointer"
                          onClick={() => removeSensor(sensor)}
                        />
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Available Sensors to Add */}
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_SENSORS.filter((s) => !selectedSensors.includes(s)).map((sensor) => (
                    <Button
                      key={sensor}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => toggleSensor(sensor)}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      {sensor}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Adding..." : "Submit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
