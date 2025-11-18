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
import { Plus } from "lucide-react";
import { createAddDeviceTransaction } from "@/helpers/sui/add-new-device";

interface AddDeviceDialogProps {
  trigger?: React.ReactNode;
}

export function AddDeviceDialog({ trigger }: AddDeviceDialogProps) {
  const [open, setOpen] = useState(false);
  const [deviceAddress, setDeviceAddress] = useState("");
  const [deviceName, setDeviceName] = useState("");
  const [sensors, setSensors] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentAccount = useCurrentAccount();
  const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentAccount) {
      alert("Please connect your wallet first");
      return;
    }

    setIsSubmitting(true);

    try {
      // Parse sensors from comma-separated string
      const sensorList = sensors
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      // Create the transaction
      const tx = createAddDeviceTransaction(
        deviceAddress,
        deviceName,
        sensorList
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
            setDeviceAddress("");
            setDeviceName("");
            setSensors("");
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
              <Label htmlFor="sensors">Sensors (comma-separated)</Label>
              <Input
                id="sensors"
                placeholder="e.g., heart_rate, temperature, oxygen_saturation"
                value={sensors}
                onChange={(e) => setSensors(e.target.value)}
                required
              />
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
