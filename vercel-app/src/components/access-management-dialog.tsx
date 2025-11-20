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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UserPlus, UserMinus, Users, Copy, Check } from "lucide-react";
import { createGrantAccessTransaction, createRevokeAccessTransaction } from "@/helpers/sui/manage-device-access";

interface AccessManagementDialogProps {
  deviceId: string;
  deviceName: string;
  allowedUsers: string[];
  trigger?: React.ReactNode;
}

export function AccessManagementDialog({
  deviceId,
  deviceName,
  allowedUsers,
  trigger,
}: AccessManagementDialogProps) {
  const [open, setOpen] = useState(false);
  const [userAddress, setUserAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  const currentAccount = useCurrentAccount();
  const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();

  const handleCopyAddress = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopiedAddress(address);
      setTimeout(() => setCopiedAddress(null), 2000);
    } catch (error) {
      console.error("Failed to copy address:", error);
    }
  };

  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentAccount) {
      alert("Please connect your wallet first");
      return;
    }

    if (!userAddress.trim()) {
      alert("Please enter a user address");
      return;
    }

    setIsSubmitting(true);

    try {
      const tx = createGrantAccessTransaction(deviceId, userAddress.trim());

      signAndExecuteTransaction(
        { transaction: tx },
        {
          onSuccess: (result) => {
            console.log("Access granted successfully:", result);
            alert(`Access granted successfully! Transaction: ${result.digest}`);
            setUserAddress("");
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

  const handleRevokeAccess = async (addressToRevoke: string) => {
    if (!currentAccount) {
      alert("Please connect your wallet first");
      return;
    }

    if (!confirm(`Are you sure you want to revoke access for ${addressToRevoke.slice(0, 6)}...${addressToRevoke.slice(-4)}?`)) {
      return;
    }

    setIsSubmitting(true);

    try {
      const tx = createRevokeAccessTransaction(deviceId, addressToRevoke);

      signAndExecuteTransaction(
        { transaction: tx },
        {
          onSuccess: (result) => {
            console.log("Access revoked successfully:", result);
            alert(`Access revoked successfully! Transaction: ${result.digest}`);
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
          <Button variant="outline">
            <Users className="mr-2 h-4 w-4" />
            Manage Access
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Manage Device Access</DialogTitle>
          <DialogDescription>
            Control who can decrypt data from {deviceName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Grant Access Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Grant Access</CardTitle>
              <CardDescription>
                Add a new user to the whitelist
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGrantAccess} className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="user-address">User Address</Label>
                  <Input
                    id="user-address"
                    placeholder="0x..."
                    value={userAddress}
                    onChange={(e) => setUserAddress(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  <UserPlus className="mr-2 h-4 w-4" />
                  {isSubmitting ? "Granting..." : "Grant Access"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Allowed Users Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Allowed Users ({allowedUsers.length})</CardTitle>
              <CardDescription>
                Users who can decrypt this device&apos;s data
              </CardDescription>
            </CardHeader>
            <CardContent>
              {allowedUsers.length > 0 ? (
                <div className="space-y-2">
                  {allowedUsers.map((user) => (
                    <div
                      key={user}
                      className="flex items-center justify-between gap-2 p-3 border rounded-lg"
                    >
                      <div className="font-mono text-sm flex-1">
                        {user.slice(0, 9)}...{user.slice(-4)}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyAddress(user)}
                        >
                          {copiedAddress === user ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRevokeAccess(user)}
                          disabled={isSubmitting}
                        >
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No users have been granted access yet
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
